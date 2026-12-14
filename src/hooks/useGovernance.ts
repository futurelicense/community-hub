import { uniqueChannelName } from "@/lib/realtime";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { transcribeMeetingRecording } from "@/lib/transcribe-meeting";
import { useAuth } from "@/contexts/AuthContext";
import { queryKeys } from "@/lib/query-keys";
import type { Database } from "@/lib/supabase/database.types";
import type {
  ActionItemStatus,
  GovernanceScope,
  MeetingCadence,
  MeetingStatus,
} from "@/lib/governance";

export type GovernanceRole = {
  id: string;
  estate_id: string;
  title: string;
  role_key: string;
  scope: GovernanceScope;
  block_label: string | null;
  description: string | null;
  can_manage_meetings: boolean;
  can_manage_roles: boolean;
  can_moderate_chat: boolean;
  sort_order: number;
  created_at: string;
};

export type GovernanceAssignment = {
  id: string;
  governance_role_id: string;
  member_id: string;
  assigned_by: string | null;
  active: boolean;
  assigned_at: string;
  governance_roles?: GovernanceRole;
  member?: { full_name: string | null; unit_label: string | null };
};

export type TranscriptStatus = "none" | "processing" | "draft" | "published";

export type EstateMeeting = {
  id: string;
  estate_id: string;
  governance_role_id: string | null;
  title: string;
  cadence: MeetingCadence;
  scheduled_at: string;
  duration_minutes: number;
  location: string | null;
  meeting_link: string | null;
  status: MeetingStatus;
  agenda_notes: string | null;
  transcript_text?: string;
  transcript_status?: TranscriptStatus;
  audio_storage_path?: string | null;
  recording_disclosed?: boolean;
  remind_24h?: boolean;
  remind_1h?: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  governance_roles?: GovernanceRole | null;
};

export type MeetingAgendaItem = {
  id: string;
  meeting_id: string;
  sort_order: number;
  title: string;
  description: string | null;
  presenter_member_id: string | null;
  created_at: string;
};

export type MeetingMinutes = {
  id: string;
  meeting_id: string;
  content: string;
  published_at: string | null;
  published_by: string | null;
  created_at: string;
  updated_at: string;
};

export type MeetingActionItem = {
  id: string;
  meeting_id: string;
  estate_id: string;
  title: string;
  description: string | null;
  assignee_member_id: string | null;
  governance_role_id: string | null;
  due_at: string | null;
  status: ActionItemStatus;
  created_at: string;
  updated_at: string;
};

export type CommitteeChannel = {
  id: string;
  estate_id: string;
  governance_role_id: string | null;
  name: string;
  description: string | null;
  created_at: string;
  governance_roles?: GovernanceRole | null;
};

export type CommitteeMessage = {
  id: string;
  channel_id: string;
  member_id: string;
  body: string;
  created_at: string;
  member?: { full_name: string | null; unit_label: string | null };
};

export type GovernanceMemberOption = {
  member_id: string;
  role: string;
  unit_label: string | null;
  full_name: string | null;
  phone: string | null;
};

export function useCanManageGovernance() {
  const { role, membership } = useAuth();
  const { data: assignments = [], isLoading } = useGovernanceAssignments();

  if (role === "manager") {
    return { canManage: true, canManageMeetings: true, canManageRoles: true, isLoading: false };
  }

  const mine = assignments.filter(
    (a) => a.member_id === membership?.id && a.active && a.governance_roles,
  );
  // Mirrors the database: meeting and role management are separate permissions.
  const canManageMeetings = mine.some((a) => a.governance_roles!.can_manage_meetings);
  const canManageRoles = mine.some((a) => a.governance_roles!.can_manage_roles);

  return {
    canManage: canManageMeetings || canManageRoles,
    canManageMeetings,
    canManageRoles,
    isLoading,
  };
}

export function useGovernanceRoles() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: queryKeys.governanceRoles(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("governance_roles")
        .select("*")
        .eq("estate_id", estateId!)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as GovernanceRole[];
    },
  });
}

