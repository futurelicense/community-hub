import { Link, useRouter } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  useMarkNotificationsRead,
  useNotifications,
  useUnreadNotificationCount,
} from "@/hooks/useNotifications";
import { timeAgo } from "@/lib/format";
import { useAuth } from "@/contexts/AuthContext";
import { safeNotificationLink } from "@/lib/notification-link";

export function NotificationBell({ compact }: { compact?: boolean }) {
  const { membership } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const { data: count = 0 } = useUnreadNotificationCount();
  const { data: notifications = [] } = useNotifications(20);
  const markRead = useMarkNotificationsRead();

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (!membership) return null;

  const openPanel = () => {
    setOpen((o) => !o);
    if (!open && count > 0) void markRead.mutateAsync(undefined);
  };

  const go = (link: string | null) => {
    setOpen(false);
    const safe = safeNotificationLink(link);
    if (safe) router.history.push(safe);
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={openPanel}
        className={
          "relative grid place-items-center rounded-xl hairline bg-background/60 transition hover:bg-background/80 " +
          (compact ? "h-10 w-10" : "h-9 w-9")
        }
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl hairline bg-card shadow-card">
          <div className="border-b border-border px-4 py-3">
            <div className="text-sm font-medium">Notifications</div>
            <div className="text-xs text-muted-foreground">Meetings, complaints & updates</div>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No notifications yet.
              </p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => go(n.link)}
                  className={
                    "block w-full border-b border-border/60 px-4 py-3 text-left transition hover:bg-background/60 " +
                    (n.read_at ? "opacity-70" : "")
                  }
                >
                  <div className="text-sm font-medium">{n.title}</div>
                  <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.body}</div>
                  <div className="mt-1 text-xs text-muted-foreground/70">
                    {timeAgo(n.created_at)}
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="border-t border-border px-4 py-2">
            <Link
              to="/app/governance"
              className="text-xs text-gold hover:underline"
              onClick={() => setOpen(false)}
            >
              View governance
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
