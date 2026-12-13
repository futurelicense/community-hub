import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell, Card, Button } from "@/components/AppShell";
import { AlertTriangle, Wallet } from "lucide-react";
import { requireServiceSuspendedPage } from "@/lib/guards";
import { useMemberServiceSuspended } from "@/hooks/useMemberService";

export const Route = createFileRoute("/app/service-suspended")({
  beforeLoad: () => requireServiceSuspendedPage(),
  component: ServiceSuspendedPage,
});

function ServiceSuspendedPage() {
  const { data: isSuspended } = useMemberServiceSuspended();
  const navigate = useNavigate();

  useEffect(() => {
    if (isSuspended === false) {
      void navigate({ to: "/app/resident" });
    }
  }, [isSuspended, navigate]);

  return (
    <AppShell title="Service suspended" hideTitle>
      <div className="mx-auto max-w-md pt-8 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h1 className="mt-6 font-display text-3xl">Platform access paused</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Your estate service period has expired or an outstanding levy is overdue. Pay your levy to
          restore full access — panic alerts, visitors, marketplace, and governance.
        </p>
        <Card className="mt-8 !p-6 text-left">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-gold">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-medium">Wallet & levies still available</div>
              <div className="text-xs text-muted-foreground">
                Top up and pay outstanding dues to restore service.
              </div>
            </div>
          </div>
          <Link to="/app/wallet" className="mt-5 block">
            <Button className="w-full">Go to wallet & pay levy</Button>
          </Link>
        </Card>
      </div>
    </AppShell>
  );
}
