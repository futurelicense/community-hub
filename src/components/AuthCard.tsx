import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { MyVilaLogo } from "@/components/MyVilaBrand";

/** The sign-in page's frame, shared by the password reset pages. */
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div className="myvila-landing relative flex min-h-screen items-center justify-center p-4 mv-wave-bg">
      <div className="relative w-full max-w-md">
        <Link to="/" className="mb-8 flex justify-center">
          <MyVilaLogo className="h-14 w-auto object-contain sm:h-16" />
        </Link>
        <div className="rounded-2xl mv-glass p-6 sm:p-8">{children}</div>
        <p className="mt-6 text-center text-xs text-[var(--mv-muted)]">
          <Link to="/login" className="transition hover:mv-text-gold">
            ← Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export const authInputClass =
  "mt-1.5 border-white/15 bg-black/40 text-white placeholder:text-white/40";
export const authButtonClass =
  "w-full rounded-full mv-bg-gold-gradient font-semibold text-black hover:brightness-110";