export function useGovernanceAssignments() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: queryKeys.governanceAssignments(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data: roles, error: rolesErr } = await supabase
        .from("governance_roles")
        .select("id")
        .eq("estate_id", estateId!);
      if (rolesErr) throw rolesErr;
      const roleIds = (roles ?? []).map((r) => r.id);
      if (roleIds.length === 0) return [] as GovernanceAssignment[];

      const { data, error } = await supabase
        .from("governance_assignments")
        .select("*, governance_roles(*)")
        .in("governance_role_id", roleIds)
        .eq("active", true)
        .order("assigned_at", { ascending: false });
      if (error) throw error;

      const memberIds = [...new Set((data ?? []).map((a) => a.member_id))];
      const memberMap = new Map<string, { full_name: string | null; unit_label: string | null }>();
      if (memberIds.length > 0) {
        const { data: members } = await supabase
          .from("estate_members")
          .select("id, unit_label, profiles(full_name)")
          .in("id", memberIds);
        for (const m of members ?? []) {
          const profile = m.profiles as { full_name: string | null } | null;
          memberMap.set(m.id, { full_name: profile?.full_name ?? null, unit_label: m.unit_label });
        }
      }

      return (data ?? []).map((a) => ({
        ...a,
        governance_roles: a.governance_roles as GovernanceRole,
        member: memberMap.get(a.member_id),
      })) as GovernanceAssignment[];
    },
  });
}

export function useGovernanceMemberOptions() {
  const { canManage, isLoading } = useCanManageGovernance();

  return useQuery({
    queryKey: ["governance-member-options"],
    enabled: canManage && !isLoading,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_estate_members_for_governance");
      if (error) throw error;
      return (data ?? []) as GovernanceMemberOption[];
    },
  });
}

export function useSeedGovernanceRoles() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("seed_default_governance_roles");
      if (error) throw error;
      return data as number;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.governanceRoles(membership.estate_id) });
        qc.invalidateQueries({ queryKey: queryKeys.governanceAssignments(membership.estate_id) });
        qc.invalidateQueries({ queryKey: queryKeys.committeeChannels(membership.estate_id) });
      }
    },
  });
}

export function useAssignGovernanceRole() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { governanceRoleId: string; memberId: string }) => {
      const { error } = await supabase.from("governance_assignments").upsert(
        {
          governance_role_id: input.governanceRoleId,
          member_id: input.memberId,
          assigned_by: membership!.id,
          active: true,
          assigned_at: new Date().toISOString(),
        },
        { onConflict: "governance_role_id,member_id" },
      );
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership)
        qc.invalidateQueries({ queryKey: queryKeys.governanceAssignments(membership.estate_id) });
    },
  });
}

export function useUnassignGovernanceRole() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (assignmentId: string) => {
      const { error } = await supabase
        .from("governance_assignments")
        .update({ active: false })
        .eq("id", assignmentId);
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership)
        qc.invalidateQueries({ queryKey: queryKeys.governanceAssignments(membership.estate_id) });
    },
  });
}

export function useMeetings() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: queryKeys.meetings(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("estate_meetings")
        .select("*, governance_roles(*)")
        .eq("estate_id", estateId!)
        .order("scheduled_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as EstateMeeting[];
    },
  });
}

export function useMeeting(meetingId: string) {
  return useQuery({
    queryKey: queryKeys.meeting(meetingId),
    enabled: Boolean(meetingId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("estate_meetings")
        .select("*, governance_roles(*)")
        .eq("id", meetingId)
        .maybeSingle();
      if (error) throw error;
      return data as EstateMeeting | null;
    },
  });
}

export function useMeetingAgenda(meetingId: string) {
  return useQuery({
    queryKey: ["meeting-agenda", meetingId],
    enabled: Boolean(meetingId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("meeting_agenda_items")
        .select("*")
        .eq("meeting_id", meetingId)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as MeetingAgendaItem[];
    },
  });
}

export function useMeetingMinutes(meetingId: string) {
  return useQuery({
    queryKey: ["meeting-minutes", meetingId],
    enabled: Boolean(meetingId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("meeting_minutes")
        .select("*")
        .eq("meeting_id", meetingId)
        .maybeSingle();
      if (error) throw error;
      return data as MeetingMinutes | null;
    },
  });
}

export function useMeetingActionItems(meetingId?: string) {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: meetingId
      ? ["meeting-action-items", meetingId]
      : queryKeys.actionItems(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      let q = supabase.from("meeting_action_items").select("*").eq("estate_id", estateId!);
      if (meetingId) q = q.eq("meeting_id", meetingId);
      const { data, error } = await q.order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as MeetingActionItem[];
    },
  });
}

