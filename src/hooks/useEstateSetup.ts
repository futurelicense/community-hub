import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type EstateUnit = { id: string; block: string | null; label: string; residents: string[] };
export type ManagedLevy = {
  id: string;
  name: string;
  amount: number;
  period: string | null;
  due_at: string | null;
  grace_days: number;
  payment_count: number;
  collected: number;
};

/** The estate's unit registry with current residents (managers only). */
export function useManagerUnits() {
  const { membership, role } = useAuth();
  return useQuery({
    queryKey: ["manager-units", membership?.estate_id],
    enabled: Boolean(membership?.estate_id) && role === "manager",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("manager_list_units");
      if (error) throw error;
      return (data ?? []) as unknown as EstateUnit[];
    },
  });
}

/** Unit labels any member can choose from (empty when the estate has no registry). */
export function useUnitLabels() {
  const { membership } = useAuth();
  return useQuery({
    queryKey: ["unit-labels", membership?.estate_id],
    enabled: Boolean(membership?.estate_id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("estate_units")
        .select("label, block")
        .eq("estate_id", membership!.estate_id)
        .order("block", { nullsFirst: false })
        .order("label");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAddUnits() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { labels: string[]; block?: string }) => {
      const { data, error } = await supabase.rpc("manager_add_units", {
        p_labels: input.labels,
        p_block: input.block?.trim() || null,
      });
      if (error) throw error;
      return data as { added: number; skipped: number };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["manager-units"] });
      qc.invalidateQueries({ queryKey: ["unit-labels"] });
      qc.invalidateQueries({ queryKey: ["setup-checklist"] });
    },
  });
}

export function useDeleteUnit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (unitId: string) => {
      const { error } = await supabase.rpc("manager_delete_unit", { p_unit_id: unitId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["manager-units"] });
      qc.invalidateQueries({ queryKey: ["unit-labels"] });
      qc.invalidateQueries({ queryKey: ["setup-checklist"] });
    },
  });
}

/** Levies with what has been collected so far. */
export function useManagedLevies() {
  const { membership } = useAuth();
  return useQuery({
    queryKey: ["managed-levies", membership?.estate_id],
    enabled: Boolean(membership?.estate_id),
    queryFn: async () => {
      const [levies, summary] = await Promise.all([
        supabase
          .from("levies")
          .select("id, name, amount, period, due_at, grace_days")
          .eq("estate_id", membership!.estate_id)
          .order("created_at"),
        supabase.rpc("estate_levy_collection_summary"),
      ]);
      if (levies.error) throw levies.error;
      if (summary.error) throw summary.error;
      const byId = new Map(
        ((summary.data ?? []) as { id: string; payment_count: number; collected: number }[]).map(
          (row) => [row.id, row],
        ),
      );
      return (levies.data ?? []).map((l) => ({
        ...l,
        amount: Number(l.amount),
        payment_count: byId.get(l.id)?.payment_count ?? 0,
        collected: Number(byId.get(l.id)?.collected ?? 0),
      })) as ManagedLevy[];
    },
  });
}

export function useSaveLevy() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (input: {
      id?: string;
      name: string;
      amount: number;
      period: string;
      dueAt: string | null;
      graceDays: number;
    }) => {
      const row = {
        name: input.name.trim(),
        amount: input.amount,
        period: input.period,
        due_at: input.dueAt,
        grace_days: input.graceDays,
      };
      const { error } = input.id
        ? await supabase.from("levies").update(row).eq("id", input.id)
        : await supabase.from("levies").insert({ ...row, estate_id: membership!.estate_id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["managed-levies"] });
      qc.invalidateQueries({ queryKey: ["levies"] });
      qc.invalidateQueries({ queryKey: ["levy-summary"] });
      qc.invalidateQueries({ queryKey: ["setup-checklist"] });
    },
  });
}

export function useDeleteLevy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (levyId: string) => {
      const { error } = await supabase.from("levies").delete().eq("id", levyId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["managed-levies"] });
      qc.invalidateQueries({ queryKey: ["levies"] });
      qc.invalidateQueries({ queryKey: ["levy-summary"] });
      qc.invalidateQueries({ queryKey: ["setup-checklist"] });
    },
  });
}

export type SetupStep = { key: string; label: string; hint: string; done: boolean; to: string };

/** What a new estate still needs before residents arrive. */
export function useSetupChecklist() {
  const { membership, estate } = useAuth();
  const estateId = membership?.estate_id;
  return useQuery({
    queryKey: ["setup-checklist", estateId],
    enabled: Boolean(estateId),
    queryFn: async (): Promise<SetupStep[]> => {
      const count = async (table: "estate_units" | "levies" | "estate_invites") => {
        const { count: n, error } = await supabase
          .from(table)
          .select("id", { count: "exact", head: true })
          .eq("estate_id", estateId!);
        if (error) throw error;
        return n ?? 0;
      };
      const byRole = async (role: "resident" | "guard") => {
        const { count: n, error } = await supabase
          .from("estate_members")
          .select("id", { count: "exact", head: true })
          .eq("estate_id", estateId!)
          .eq("role", role)
          .eq("status", "active");
        if (error) throw error;
        return n ?? 0;
      };
      const [units, levies, invites, residents, guards] = await Promise.all([
        count("estate_units"),
        count("levies"),
        count("estate_invites"),
        byRole("resident"),
        byRole("guard"),
      ]);
      return [
        {
          key: "map",
          label: "Set the estate's location on the map",
          hint: "Used for panic alert maps and the off-site view.",
          done: estate?.center_latitude != null,
          to: "/app/manager/map",
        },
        {
          key: "units",
          label: "Add your units",
          hint: "Residents then pick from a fixed list instead of typing.",
          done: units > 0,
          to: "/app/manager/units",
        },
        {
          key: "levies",
          label: "Set up levies",
          hint: "Service charge, security levy and other dues.",
          done: levies > 0,
          to: "/app/manager/levies",
        },
        {
          key: "guards",
          label: "Bring in your security team",
          hint: "Add guards by email or share a guard code.",
          done: guards > 0,
          to: "/app/manager/people",
        },
        {
          key: "residents",
          label: "Invite residents",
          hint: "Share a join link, add by email, or import a CSV.",
          done: residents > 0 || invites > 0,
          to: "/app/manager/people",
        },
      ];
    },
  });
}
