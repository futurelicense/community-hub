import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { installNativeBridges, isNativeApp, requestPushToken } from "@/lib/native-app";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const PULL_TRIGGER = 80;

/** App-only behaviour: native share/download, pull-to-refresh, no marketing pages. */
export function NativeAppEffects() {
  const [native, setNative] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (!isNativeApp()) return;
    setNative(true);
    document.documentElement.classList.add("in-app");
    installNativeBridges();
  }, []);

  // Guards and managers get security alerts as pushes on this device.
  const { role, user } = useAuth();
  const staff = role === "guard" || role === "manager";
  useEffect(() => {
    if (!native || !staff || !user) return;
    return requestPushToken((token) => {
      void supabase.rpc("register_push_token", { p_token: token }).then(({ error }) => {
        if (error) console.warn("[MyVila] push registration failed:", error.message);
      });
    });
  }, [native, staff, user]);

  // The public landing page is for the website; the app opens on sign-in.
  useEffect(() => {
    if (native && path === "/") void router.navigate({ to: "/login", replace: true });
  }, [native, path, router]);

  useEffect(() => {
    if (!native) return;
    const blocked = (t: EventTarget | null) =>
      t instanceof Element &&
      Boolean(
        t.closest('[role="dialog"], [role="alertdialog"], input, textarea, select, [data-no-pull]'),
      );
    const onStart = (e: TouchEvent) => {
      start.current = window.scrollY <= 0 && !blocked(e.target) ? e.touches[0].clientY : null;
    };
    const onMove = (e: TouchEvent) => {
      if (start.current == null) return;
      const d = e.touches[0].clientY - start.current;
      setPull(d > 0 ? Math.min(d * 0.5, 110) : 0);
    };
    const onEnd = () => {
      setPull((d) => {
        if (d >= PULL_TRIGGER) {
          setRefreshing(true);
          void qc.refetchQueries({ type: "active" }).finally(() => setRefreshing(false));
        }
        return 0;
      });
      start.current = null;
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [native, qc]);

  if (!native || (pull === 0 && !refreshing)) return null;
  const ready = pull >= PULL_TRIGGER;
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-2 z-[90] flex justify-center"
      style={{ transform: `translateY(${refreshing ? 48 : pull * 0.6}px)` }}
      role="status"
      aria-label={refreshing ? "Refreshing" : ready ? "Release to refresh" : "Pull to refresh"}
    >
      <span className="grid h-10 w-10 place-items-center rounded-full bg-card text-gold shadow-lg hairline">
        <RefreshCw
          className={"h-5 w-5 " + (refreshing ? "animate-spin" : "")}
          style={
            refreshing
              ? undefined
              : { transform: `rotate(${pull * 3}deg)`, opacity: ready ? 1 : 0.6 }
          }
        />
      </span>
    </div>
  );
}
