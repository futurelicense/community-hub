import { LoadingRows } from "@/components/states";
import { toast } from "sonner";
import { useConfirm } from "@/hooks/useConfirm";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminShell } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import {
  usePlatformSetAdmin,
  usePlatformUser,
  usePlatformWalletAdjust,
} from "@/hooks/usePlatformAdmin";
import { formatNaira } from "@/lib/format";
import { Badge, Button, Input, Label } from "@/components/AppShell";

export const Route = createFileRoute("/app/admin/users/$userId")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminUserDetail,
});

function AdminUserDetail() {
  const confirm = useConfirm();
  const { userId } = Route.useParams();
  const { data, isLoading, error } = usePlatformUser(userId);
  const setAdmin = usePlatformSetAdmin();
  const walletAdjust = usePlatformWalletAdjust();
  const [memberId, setMemberId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const user = data?.user;
  const memberships = data?.memberships ?? [];

  const adjust = async () => {
    if (!memberId || !amount) return;
    try {
      await walletAdjust.mutateAsync({ memberId, amount: Number(amount), reason });
      toast.success("Wallet adjusted.");
      setAmount("");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const grantAdmin = async () => {
    if (!user?.email) return;
    const ok = await confirm({
      title: "Grant platform admin?",
      description: `${user.email} will be able to manage every estate, member and payment on the platform.`,
      confirmLabel: "Grant admin",
      destructive: true,
    });
    if (!ok) return;
    try {
      await setAdmin.mutateAsync({ email: user.email, grant: true });
      toast.success("Platform admin granted.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <AdminShell
      title={user?.full_name ?? "User"}
      subtitle={user?.email ?? userId}
      breadcrumbs={[
        { label: "Admin", to: "/app/admin" },
        { label: "Users", to: "/app/admin/users" },
        { label: user?.full_name ?? "Detail" },
      ]}
    >
      {error && <AdminCard className="mb-4 text-destructive">{(error as Error).message}</AdminCard>}
      {isLoading && <LoadingRows rows={3} />}

      {user && (
        <div className="grid gap-6 md:grid-cols-2">
          <AdminCard>
            <h2 className="font-display text-xl">Profile</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Email</dt>
                <dd>{user.email ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Phone</dt>
                <dd>{user.phone ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Platform admin</dt>
                <dd>
                  {user.is_platform_admin ? (
                    <Badge tone="gold">Yes</Badge>
                  ) : (
                    <Badge tone="muted">No</Badge>
                  )}
                </dd>
              </div>
            </dl>
            {user.email && !user.is_platform_admin && (
              <Button
                variant="outline"
                className="mt-4"
                onClick={grantAdmin}
                disabled={setAdmin.isPending}
              >
                Grant platform admin
              </Button>
            )}
          </AdminCard>

          <AdminCard>
            <h2 className="font-display text-xl">Wallet adjustment</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Credit (positive) or debit (negative) a member wallet
            </p>
            <div className="mt-4 grid gap-3">
              <div>
                <Label>Member ID</Label>
                <Input
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  placeholder="from membership below"
                />
              </div>
              <div>
                <Label>Amount (₦)</Label>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="5000 or -1000"
                />
              </div>
              <div>
                <Label>Reason</Label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Support credit"
                />
              </div>
              <Button onClick={adjust} disabled={walletAdjust.isPending}>
                Apply adjustment
              </Button>
            </div>
          </AdminCard>

          <AdminCard className="lg:col-span-2">
            <h2 className="font-display text-xl">Estate memberships</h2>
            <ul className="mt-4 space-y-2">
              {memberships.length === 0 ? (
                <li className="text-sm text-muted-foreground">No memberships</li>
              ) : (
                memberships.map((m) => (
                  <li
                    key={m.member_id}
                    className="flex flex-wrap items-center gap-3 rounded-xl bg-background/50 p-4 hairline"
                  >
                    <div className="flex-1 min-w-[200px]">
                      <div className="font-medium">{m.estate_name}</div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {m.slug} · {m.member_id}
                      </div>
                    </div>
                    <Badge tone="gold">{m.role}</Badge>
                    <Badge tone={m.status === "active" ? "success" : "danger"}>{m.status}</Badge>
                    <span className="text-sm">{formatNaira(Number(m.wallet_balance ?? 0))}</span>
                    <Link
                      to="/app/admin/estates/$estateId"
                      params={{ estateId: m.estate_id }}
                      className="text-sm text-gold hover:underline"
                    >
                      Estate →
                    </Link>
                    <button
                      type="button"
                      className="text-xs text-muted-foreground hover:text-gold"
                      onClick={() => setMemberId(m.member_id)}
                    >
                      Use for adjust
                    </button>
                  </li>
                ))
              )}
            </ul>
          </AdminCard>
        </div>
      )}
    </AdminShell>
  );
}
