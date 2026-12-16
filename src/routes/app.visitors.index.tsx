import { useState } from "react";
import { Modal } from "@/components/Modal";
import { GatePassPreview } from "@/components/resident/GatePassPreview";
import { renderVisitorPassImage } from "@/lib/visitor-pass-image";
import { downloadBlob, shareVisitorInvite } from "@/lib/share";
import { toast } from "sonner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Button, Badge } from "@/components/AppShell";
import { MobileCard, SectionTitle } from "@/components/resident/MobileCard";
import { timeAgo } from "@/lib/format";
import { Plus, QrCode, Phone, Car, ScanLine } from "lucide-react";
import { requireMembership } from "@/lib/guards";
import { useVisitors } from "@/hooks/useVisitors";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/app/visitors/")({
  beforeLoad: () => requireMembership(),
  component: VisitorsList,
});

function VisitorsList() {
  const {
    data: visitors = [],
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useVisitors();
  const { role, estate } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const selected = visitors.find((visitor) => visitor.id === selectedId);
  const pass = selected
    ? {
        guestName: selected.name,
        entryCode: selected.code,
        exitCode: selected.exit_code ?? "",
        estateName: estate?.name ?? "Estate",
        hostUnit: selected.host_unit ?? "",
        validFrom: selected.valid_from,
        validTo: selected.valid_to,
        vehicle: selected.vehicle,
      }
    : null;
  async function exportPass(action: "share" | "save") {
    if (!pass || busy) return;
    setBusy(true);
    try {
      const blob = await renderVisitorPassImage(pass);
      if (action === "save") await downloadBlob(blob, `visitor-${pass.entryCode}.png`);
      else {
        const result = await shareVisitorInvite(pass, blob);
        if (result === "copied") toast.success("Invite copied");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        toast.error("Could not export this pass. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const isResident = role === "resident";

  return (
    <AppShell
      title={isResident ? "My guests" : "Visitors"}
      subtitle={
        isResident
          ? "People you have invited to the gate"
          : "Visitor passes and their arrival status"
      }
      actions={
        role === "resident" ? (
          <Link to="/app/visitors/new">
            <Button className="!h-12 !min-w-[7rem] !rounded-2xl !px-4 !text-base !font-semibold">
              <Plus className="h-5 w-5" /> Invite
            </Button>
          </Link>
        ) : (
          // Only residents create passes; staff get a shortcut to the scanner instead.
          <Link to="/app/security">
            <Button>
              <ScanLine className="h-4 w-4" /> Scanner
            </Button>
          </Link>
        )
      }
    >
      {isResident && (
        <Link to="/app/visitors/new" className="mb-5 block">
          <div className="resident-hero-cta flex items-center gap-4 bg-accent-gradient text-accent-foreground shadow-glow active:scale-[0.99]">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-black/15">
              <QrCode className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold">Invite a new guest</p>
              <p className="text-sm opacity-95">Create a gate pass they can show on arrival</p>
            </div>
          </div>
        </Link>
      )}

      {error && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          Could not load history. Please try again.
        </p>
      )}
      {isLoading ? (
        <MobileCard className="!py-14 text-center text-base text-muted-foreground">
          {isResident ? "Loading your guests…" : "Loading visitor passes…"}
        </MobileCard>
      ) : visitors.length === 0 ? (
        <MobileCard className="!py-14 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary/15 text-gold">
            <QrCode className="h-8 w-8" />
          </div>
          <h2 className="mt-5 font-display text-2xl">
            {isResident ? "No guests yet" : "No visitor passes yet"}
          </h2>
          <p className="mx-auto mt-3 max-w-xs text-base leading-relaxed text-muted-foreground">
            {isResident
              ? "When you invite someone, their gate pass will appear here."
              : "Passes residents create appear here, with their status as guests arrive and leave."}
          </p>
          {role === "resident" && (
            <Link to="/app/visitors/new">
              <Button className="mt-8 !rounded-2xl !px-6 !py-3 !text-base">
                <Plus className="h-5 w-5" /> Invite your first guest
              </Button>
            </Link>
          )}
        </MobileCard>
      ) : (
        <div className="space-y-3">
          {isResident && <SectionTitle>Your invites</SectionTitle>}
          {visitors.map((v) => (
            <MobileCard key={v.id} className="!p-5" onClick={() => setSelectedId(v.id)}>
              <div className="flex items-start gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/15 text-gold">
                  <QrCode className="h-7 w-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold">{v.name}</span>
                    <Badge
                      tone={
                        v.status === "arrived"
                          ? "success"
                          : v.status === "exited"
                            ? "muted"
                            : "gold"
                      }
                    >
                      {v.status === "pending"
                        ? "Waiting"
                        : v.status === "arrived"
                          ? "At gate"
                          : "Left"}
                    </Badge>
                  </div>
                  <div className="mt-2 space-y-1">
                    <div className="font-mono text-lg tracking-[0.12em] text-gold">
                      In: {v.code}
                    </div>
                    {v.exit_code && (
                      <div className="font-mono text-lg tracking-[0.12em] text-muted-foreground">
                        Out: {v.exit_code}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-4 w-4" /> {v.phone}
                    </span>
                    {v.vehicle && (
                      <span className="inline-flex items-center gap-1.5">
                        <Car className="h-4 w-4" /> {v.vehicle}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 text-sm text-muted-foreground">
                    Unit {v.host_unit} · {timeAgo(v.created_at)} · Open pass
                  </div>
                </div>
              </div>
            </MobileCard>
          ))}
        </div>
      )}
      {hasNextPage && (
        <Button
          variant="outline"
          className="mt-4"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {isFetchingNextPage ? "Loading…" : "Load more visitors"}
        </Button>
      )}
      <Modal
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        title={selected ? `${selected.name}’s invite` : "Visitor invite"}
        description="Show the entry QR on arrival and the exit QR when leaving."
        footer={
          <>
            <Button variant="outline" disabled={busy} onClick={() => void exportPass("save")}>
              Save pass
            </Button>
            <Button disabled={busy} onClick={() => void exportPass("share")}>
              {busy ? "Preparing…" : "Share pass"}
            </Button>
          </>
        }
      >
        {pass && <GatePassPreview {...pass} />}
      </Modal>
    </AppShell>
  );
}
