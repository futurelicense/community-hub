import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type Complaint = {
  id: string;
  estate_id: string;
  member_id: string;
  title: string;
  description: string;
  category: string;
  status: "open" | "in_progress" | "resolved";
  created_at: string;
};

export function useComplaints() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: ["complaints", estateId ?? ""],
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("complaints")
        .select("*")
        .eq("estate_id", estateId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Complaint[];
    },
  });
}

export function useCreateComplaint() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { title: string; description: string; category?: string }) => {
      if (!membership) throw new Error("No membership");
      const { error } = await supabase.from("complaints").insert({
        estate_id: membership.estate_id,
        member_id: membership.id,
        title: input.title,
        description: input.description,
        category: input.category ?? "general",
        status: "open",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["complaints", membership.estate_id] });
    },
  });
}

export function useUpdateComplaintStatus() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Complaint["status"] }) => {
      const { error } = await supabase
        .from("complaints")
        .update({
          status,
          resolved_at: status === "resolved" ? new Date().toISOString() : null,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["complaints", membership.estate_id] });
    },
  });
}