export function useCreateMeeting() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: {
      title: string;
      cadence: MeetingCadence;
      scheduledAt: string;
      durationMinutes?: number;
      location?: string;
      meetingLink?: string;
      governanceRoleId?: string;
      agendaNotes?: string;
      remind24h?: boolean;
      remind1h?: boolean;
    }) => {
      const { data, error } = await supabase
        .from("estate_meetings")
        .insert({
          estate_id: membership!.estate_id,
          title: input.title,
          cadence: input.cadence,
          scheduled_at: input.scheduledAt,
          duration_minutes: input.durationMinutes ?? 60,
          location: input.location ?? null,
          meeting_link: input.meetingLink ?? null,
          governance_role_id: input.governanceRoleId ?? null,
          agenda_notes: input.agendaNotes ?? null,
          remind_24h: input.remind24h ?? true,
          remind_1h: input.remind1h ?? true,
          created_by: membership!.id,
          status: "scheduled",
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.meetings(membership.estate_id) });
        qc.invalidateQueries({ queryKey: queryKeys.notifications(membership.id) });
        qc.invalidateQueries({ queryKey: queryKeys.notificationCount(membership.id) });
      }
    },
  });
}

export function useUpdateMeeting() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: {
      id: string;
      title?: string;
      scheduledAt?: string;
      status?: MeetingStatus;
      meetingLink?: string;
      location?: string;
      agendaNotes?: string;
    }) => {
      const patch: Database["public"]["Tables"]["estate_meetings"]["Update"] = {
        updated_at: new Date().toISOString(),
      };
      if (input.title !== undefined) patch.title = input.title;
      if (input.scheduledAt !== undefined) patch.scheduled_at = input.scheduledAt;
      if (input.status !== undefined) patch.status = input.status;
      if (input.meetingLink !== undefined) patch.meeting_link = input.meetingLink;
      if (input.location !== undefined) patch.location = input.location;
      if (input.agendaNotes !== undefined) patch.agenda_notes = input.agendaNotes;

      const { error } = await supabase.from("estate_meetings").update(patch).eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      if (membership) qc.invalidateQueries({ queryKey: queryKeys.meetings(membership.estate_id) });
      qc.invalidateQueries({ queryKey: queryKeys.meeting(vars.id) });
    },
  });
}

export function useAddAgendaItem() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      meetingId: string;
      title: string;
      description?: string;
      sortOrder?: number;
    }) => {
      const { error } = await supabase.from("meeting_agenda_items").insert({
        meeting_id: input.meetingId,
        title: input.title,
        description: input.description ?? null,
        sort_order: input.sortOrder ?? 0,
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ["meeting-agenda", vars.meetingId] }),
  });
}

export function useSaveMeetingMinutes() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { meetingId: string; content: string; publish?: boolean }) => {
      const { data: existing } = await supabase
        .from("meeting_minutes")
        .select("id")
        .eq("meeting_id", input.meetingId)
        .maybeSingle();

      const payload = {
        content: input.content,
        updated_at: new Date().toISOString(),
        ...(input.publish
          ? { published_at: new Date().toISOString(), published_by: membership!.id }
          : {}),
      };

      if (existing?.id) {
        const { error } = await supabase
          .from("meeting_minutes")
          .update(payload)
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("meeting_minutes").insert({
          meeting_id: input.meetingId,
          ...payload,
        });
        if (error) throw error;
      }
    },
    onSuccess: (_d, vars) =>
      qc.invalidateQueries({ queryKey: ["meeting-minutes", vars.meetingId] }),
  });
}

export function useCreateActionItem() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: {
      meetingId: string;
      title: string;
      description?: string;
      assigneeMemberId?: string;
      dueAt?: string;
    }) => {
      const { error } = await supabase.from("meeting_action_items").insert({
        meeting_id: input.meetingId,
        estate_id: membership!.estate_id,
        title: input.title,
        description: input.description ?? null,
        assignee_member_id: input.assigneeMemberId ?? null,
        due_at: input.dueAt ?? null,
        status: "open",
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.actionItems(membership.estate_id) });
        qc.invalidateQueries({ queryKey: ["meeting-action-items", vars.meetingId] });
      }
    },
  });
}

export function useUpdateActionItemStatus() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { id: string; status: ActionItemStatus; meetingId?: string }) => {
      const { error } = await supabase
        .from("meeting_action_items")
        .update({ status: input.status, updated_at: new Date().toISOString() })
        .eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      if (membership)
        qc.invalidateQueries({ queryKey: queryKeys.actionItems(membership.estate_id) });
      if (vars.meetingId)
        qc.invalidateQueries({ queryKey: ["meeting-action-items", vars.meetingId] });
    },
  });
}

