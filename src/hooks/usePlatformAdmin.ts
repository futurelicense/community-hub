import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type {
  BulkAddMembersResult,
  EstateBranding,
  EstateStatus,
  MemberRole,
  PlatformAuditRow,
  PlatformEstateDetail,
  PlatformEstateRow,
  PlatformIncidentRow,
  PlatformInviteRow,
  PlatformLevyRow,
  PlatformMemberLedger,
  PlatformMemberRow,
  PlatformOverviewStats,
  PlatformPaystackRow,
  PlatformSupportTicketRow,
  PlatformTransactionRow,
  PlatformUserRow,
  PlatformUserDetail,
  PlatformActivityRow,
  PlatformAdminRow,
  PlatformEntryRow,
} from "@/lib/supabase/database.types";

export const platformKeys = {
  overview: ["platform", "overview"] as const,
  activity: ["platform", "activity"] as const,
  estates: ["platform", "estates"] as const,
  members: (estateId: string) => ["platform", "members", estateId] as const,
  users: (q: string) => ["platform", "users", q] as const,
  user: (id: string) => ["platform", "user", id] as const,
  incidents: (status: string) => ["platform", "incidents", status] as const,
  entries: (q: string, estateId: string) => ["platform", "entries", q, estateId] as const,
  transactions: (estateId: string) => ["platform", "transactions", estateId] as const,
  invites: (estateId: string) => ["platform", "invites", estateId] as const,
  admins: ["platform", "admins"] as const,
  audit: (estateId: string, actionPrefix: string) =>
    ["platform", "audit", estateId, actionPrefix] as const,
  estate: (id: string) => ["platform", "estate", id] as const,
  levies: (estateId: string) => ["platform", "levies", estateId] as const,
  paystack: ["platform", "paystack"] as const,
  tickets: (status: string) => ["platform", "tickets", status] as const,
  ledger: (memberId: string) => ["platform", "ledger", memberId] as const,
};

export function usePlatformOverview() {
  return useQuery({
    queryKey: platformKeys.overview,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_overview_stats");
      if (error) throw error;
      return data as PlatformOverviewStats;
    },
  });
}

export function usePlatformActivity() {
  return useQuery({
    queryKey: platformKeys.activity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_recent_activity", { p_limit: 15 });
      if (error) throw error;
      return (data ?? []) as PlatformActivityRow[];
    },
  });
}

export function usePlatformEstates() {
  return useQuery({
    queryKey: platformKeys.estates,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_estates");
      if (error) throw error;
      return (data ?? []) as PlatformEstateRow[];
    },
  });
}

export function usePlatformMembers(estateId: string | undefined) {
  return useQuery({
    queryKey: platformKeys.members(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_members", {
        p_estate_id: estateId!,
      });
      if (error) throw error;
      return (data ?? []) as PlatformMemberRow[];
    },
  });
}

export function usePlatformSearchUsers(query: string) {
  return useQuery({
    queryKey: platformKeys.users(query),
    enabled: query.trim().length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_search_users", {
        p_query: query.trim(),
        p_limit: 40,
      });
      if (error) throw error;
      return (data ?? []) as PlatformUserRow[];
    },
  });
}

export function usePlatformUser(userId: string | undefined) {
  return useQuery({
    queryKey: platformKeys.user(userId ?? ""),
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_get_user", { p_user_id: userId! });
      if (error) throw error;
      return data as PlatformUserDetail;
    },
  });
}

export function usePlatformIncidents(status: "open" | "all" = "open") {
  return useQuery({
    queryKey: platformKeys.incidents(status),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_incidents", {
        p_status: status === "open" ? "open" : undefined,
        p_limit: 50,
      });
      if (error) throw error;
      return (data ?? []) as PlatformIncidentRow[];
    },
  });
}

export function usePlatformEntryLogs(query: string, estateId: string) {
  return useQuery({
    queryKey: platformKeys.entries(query, estateId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_entry_logs", {
        p_query: query.trim() || undefined,
        p_estate_id: estateId || undefined,
        p_limit: 60,
      });
      if (error) throw error;
      return (data ?? []) as PlatformEntryRow[];
    },
  });
}

export function usePlatformTransactions(estateId: string) {
  return useQuery({
    queryKey: platformKeys.transactions(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_transactions", {
        p_estate_id: estateId || undefined,
        p_limit: 60,
      });
      if (error) throw error;
      return (data ?? []) as PlatformTransactionRow[];
    },
  });
}

export function usePlatformInvites(estateId: string) {
  return useQuery({
    queryKey: platformKeys.invites(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_invites", {
        p_estate_id: estateId || undefined,
      });
      if (error) throw error;
      return (data ?? []) as PlatformInviteRow[];
    },
  });
}

export function usePlatformAdmins() {
  return useQuery({
    queryKey: platformKeys.admins,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_admins");
      if (error) throw error;
      return (data ?? []) as PlatformAdminRow[];
    },
  });
}

