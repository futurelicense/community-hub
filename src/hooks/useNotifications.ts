import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { queryKeys } from "@/lib/query-keys";

export type EstateNotification = {
  id: string;
  kind: string;
  title: string;
  body: string;
  link: string | null;
  meta: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
};

export function useNotifications(limit = 30) {
  const { membership } = useAuth();

  return useQuery({
    queryKey: queryKeys.notifications(membership?.id ?? ""),
    enabled: Boolean(membership?.id),
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_notifications", { p_limit: limit });
      if (error) throw error;
      return (data ?? []) as EstateNotification[];
    },
  });
}

export function useUnreadNotificationCount() {
  const { membership } = useAuth();

  return useQuery({
    queryKey: queryKeys.notificationCount(membership?.id ?? ""),
    enabled: Boolean(membership?.id),
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("unread_notification_count");
      if (error) throw error;
      return (data ?? 0) as number;
    },
  });
}

export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (ids?: string[]) => {
      const { error } = await supabase.rpc("mark_notifications_read", {
        p_ids: ids ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.notifications(membership.id) });
        qc.invalidateQueries({ queryKey: queryKeys.notificationCount(membership.id) });
      }
    },
  });
}
