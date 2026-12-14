import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppShell, Button, Input } from "@/components/AppShell";
import { MobileCard } from "@/components/resident/MobileCard";
import { requireEstateModule } from "@/lib/guards";
import {
  canPostInChannel,
  useDiscussionChannels,
  useDiscussionMessages,
  useSendDiscussionMessage,
} from "@/hooks/useDiscussions";
import { useAuth } from "@/contexts/AuthContext";
import { timeAgo } from "@/lib/format";
import { Send, Lock } from "lucide-react";

export const Route = createFileRoute("/app/discussions/$channelId")({
  beforeLoad: () => requireEstateModule("discussions"),
  component: DiscussionRoom,
});

function DiscussionRoom() {
  const { channelId } = Route.useParams();
  const { role } = useAuth();
  const { data: channels = [] } = useDiscussionChannels();
  const channel = channels.find((c) => c.id === channelId);
  const { data: messages = [], isLoading } = useDiscussionMessages(channelId);
  const sendMessage = useSendDiscussionMessage();
  const [body, setBody] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const canPost = canPostInChannel(channel, role);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || !canPost) return;
    await sendMessage.mutateAsync({ channelId, body });
    setBody("");
  };

  return (
    <AppShell
      title={channel?.name ?? "Discussion"}
      subtitle={
        channel?.post_policy === "managers_only"
          ? "Official updates from management"
          : "Chat with your neighbours"
      }
      actions={
        <Link to="/app/discussions">
          <Button variant="outline" className="!text-sm">
            All channels
          </Button>
        </Link>
      }
    >
      <MobileCard className="flex h-[calc(100dvh-14rem)] flex-col !p-0 overflow-hidden">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {isLoading ? (
            <p className="text-center text-base text-muted-foreground">Loading messages…</p>
          ) : messages.length === 0 ? (
            <p className="py-8 text-center text-base text-muted-foreground">
              {canPost ? "No messages yet. Say hello!" : "No announcements yet."}
            </p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="rounded-2xl bg-background/50 px-4 py-3 hairline">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-base font-semibold">
                    {m.member?.full_name ?? "Member"}
                    {m.member?.unit_label ? ` · Unit ${m.member.unit_label}` : ""}
                  </span>
                  <span className="text-xs text-muted-foreground">{timeAgo(m.created_at)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-base leading-relaxed">{m.body}</p>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {canPost ? (
          <form onSubmit={submit} className="flex gap-2 border-t border-border p-4">
            <Input
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a message…"
              className="flex-1 !text-base"
            />
            <Button
              aria-label="Send message"
              type="submit"
              disabled={!body.trim() || sendMessage.isPending}
              className="!px-4"
            >
              <Send className="h-5 w-5" />
            </Button>
          </form>
        ) : (
          <div className="flex items-center gap-2 border-t border-border bg-muted/30 px-4 py-4 text-sm text-muted-foreground">
            <Lock className="h-4 w-4 shrink-0" />
            Only estate management can post here. You can read all updates.
          </div>
        )}
      </MobileCard>
    </AppShell>
  );
}
