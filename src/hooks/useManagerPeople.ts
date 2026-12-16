import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { MemberCsvRow } from "@/lib/member-csv";

export type ManagerPerson = {
  member_id: string;
  user_id: string;
  role: "resident" | "guard" | "manager";
  unit_label: string | null;
  status: "active" | "suspended" | string;
  created_at: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  is_self: boolean;
  service_overdue: boolean;
  /** Residents' household and vehicles, as they entered them. */
  household?: {
    household?: { name?: string; relation?: string }[];
    vehicles?: { plate?: string; make?: string; color?: string }[];
  };
};

export type ManagerInvitation = {
  id: string;
  email: string;
  role: "resident" | "guard";
  unit_label: string | null;
  created_at: string;
};

export type BulkResult = {
  added: number;
  invited: number;
  skipped: number;
  errors: { email: string | null; error: string }[];
};

const peopleKey = (estateId?: string) => ["manager-people", estateId] as const;

/** Residents, guards, managers and pending email invitations for the manager's estate. */
export function useManagerPeople() {
  const { membership, role } = useAuth();
  const estateId = membership?.estate_id;
  return useQuery({
    queryKey: peopleKey(estateId),
    enabled: Boolean(estateId) && role === "manager",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("manager_list_people");
      if (error) throw error;
      const result = (data ?? {}) as {
        members?: ManagerPerson[];
        invitations?: ManagerInvitation[];
      };
      return { members: result.members ?? [], invitations: result.invitations ?? [] };
    },
  });
}

function useInvalidatePeople() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["manager-people"] });
    qc.invalidateQueries({ queryKey: ["member-count"] });
    qc.invalidateQueries({ queryKey: ["estate-members"] });
    qc.invalidateQueries({ queryKey: ["manager-units"] });
    qc.invalidateQueries({ queryKey: ["setup-checklist"] });
    qc.invalidateQueries({ queryKey: ["governance-member-options"] });
    qc.invalidateQueries({ queryKey: ["managerOverview"] });
  };
}

export function useManagerAddMember() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: async (input: { email: string; role: "resident" | "guard"; unitLabel: string }) => {
      const { data, error } = await supabase.rpc("manager_add_member", {
        p_email: input.email,
        p_role: input.role,
        p_unit_label: input.unitLabel,
      });
      if (error) throw error;
      return data as { invited: boolean; email?: string };
    },
    onSuccess: invalidate,
  });
}

export function useManagerBulkAddMembers() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: async (rows: MemberCsvRow[]) => {
      const { data, error } = await supabase.rpc("manager_bulk_add_members", { p_rows: rows });
      if (error) throw error;
      return data as BulkResult;
    },
    onSuccess: invalidate,
  });
}

export function useManagerUpdateMember() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: async (input: {
      memberId: string;
      status?: "active" | "suspended";
      unitLabel?: string;
    }) => {
      const { error } = await supabase.rpc("manager_update_member", {
        p_member_id: input.memberId,
        p_status: input.status ?? null,
        p_unit_label: input.unitLabel ?? null,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useManagerCancelInvitation() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: async (invitationId: string) => {
      const { error } = await supabase.rpc("manager_cancel_member_invitation", {
        p_invitation_id: invitationId,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}