export function usePlatformEstate(estateId: string | undefined) {
  return useQuery({
    queryKey: platformKeys.estate(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_get_estate", { p_estate_id: estateId! });
      if (error) throw error;
      return data as PlatformEstateDetail;
    },
  });
}

export function usePlatformLevies(estateId: string | undefined) {
  return useQuery({
    queryKey: platformKeys.levies(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_levies", {
        p_estate_id: estateId!,
      });
      if (error) throw error;
      return (data ?? []) as PlatformLevyRow[];
    },
  });
}

export function usePlatformPaystackReferences() {
  return useQuery({
    queryKey: platformKeys.paystack,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_paystack_references", {
        p_limit: 80,
      });
      if (error) throw error;
      return (data ?? []) as PlatformPaystackRow[];
    },
  });
}

export function usePlatformSupportTickets(status: "open" | "all" = "open") {
  return useQuery({
    queryKey: platformKeys.tickets(status),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_support_tickets", {
        p_status: status === "open" ? "open" : undefined,
      });
      if (error) throw error;
      return (data ?? []) as PlatformSupportTicketRow[];
    },
  });
}

export function usePlatformMemberLedger(memberId: string | undefined) {
  return useQuery({
    queryKey: platformKeys.ledger(memberId ?? ""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_member_ledger", {
        p_member_id: memberId!,
        p_limit: 40,
      });
      if (error) throw error;
      return data as PlatformMemberLedger;
    },
  });
}

export function usePlatformAudit(estateId = "", actionPrefix = "") {
  return useQuery({
    queryKey: platformKeys.audit(estateId, actionPrefix),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_audit", {
        p_limit: 120,
        p_estate_id: estateId || undefined,
        p_action_prefix: actionPrefix || undefined,
      });
      if (error) throw error;
      return (data ?? []) as PlatformAuditRow[];
    },
  });
}

function invalidateEstates(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: platformKeys.estates });
  qc.invalidateQueries({ queryKey: platformKeys.overview });
}

export function usePlatformCreateEstate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; slug: string; city?: string; address?: string }) => {
      const { data, error } = await supabase.rpc("platform_create_estate", {
        p_name: input.name,
        p_slug: input.slug,
        p_city: input.city ?? "Lagos",
        p_address: input.address ?? null,
      });
      if (error) throw error;
      return data as { id: string; slug: string };
    },
    onSuccess: () => invalidateEstates(qc),
  });
}

export function usePlatformUpdateEstate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      estateId: string;
      name?: string;
      city?: string;
      address?: string;
      branding?: EstateBranding;
      status?: EstateStatus;
    }) => {
      if (input.status) {
        const { error } = await supabase.rpc("platform_set_estate_status", {
          p_estate_id: input.estateId,
          p_status: input.status,
        });
        if (error) throw error;
      }
      if (input.name || input.city || input.address || input.branding) {
        const { error } = await supabase.rpc("platform_update_estate", {
          p_estate_id: input.estateId,
          p_name: input.name,
          p_city: input.city,
          p_address: input.address,
          p_branding: input.branding ?? undefined,
        });
        if (error) throw error;
      }
    },
    onSuccess: (_d, vars) => {
      invalidateEstates(qc);
      qc.invalidateQueries({ queryKey: platformKeys.estate(vars.estateId) });
    },
  });
}

export function usePlatformUpdateEstateModules(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      marketplace?: boolean;
      artisans?: boolean;
      governance?: boolean;
      discussions?: boolean;
    }) => {
      const { data, error } = await supabase.rpc("platform_update_estate_modules", {
        p_estate_id: estateId,
        p_marketplace: input.marketplace,
        p_artisans: input.artisans,
        p_governance: input.governance,
        p_discussions: input.discussions,
      });
      if (error) throw error;
      return data as {
        marketplace: boolean;
        artisans: boolean;
        governance: boolean;
        discussions: boolean;
      };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: platformKeys.estate(estateId) });
      invalidateEstates(qc);
      qc.invalidateQueries({ queryKey: ["platform", "audit"] });
    },
  });
}

export function usePlatformBulkAddMembers(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rows: { email: string; role: MemberRole; unit_label?: string }[]) => {
      const { data, error } = await supabase.rpc("platform_bulk_add_members", {
        p_estate_id: estateId,
        p_rows: rows,
      });
      if (error) throw error;
      return data as BulkAddMembersResult;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["platform", "member-invitations", estateId] });
      qc.invalidateQueries({ queryKey: platformKeys.members(estateId) });
      invalidateEstates(qc);
      qc.invalidateQueries({ queryKey: platformKeys.audit("", "") });
    },
  });
}

export function usePlatformRevokeInvite(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inviteId: string) => {
      const { error } = await supabase.rpc("platform_revoke_invite", { p_invite_id: inviteId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: platformKeys.invites(estateId) });
    },
  });
}

