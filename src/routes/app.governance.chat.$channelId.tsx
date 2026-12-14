import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppShell, Card, Button, Input } from "@/components/AppShell";
import { requireGovernanceModule } from "@/lib/guards";
import {
  useCommitteeChannels,
  useCommitteeMessages,
  useSendCommitteeMessage,
} from "@/hooks/useGovernance";
import { timeAgo } from "@/lib/format";
import { Send } from "lucide-react";

export const Route = createFileRoute("/app/governance/chat/$channelId")({
  beforeLoad: () => requireGovernanceModule(),
  component: CommitteeChatRoom,
});

function CommitteeChatRoom() {
  const { channelId } = Route.useParams();
  const { data: channels = [] } = useCommitteeChannels();
  const channel = channels.find((c) => c.id === channelId);
  const { data: messages = [], isLoading } = useCommitteeMessages(channelId);
  const sendMessage = useSendCommitteeMessage();
  const [body, setBody] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    await sendMessage.mutateAsync({ channelId, body });
    setBody("");
  };

  return (
    <AppShell
      title={channel?.name ?? "Committee chat"}
      subtitle={channel?.description ?? "Leadership channel"}
      actions={
        <Link to="/app/governance/chat">
          <Button variant="outline">All channels</Button>
        </Link>
      }
    >
      <Card className="flex h-[calc(100dvh-12rem)] flex-col !p-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <p className="text-center text-sm text-muted-foreground">Loading messages…</p>
          ) : messages.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">
              No messages yet. Start the conversation.
            </p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="rounded-xl bg-background/50 px-4 py-3 hairline">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">
                    {m.member?.full_name ?? "Member"}
                    {m.member?.unit_label ? ` · ${m.member.unit_label}` : ""}
                  </span>
                  <span className="text-xs text-muted-foreground">{timeAgo(m.created_at)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm">{m.body}</p>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={submit} className="flex gap-2 border-t border-border p-4">
          <Input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write a message…"
            className="flex-1"
          />
          <Button
            aria-label="Send message"
            type="submit"
            disabled={!body.trim() || sendMessage.isPending}
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </Card>
    </AppShell>
  );
}
