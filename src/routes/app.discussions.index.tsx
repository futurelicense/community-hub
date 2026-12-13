import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Badge } from "@/components/AppShell";
import { MobileCard, SectionTitle } from "@/components/resident/MobileCard";
import { requireEstateModule } from "@/lib/guards";
import { useDiscussionChannels } from "@/hooks/useDiscussions";
import { Megaphone, MessageCircle, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/app/discussions/")({
  beforeLoad: () => requireEstateModule("discussions"),
  component: DiscussionsIndex,
});

function channelIcon(kind: string) {
  if (kind === "announcements") return Megaphone;
  return MessageCircle;
}

function DiscussionsIndex() {
  const { data: channels = [], isLoading } = useDiscussionChannels();

  return (
    <AppShell title="Estate discussions" subtitle="Community channels — supplementary to WhatsApp">
      <MobileCard className="!p-4">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Official announcements from management appear in{" "}
          <strong className="text-foreground">Announcements</strong>. Use{" "}
          <strong className="text-foreground">General</strong> to chat with neighbours. For repairs
          or issues, use Complaints.
        </p>
      </MobileCard>

      <SectionTitle className="mt-6">Channels</SectionTitle>

      {isLoading ? (
        <MobileCard className="!py-12 text-center text-base text-muted-foreground">
          Loading channels…
        </MobileCard>
      ) : channels.length === 0 ? (
        <MobileCard className="!py-12 text-center">
          <MessageCircle className="mx-auto h-10 w-10 text-gold" />
          <p className="mt-4 text-base text-muted-foreground">
            No channels yet. Ask your estate manager to enable discussions.
          </p>
        </MobileCard>
      ) : (
        <div className="space-y-3">
          {channels.map((c) => {
            const Icon = channelIcon(c.kind);
            return (
              <Link key={c.id} to="/app/discussions/$channelId" params={{ channelId: c.id }}>
                <MobileCard className="resident-menu-row flex items-center gap-4 !px-4 active:scale-[0.99]">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/15 text-gold">
                    <Icon className="h-7 w-7" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-semibold">{c.name}</span>
                      {c.post_policy === "managers_only" && <Badge tone="gold">Official</Badge>}
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {c.description ??
                        (c.post_policy === "managers_only"
                          ? "Management posts only"
                          : "Everyone in the estate can chat")}
                    </p>
                  </div>
                  <ChevronRight className="h-6 w-6 shrink-0 text-gold" />
                </MobileCard>
              </Link>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