export function usePlatformUpsertLevy(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      levyId?: string;
      name: string;
      amount: number;
      period?: string;
      dueAt?: string | null;
    }) => {
      const { data, error } = await supabase.rpc("platform_upsert_levy", {
        p_estate_id: estateId,
        p_levy_id: input.levyId,
        p_name: input.name,
        p_amount: input.amount,
        p_period: input.period ?? null,
        p_due_at: input.dueAt ?? null,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: platformKeys.levies(estateId) }),
  });
}

export function usePlatformDeleteLevy(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (levyId: string) => {
      const { error } = await supabase.rpc("platform_delete_levy", { p_levy_id: levyId });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: platformKeys.levies(estateId) }),
  });
}

export function usePlatformUpdateSupportTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      ticketId: string;
      status?: "open" | "in_progress" | "resolved";
      priority?: "low" | "normal" | "high";
      assignedNotes?: string;
    }) => {
      const { error } = await supabase.rpc("platform_update_support_ticket", {
        p_ticket_id: input.ticketId,
        p_status: input.status,
        p_priority: input.priority,
        p_assigned_notes: input.assignedNotes,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["platform", "tickets"] });
      qc.invalidateQueries({ queryKey: platformKeys.overview });
    },
  });
}

export function usePlatformUpdateMember(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      memberId: string;
      role?: MemberRole;
      status?: "active" | "suspended";
      unitLabel?: string;
    }) => {
      const { data, error } = await supabase.rpc("platform_update_member", {
        p_member_id: input.memberId,
        p_role: input.role ?? undefined,
        p_status: input.status ?? undefined,
        p_unit_label: input.unitLabel ?? undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: platformKeys.members(estateId) });
      qc.invalidateQueries({ queryKey: ["platform", "member-invitations", estateId] });
      invalidateEstates(qc);
    },
  });
}

export function usePlatformAddMember(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { email: string; role: MemberRole; unitLabel?: string }) => {
      const { data, error } = await supabase.rpc("platform_add_member", {
        p_estate_id: estateId,
        p_email: input.email.trim(),
        p_role: input.role,
        p_unit_label: input.unitLabel ?? "—",
      });
      if (error) throw error;
      return data as {
        invited: boolean;
        email?: string;
        invitation_id?: string;
        member_id?: string;
      };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: platformKeys.members(estateId) });
      qc.invalidateQueries({ queryKey: ["platform", "member-invitations", estateId] });
      invalidateEstates(qc);
    },
  });
}

export function usePlatformAppointManager(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { email: string; unitLabel?: string }) => {
      const { data, error } = await supabase.rpc("platform_appoint_manager", {
        p_estate_id: estateId,
        p_email: input.email.trim(),
        p_unit_label: input.unitLabel ?? "Management office",
      });
      if (error) throw error;
      return data as { invited?: boolean; email?: string };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: platformKeys.members(estateId) });
      invalidateEstates(qc);
    },
  });
}

export function usePlatformCreateInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      estateId: string;
      code: string;
      role: MemberRole;
      maxUses?: number;
      expiresDays?: number | null;
    }) => {
      const { data, error } = await supabase.rpc("platform_create_invite", {
        p_estate_id: input.estateId,
        p_code: input.code,
        p_role: input.role,
        p_max_uses: input.maxUses ?? 50,
        p_expires_days: input.expiresDays ?? undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["platform", "invites"] });
    },
  });
}

export function usePlatformSetAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { email: string; grant: boolean }) => {
      const { data, error } = await supabase.rpc("platform_set_admin", {
        p_email: input.email.trim(),
        p_grant: input.grant,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: platformKeys.admins });
      qc.invalidateQueries({ queryKey: platformKeys.overview });
    },
  });
}

export function usePlatformWalletAdjust() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { memberId: string; amount: number; reason: string }) => {
      const { data, error } = await supabase.rpc("platform_wallet_adjust", {
        p_member_id: input.memberId,
        p_amount: input.amount,
        p_reason: input.reason,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["platform", "user"] });
      qc.invalidateQueries({ queryKey: ["platform", "transactions"] });
      qc.invalidateQueries({ queryKey: ["platform", "audit"] });
    },
  });
}

export function usePlatformAcknowledgeIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (incidentId: string) => {
      const { error } = await supabase.rpc("platform_acknowledge_incident", {
        p_incident_id: incidentId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["platform", "incidents"] });
      qc.invalidateQueries({ queryKey: platformKeys.overview });
    },
  });
}

export function usePlatformMemberInvitations(estateId: string) {
  return useQuery({
    queryKey: ["platform", "member-invitations", estateId],
    enabled: Boolean(estateId),
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("estate_member_invitations")
        .select("id, email, role, unit_label, created_at")
        .eq("estate_id", estateId)
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function usePlatformCancelMemberInvitation(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (invitationId: string) => {
      const { error } = await supabase.rpc("platform_cancel_member_invitation", {
        p_invitation_id: invitationId,
      });
      if (error) throw error;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["platform", "member-invitations", estateId] }),
  });
}
