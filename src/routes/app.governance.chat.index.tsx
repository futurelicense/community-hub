import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge } from "@/components/AppShell";
import { requireGovernanceModule } from "@/lib/guards";
import { useAccessibleChannels } from "@/hooks/useGovernance";
import { ArrowRight, MessageSquare } from "lucide-react";

export const Route = createFileRoute("/app/governance/chat/")({
  beforeLoad: () => requireGovernanceModule(),
  component: CommitteeChatIndex,
});

function CommitteeChatIndex() {
  const channels = useAccessibleChannels();

  return (
    <AppShell
      title="Committee chat"
      subtitle="Role-scoped channels for estate leadership"
      actions={
        <Link to="/app/governance">
          <Badge tone="muted">Governance</Badge>
        </Link>
      }
    >
      {channels.length === 0 ? (
        <Card className="!p-12 text-center">
          <MessageSquare className="mx-auto h-10 w-10 text-gold" />
          <h2 className="mt-4 font-display text-2xl">No channels yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Seed governance roles to create committee channels, or ask your estate manager to assign
            you a leadership role.
          </p>
          <Link
            to="/app/governance"
            className="mt-4 inline-block text-sm text-gold hover:underline"
          >
            Back to governance
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {channels.map((c) => (
            <Link
              key={c.id}
              to="/app/governance/chat/$channelId"
              params={{ channelId: c.id }}
              className="flex items-center gap-4 rounded-2xl hairline bg-card p-5 shadow-card transition hover:border-primary/40"
            >
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/15 text-gold">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{c.name}</div>
                {c.description && (
                  <div className="truncate text-xs text-muted-foreground">{c.description}</div>
                )}
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
