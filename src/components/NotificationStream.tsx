import { uniqueChannelName } from "@/lib/realtime";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { queryKeys } from "@/lib/query-keys";
import { safeNotificationLink } from "@/lib/notification-link";

type NotificationRow = {
  id: string;
  kind: string;
  title: string;
  body: string;
  link: string | null;
};

/**
 * One live subscription per signed-in member: refreshes the bell instantly and raises a
 * persistent alert for security notifications (panic alerts) until it is dismissed.
 */
export function NotificationStream() {
  const { membership } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const memberId = membership?.id;

  useEffect(() => {
    if (!memberId) return;
    const channel = supabase
      .channel(uniqueChannelName(`notifications:${memberId}`))
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "estate_notifications",
          filter: `member_id=eq.${memberId}`,
        },
        (payload) => {
          qc.invalidateQueries({ queryKey: queryKeys.notifications(memberId) });
          qc.invalidateQueries({ queryKey: queryKeys.notificationCount(memberId) });
          const row = payload.new as NotificationRow;
          if (row.kind !== "security_alert") return;
          const link = safeNotificationLink(row.link);
          toast.error(row.title, {
            id: `security-${row.id}`,
            description: row.body,
            duration: Infinity,
            action: link
              ? { label: "Respond", onClick: () => router.history.push(link) }
              : undefined,
          });
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate?.([300, 150, 300, 150, 300]);
          }
          qc.invalidateQueries({ queryKey: ["incidents"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [memberId, qc, router]);

  return null;
}
