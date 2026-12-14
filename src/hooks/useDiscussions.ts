import { uniqueChannelName } from "@/lib/realtime";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { queryKeys } from "@/lib/query-keys";

export type DiscussionChannelKind = "announcements" | "general" | "topic";
export type DiscussionPostPolicy = "managers_only" | "all_members";

export type DiscussionChannel = {
  id: string;
  estate_id: string;
  kind: DiscussionChannelKind;
  name: string;
  description: string | null;
  post_policy: DiscussionPostPolicy;
  sort_order: number;
  created_at: string;
};

export type DiscussionMessage = {
  id: string;
  channel_id: string;
  member_id: string;
  body: string;
  created_at: string;
  member?: { full_name: string | null; unit_label: string | null };
};

export function useDiscussionChannels() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: queryKeys.discussionChannels(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { error: seedError } = await supabase.rpc("ensure_discussion_channels");
      if (seedError && !seedError.message?.includes("does not exist")) {
        console.warn("[MyVila] ensure_discussion_channels:", seedError.message);
      }
      const { data, error } = await supabase
        .from("discussion_channels")
        .select("*")
        .eq("estate_id", estateId!)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as DiscussionChannel[];
    },
  });
}

export function useDiscussionMessages(channelId: string) {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.discussionMessages(channelId),
    enabled: Boolean(channelId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discussion_messages")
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
      })) as DiscussionMessage[];
    },
  });

  useEffect(() => {
    if (!channelId) return;
    const channel = supabase
      .channel(uniqueChannelName(`discussion-${channelId}`))
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "discussion_messages",
          filter: `channel_id=eq.${channelId}`,
        },
        () => {
          void qc.invalidateQueries({ queryKey: queryKeys.discussionMessages(channelId) });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [channelId, qc]);

  return query;
}

export function useSendDiscussionMessage() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { channelId: string; body: string }) => {
      const { error } = await supabase.from("discussion_messages").insert({
        channel_id: input.channelId,
        member_id: membership!.id,
        body: input.body.trim(),
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.discussionMessages(vars.channelId) });
    },
  });
}

export function canPostInChannel(
  channel: DiscussionChannel | undefined,
  role: string | null | undefined,
): boolean {
  if (!channel || !role) return false;
  if (channel.post_policy === "managers_only") return role === "manager";
  return role === "resident" || role === "manager" || role === "guard";
}
