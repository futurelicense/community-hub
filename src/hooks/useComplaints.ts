import { useEffect } from "react";
import { uniqueChannelName } from "@/lib/realtime";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useMyGovernanceRoles } from "@/hooks/useGovernance";

export type Complaint = {
  id: string;
  estate_id: string;
  member_id: string;
  title: string;
  description: string;
  category: string;
  status: "open" | "in_progress" | "resolved";
  created_at: string;
  resolved_at?: string | null;
  assigned_governance_role_id?: string | null;
  assigned_member_id?: string | null;
  routed_at?: string | null;
  assigned_role?: { title: string; role_key: string } | null;
  assignee?: { full_name: string | null; unit_label: string | null } | null;
};

export function useComplaints() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  const qc = useQueryClient();
  useEffect(() => {
    if (!estateId) return;
    const channel = supabase
      .channel(uniqueChannelName(`complaints:${estateId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "complaints", filter: `estate_id=eq.${estateId}` },
        () => {
          qc.invalidateQueries({ queryKey: ["complaints", estateId] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [estateId, qc]);

  return useQuery({
    queryKey: ["complaints", estateId ?? ""],
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("complaints")
        .select("*, governance_roles:assigned_governance_role_id(title, role_key)")
        .eq("estate_id", estateId!)
        .order("created_at", { ascending: false });
      if (error) throw error;

      const rows = data ?? [];
      const assigneeIds = [
        ...new Set(rows.map((r) => r.assigned_member_id).filter(Boolean)),
      ] as string[];
      const assigneeMap = new Map<
        string,
        { full_name: string | null; unit_label: string | null }
      >();

      if (assigneeIds.length > 0) {
        const { data: members } = await supabase
          .from("estate_members")
          .select("id, unit_label, profiles(full_name)")
          .in("id", assigneeIds);
        for (const m of members ?? []) {
          const profile = m.profiles as { full_name: string | null } | null;
          assigneeMap.set(m.id, {
            full_name: profile?.full_name ?? null,
            unit_label: m.unit_label,
          });
        }
      }

      return rows.map((r) => {
        const role = r.governance_roles as { title: string; role_key: string } | null;
        return {
          ...r,
          assigned_role: role,
          assignee: r.assigned_member_id ? assigneeMap.get(r.assigned_member_id) : null,
        };
      }) as Complaint[];
    },
  });
}

export function useCreateComplaint() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { title: string; description: string; category?: string }) => {
      const { data, error } = await supabase.rpc("create_complaint_routed", {
        p_title: input.title,
        p_description: input.description,
        p_category: input.category ?? "general",
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: ["complaints", membership.estate_id] });
        qc.invalidateQueries({ queryKey: ["notifications", membership.id] });
        qc.invalidateQueries({ queryKey: ["notification-count", membership.id] });
      }
    },
  });
}

export function useUpdateComplaintStatus() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Complaint["status"] }) => {
      const { error } = await supabase.rpc("update_complaint_status", {
        p_complaint_id: id,
        p_status: status,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["complaints", membership.estate_id] });
    },
  });
}

export function useMyAssignedComplaints() {
  const { membership } = useAuth();
  const myRoles = useMyGovernanceRoles();
  const myRoleIds = new Set(myRoles.map((r) => r.governance_role_id));
  const { data: complaints = [] } = useComplaints();

  return complaints.filter(
    (c) =>
      c.status !== "resolved" &&
      (c.assigned_member_id === membership?.id ||
        (c.assigned_governance_role_id && myRoleIds.has(c.assigned_governance_role_id))),
  );
}
