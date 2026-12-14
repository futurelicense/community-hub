import { LoadingRows } from "@/components/states";
import { toast } from "sonner";
import { useState } from "react";
import { Badge, Button, Card } from "@/components/AppShell";
import { Copy, KeyRound, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  useCreateEstateInvite,
  useEstateInvites,
  useRevokeEstateInvite,
} from "@/hooks/useEstateInvites";

function inviteState(invite: { uses_count: number; max_uses: number; expires_at: string | null }) {
  if (invite.expires_at && new Date(invite.expires_at) <= new Date()) return "expired";
  if (invite.uses_count >= invite.max_uses) return "used up";
  return null;
}

/** Lets an estate manager issue resident and guard invite codes for their own estate. */
export function ManagerInviteCodes() {
  const { estate } = useAuth();
  const { data: invites = [], isLoading, error } = useEstateInvites();
  const createInvite = useCreateEstateInvite();
  const revokeInvite = useRevokeEstateInvite();

  const flash = (text: string) => toast(text);

  const create = (role: "resident" | "guard") =>
    createInvite
      .mutateAsync(role)
      .then((code) => flash(`${role === "guard" ? "Guard" : "Resident"} code ${code} created.`))
      .catch((e: Error) => toast.error(e.message));

  const copy = async (code: string) => {
    // A tap-to-join link: sign-up comes back to the join screen with both fields filled in.
    const link = `${window.location.origin}/onboarding/resident?${new URLSearchParams({
      estate: estate?.slug ?? "",
      code,
    })}`;
    const text = `Join ${estate?.name ?? "our estate"} on MyVila: ${link}\n(Estate link ${estate?.slug ?? ""}, invite code ${code})`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Join link copied. Share it on WhatsApp or SMS.");
    } catch {
      toast(text, { duration: 15000 });
    }
  };

  return (
    <Card className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <KeyRound className="h-5 w-5 text-gold" />
        <div className="flex-1">
          <h2 className="font-display text-xl">Invite codes</h2>
          <p className="text-xs text-muted-foreground">
            People join at sign-up with estate link{" "}
            <span className="font-mono text-gold">{estate?.slug}</span> and a code. Resident codes
            last 90 days (200 uses); guard codes last 7 days (5 uses).
          </p>
        </div>
        <Button onClick={() => create("resident")} disabled={createInvite.isPending}>
          New resident code
        </Button>
        <Button variant="outline" onClick={() => create("guard")} disabled={createInvite.isPending}>
          New guard code
        </Button>
      </div>
      {error && <p className="mt-4 text-sm text-destructive">{(error as Error).message}</p>}
      <ul className="mt-4 space-y-2">
        {isLoading && (
          <li>
            <LoadingRows rows={2} />
          </li>
        )}
        {!isLoading && invites.length === 0 && (
          <li className="text-sm text-muted-foreground">
            No invite codes yet. Nobody can join this estate until you create one.
          </li>
        )}
        {invites.map((inv) => {
          const state = inviteState(inv);
          return (
            <li
              key={inv.id}
              className="flex flex-wrap items-center gap-3 rounded-xl bg-background/50 px-4 py-3 hairline"
            >
              <span className="font-mono text-gold">{inv.code}</span>
              <Badge tone="muted">{inv.role}</Badge>
              {state && <Badge tone="danger">{state}</Badge>}
              <span className="text-xs text-muted-foreground">
                {inv.uses_count}/{inv.max_uses} uses
                {inv.expires_at && ` · until ${new Date(inv.expires_at).toLocaleDateString()}`}
              </span>
              <span className="ml-auto flex gap-1">
                <Button
                  variant="ghost"
                  className="!px-2 !py-1 !text-xs"
                  aria-label={`Copy ${inv.code}`}
                  onClick={() => void copy(inv.code)}
                >
                  <Copy className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  className="!px-2 !py-1 !text-xs"
                  aria-label={`Revoke ${inv.code}`}
                  onClick={() =>
                    revokeInvite
                      .mutateAsync(inv.id)
                      .then(() => flash(`Revoked ${inv.code}.`))
                      .catch((e: Error) => toast.error(e.message))
                  }
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