export function useCommitteeChannels() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: queryKeys.committeeChannels(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("committee_channels")
        .select("*, governance_roles(*)")
        .eq("estate_id", estateId!)
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as CommitteeChannel[];
    },
  });
}

export function useCommitteeMessages(channelId: string) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!channelId) return;
    const channel = supabase
      .channel(uniqueChannelName(`committee:${channelId}`))
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "committee_messages",
          filter: `channel_id=eq.${channelId}`,
        },
        () => qc.invalidateQueries({ queryKey: queryKeys.committeeMessages(channelId) }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelId, qc]);

  return useQuery({
    queryKey: queryKeys.committeeMessages(channelId),
    enabled: Boolean(channelId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("committee_messages")
        .select("*")
        .eq("channel_id", channelId)
        .order("created_at", { ascending: true })
        .limit(200);
      if (error) throw error;

      const memberIds = [...new Set((data ?? []).map((m) => m.member_id))];
      const memberMap = new Map<string, { full_name: string | null; unit_label: string | null }>();
      if (memberIds.length > 0) {
        const { data: members } = await supabase
          .from("estate_members")
          .select("id, unit_label, profiles(full_name)")
          .in("id", memberIds);
        for (const m of members ?? []) {
          const profile = m.profiles as { full_name: string | null } | null;
          memberMap.set(m.id, { full_name: profile?.full_name ?? null, unit_label: m.unit_label });
        }
      }

      return (data ?? []).map((m) => ({
        ...m,
        member: memberMap.get(m.member_id),
      })) as CommitteeMessage[];
    },
  });
}

export function useSendCommitteeMessage() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { channelId: string; body: string }) => {
      const { error } = await supabase.from("committee_messages").insert({
        channel_id: input.channelId,
        member_id: membership!.id,
        body: input.body.trim(),
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) =>
      qc.invalidateQueries({ queryKey: queryKeys.committeeMessages(vars.channelId) }),
  });
}

export function useMyGovernanceRoles() {
  const { membership } = useAuth();
  const { data: assignments = [] } = useGovernanceAssignments();
  return assignments.filter((a) => a.member_id === membership?.id && a.active);
}

export function useAccessibleChannels() {
  const { role, membership } = useAuth();
  const { data: channels = [] } = useCommitteeChannels();
  const myRoles = useMyGovernanceRoles();
  const myRoleIds = new Set(myRoles.map((r) => r.governance_role_id));

  if (role === "manager") return channels;
  return channels.filter((c) => !c.governance_role_id || myRoleIds.has(c.governance_role_id!));
}

export function useUploadMeetingRecording() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { meetingId: string; file: File; disclosed: boolean }) => {
      const path = `${membership!.estate_id}/${input.meetingId}/${Date.now()}-${input.file.name}`;
      const { error: uploadErr } = await supabase.storage
        .from("meeting-recordings")
        .upload(path, input.file, { upsert: true, contentType: input.file.type });
      if (uploadErr) throw uploadErr;

      const { error } = await supabase
        .from("estate_meetings")
        .update({
          audio_storage_path: path,
          recording_disclosed: input.disclosed,
          updated_at: new Date().toISOString(),
        })
        .eq("id", input.meetingId);
      if (error) throw error;

      try {
        const result = await transcribeMeetingRecording({
          data: { meetingId: input.meetingId, storagePath: path },
        });
        if (!result?.started) {
          throw new Error("Transcription did not start");
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : "Transcription failed";
        if (/fetch failed/i.test(message)) {
          throw new Error(
            "Could not reach the transcription server. Confirm Vercel env vars SUPABASE_SERVICE_ROLE_KEY and HUGGINGFACE_API_KEY are set, then redeploy.",
          );
        }
        throw e instanceof Error ? e : new Error(message);
      }

      return path;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.meeting(vars.meetingId) });
      if (membership) qc.invalidateQueries({ queryKey: queryKeys.meetings(membership.estate_id) });
    },
  });
}

export function useUpdateMeetingTranscript() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { meetingId: string; transcriptText: string; publish?: boolean }) => {
      const { error } = await supabase
        .from("estate_meetings")
        .update({
          transcript_text: input.transcriptText,
          transcript_status: input.publish ? "published" : "draft",
          updated_at: new Date().toISOString(),
        })
        .eq("id", input.meetingId);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.meeting(vars.meetingId) });
      if (membership) qc.invalidateQueries({ queryKey: queryKeys.meetings(membership.estate_id) });
    },
  });
}
