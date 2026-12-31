import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Bike,
  Download,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldOff,
  UserCheck,
} from "lucide-react";
import { AppShell, Badge, Button, Card, Input, Label, Textarea } from "@/components/AppShell";
import { Switch } from "@/components/ui/switch";
import { Modal } from "@/components/Modal";
import { EmptyState, LoadingRows } from "@/components/states";
import { RiderPhoto, RiderTag } from "@/components/RiderBits";
import { RidersInsideCard } from "@/components/RidersInsideCard";
import { requireRole } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useConfirm } from "@/hooks/useConfirm";
import { downloadBlob } from "@/lib/share";
import { parseEstateBranding } from "@/lib/estate-branding";
import { renderRiderStickerImage } from "@/lib/rider-sticker-image";
import {
  useManagedRiders,
  useReissueRiderSticker,
  useRiderDirectory,
  useRiderPhotoUrls,
  useSaveRider,
  useSetRiderStatus,
  useUpdateRiderSettings,
  type ManagedRider,
  type RiderForm,
} from "@/hooks/useRiders";

export const Route = createFileRoute("/app/manager/riders")({
  beforeLoad: () => requireRole("manager"),
  component: ManagerRidersPage,
});

const emptyForm: RiderForm = {
  fullName: "",
  phone: "",
  bikePlate: "",
  bikeDescription: "",
  idNumber: "",
  guarantorName: "",
  guarantorPhone: "",
  notes: "",
  expiresOn: "",
  consent: false,
};

function formatDate(d: string) {
  return new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ManagerRidersPage() {
  const { estate } = useAuth();
  const branding = parseEstateBranding(estate?.branding);
  const confirm = useConfirm();
  const { data: directory } = useRiderDirectory();
  const { data: riders, isLoading } = useManagedRiders();
  const photos = useRiderPhotoUrls((riders ?? []).map((r) => r.photo_path)).data ?? {};
  const setStatus = useSetRiderStatus();
  const reissue = useReissueRiderSticker();

  const [editing, setEditing] = useState<RiderForm | null>(null);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return riders ?? [];
    return (riders ?? []).filter((r) =>
      [r.full_name, r.tag_number, r.bike_plate, r.phone].some((v) => v.toLowerCase().includes(q)),
    );
  }, [riders, query]);

  const downloadSticker = async (r: ManagedRider, code = r.sticker_code) => {
    const blob = await renderRiderStickerImage({
      estateName: estate?.name ?? "Estate",
      tagNumber: r.tag_number,
      riderName: r.full_name,
      bikePlate: r.bike_plate,
      stickerCode: code,
      expiresOn: formatDate(r.expires_on),
      brandName: branding.display_name ?? "MyVila",
    });
    await downloadBlob(blob, `rider-sticker-${r.tag_number}.png`);
  };

  const [statusChange, setStatusChange] = useState<{
    rider: ManagedRider;
    status: "suspended" | "banned";
  } | null>(null);
  const [statusReason, setStatusReason] = useState("");

  const applyStatus = async (r: ManagedRider, status: ManagedRider["status"], reason?: string) => {
    try {
      await setStatus.mutateAsync({ id: r.id, status, reason });
      setStatusChange(null);
      toast.success(
        status === "active" ? `${r.tag_number} reactivated.` : `${r.tag_number} is now ${status}.`,
      );
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const changeStatus = (r: ManagedRider, status: ManagedRider["status"]) => {
    if (status === "active") return applyStatus(r, "active");
    setStatusReason("");
    setStatusChange({ rider: r, status });
  };

  const reissueSticker = async (r: ManagedRider) => {
    const ok = await confirm({
      title: `New sticker for ${r.tag_number}?`,
      description:
        "Use this if the sticker is lost, damaged or may have been copied. The old sticker stops working straight away.",
      confirmLabel: "Issue new sticker",
    });
    if (!ok) return;
    try {
      const code = await reissue.mutateAsync(r.id);
      await downloadSticker(r, code);
      toast.success("New sticker issued. The old one no longer works.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <AppShell
      title="Bike riders"
      subtitle="Registered riders, their stickers, and the rules at the gate"
      actions={
        directory?.enabled ? (
          <Button onClick={() => setEditing({ ...emptyForm })}>
            <Plus className="h-4 w-4" /> Register rider
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        <RiderSettingsCard />

        <RidersInsideCard />

        {directory?.enabled && (
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl">Registered riders</h2>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search name, tag, plate"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search riders"
                />
              </div>
            </div>
            {isLoading ? (
              <LoadingRows />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Bike}
                title={riders?.length ? "No rider matches" : "No riders registered yet"}
                description={
                  riders?.length
                    ? "Try a different name, tag number or plate."
                    : "Register the riders you trust. Each gets a tag number and a QR sticker for their bike."
                }
                action={
                  riders?.length ? undefined : (
                    <Button onClick={() => setEditing({ ...emptyForm })}>
                      <Plus className="h-4 w-4" /> Register rider
                    </Button>
                  )
                }
              />
            ) : (
              <ul className="divide-y divide-border/60">
                {filtered.map((r) => {
                  const expired = new Date(r.expires_on + "T23:59:59") < new Date();
                  return (
                    <li key={r.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                      <div className="flex flex-1 items-center gap-3">
                        <RiderPhoto
                          rider={r}
                          url={r.photo_path ? photos[r.photo_path] : undefined}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <RiderTag tag={r.tag_number} />
                            <span className="font-medium">{r.full_name}</span>
                            {r.status !== "active" && (
                              <Badge tone="danger">
                                {r.status === "banned" ? "Banned" : "Suspended"}
                              </Badge>
                            )}
                            {r.status === "active" && expired && (
                              <Badge tone="danger">Expired</Badge>
                            )}
                            {r.inside_since && <Badge tone="gold">Inside</Badge>}
                          </div>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {r.bike_plate}
                            {r.bike_description ? ` · ${r.bike_description}` : ""} ·{" "}
                            <a
                              className="underline-offset-2 hover:underline"
                              href={`tel:${r.phone}`}
                            >
                              {r.phone}
                            </a>
                          </p>
                          <p className="text-xs text-muted-foreground/80">
                            Valid until {formatDate(r.expires_on)} · {r.trips_30d} trip
                            {r.trips_30d === 1 ? "" : "s"} in 30 days
                            {r.status_reason ? ` · ${r.status_reason}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 sm:justify-end">
                        <Button variant="outline" onClick={() => downloadSticker(r)}>
                          <Download className="h-4 w-4" /> Sticker
                        </Button>
                        <Button
                          variant="ghost"
                          className="!px-3"
                          aria-label={`Edit ${r.full_name}`}
                          onClick={() =>
                            setEditing({
                              id: r.id,
                              fullName: r.full_name,
                              phone: r.phone,
                              bikePlate: r.bike_plate,
                              bikeDescription: r.bike_description ?? "",
                              idNumber: r.id_number ?? "",
                              guarantorName: r.guarantor_name ?? "",
                              guarantorPhone: r.guarantor_phone ?? "",
                              notes: r.notes ?? "",
                              expiresOn: r.expires_on,
                              consent: true,
                            })
                          }
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          className="!px-3"
                          aria-label={`New sticker for ${r.full_name}`}
                          onClick={() => reissueSticker(r)}
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                        {r.status === "active" ? (
                          <>
                            <Button
                              variant="ghost"
                              className="!px-3"
                              onClick={() => changeStatus(r, "suspended")}
                            >
                              Suspend
                            </Button>
                            <Button
                              variant="ghost"
                              className="!px-3"
                              onClick={() => changeStatus(r, "banned")}
                            >
                              <ShieldOff className="h-4 w-4" /> Ban
                            </Button>
                          </>
                        ) : (
                          <Button variant="outline" onClick={() => changeStatus(r, "active")}>
                            <UserCheck className="h-4 w-4" /> Reactivate
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}
      </div>

      <Modal
        open={Boolean(statusChange)}
        onOpenChange={(o) => !o && setStatusChange(null)}
        title={
          statusChange
            ? `${statusChange.status === "banned" ? "Ban" : "Suspend"} ${statusChange.rider.full_name}?`
            : ""
        }
        description={
          statusChange?.status === "banned"
            ? "They won't be let in again. If they are inside now, they can still leave."
            : "They can't come in until you reactivate them. If they are inside now, they can still leave."
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setStatusChange(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={setStatus.isPending}
              onClick={() =>
                statusChange &&
                applyStatus(
                  statusChange.rider,
                  statusChange.status,
                  statusReason.trim() || undefined,
                )
              }
            >
              {statusChange?.status === "banned" ? "Ban rider" : "Suspend rider"}
            </Button>
          </>
        }
      >
        <Label hint="Guards see this when they scan">Reason</Label>
        <Input
          value={statusReason}
          maxLength={300}
          placeholder="e.g. Reported for overcharging residents"
          onChange={(e) => setStatusReason(e.target.value)}
        />
      </Modal>

      <RiderFormModal
        form={editing}
        onClose={() => setEditing(null)}
        onSaved={async (saved, isNew) => {
          setEditing(null);
          if (isNew)
            toast.success(`${saved.tag_number} registered. Download the sticker from the list.`);
          else toast.success("Rider updated.");
        }}
      />
    </AppShell>
  );
}

function RiderSettingsCard() {
  const { data: directory } = useRiderDirectory();
  const update = useUpdateRiderSettings();
  const [draft, setDraft] = useState({ minutes: "20", start: "06:00", end: "21:00" });

  useEffect(() => {
    if (!directory) return;
    setDraft({
      minutes: String(directory.max_trip_minutes),
      start: directory.hours_start,
      end: directory.hours_end,
    });
  }, [directory]);

  if (!directory) return <LoadingRows rows={2} />;

  const save = async (patch: Partial<{ enabled: boolean; callInEnabled: boolean }> = {}) => {
    const minutes = Number(draft.minutes);
    try {
      await update.mutateAsync({
        enabled: patch.enabled ?? directory.enabled,
        callInEnabled: patch.callInEnabled ?? directory.call_in_enabled,
        maxTripMinutes: Number.isFinite(minutes) ? minutes : directory.max_trip_minutes,
        hoursStart: draft.start,
        hoursEnd: draft.end,
      });
      toast.success("Rider rules saved.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const changed =
    draft.minutes !== String(directory.max_trip_minutes) ||
    draft.start !== directory.hours_start ||
    draft.end !== directory.hours_end;

  return (
    <Card>
      <div className="space-y-5">
        <ToggleRow
          title="Allow registered bike riders"
          description="Bikes stay out unless their rider is registered here. Turning this off stops all bike entry."
          checked={directory.enabled}
          disabled={update.isPending}
          onChange={(v) =>
            save({ enabled: v, callInEnabled: v ? directory.call_in_enabled : false })
          }
        />
        {directory.enabled && (
          <>
            <ToggleRow
              title="Residents can call a rider from inside"
              description={
                directory.call_in_enabled
                  ? "On: a resident can request a rider in the app, and guards can ask a resident to approve a rider waiting at the gate."
                  : "Off: a bike comes in only with a resident on board, and the guard records who."
              }
              checked={directory.call_in_enabled}
              disabled={update.isPending}
              onChange={(v) => save({ callInEnabled: v })}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label hint="5–240">Time limit per trip (min)</Label>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={5}
                  max={240}
                  value={draft.minutes}
                  onChange={(e) => setDraft({ ...draft, minutes: e.target.value })}
                />
              </div>
              <div>
                <Label>Bikes allowed from</Label>
                <Input
                  type="time"
                  value={draft.start}
                  onChange={(e) => setDraft({ ...draft, start: e.target.value })}
                />
              </div>
              <div>
                <Label>Until</Label>
                <Input
                  type="time"
                  value={draft.end}
                  onChange={(e) => setDraft({ ...draft, end: e.target.value })}
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Guards and managers get an alert when a rider stays longer than the time limit. Riders
              can always leave, at any hour.
            </p>
            {changed && (
              <Button onClick={() => save()} disabled={update.isPending}>
                Save rules
              </Button>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-muted-foreground">{description}</span>
      </span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={title} />
    </label>
  );
}

function RiderFormModal({
  form,
  onClose,
  onSaved,
}: {
  form: RiderForm | null;
  onClose: () => void;
  onSaved: (saved: { tag_number: string }, isNew: boolean) => void;
}) {
  const save = useSaveRider();
  const [draft, setDraft] = useState<RiderForm>(emptyForm);
  const [photo, setPhoto] = useState<File | null>(null);

  useEffect(() => {
    if (form) {
      setDraft(form);
      setPhoto(null);
    }
  }, [form]);

  const isNew = !form?.id;
  const set = (patch: Partial<RiderForm>) => setDraft((d) => ({ ...d, ...patch }));

  const submit = async () => {
    try {
      const saved = await save.mutateAsync({ form: draft, photo });
      onSaved(saved, isNew);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <Modal
      open={Boolean(form)}
      onOpenChange={(o) => !o && onClose()}
      title={isNew ? "Register a rider" : `Edit rider`}
      description={
        isNew
          ? "The rider gets the next tag number and a QR sticker. Take their photo so guards can check it's them."
          : undefined
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={save.isPending || (isNew && !draft.consent)}>
            {save.isPending ? "Saving…" : isNew ? "Register rider" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label>Photo</Label>
          <Input
            type="file"
            accept="image/*"
            capture="user"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          />
        </div>
        <div>
          <Label>Full name</Label>
          <Input value={draft.fullName} onChange={(e) => set({ fullName: e.target.value })} />
        </div>
        <div>
          <Label>Phone</Label>
          <Input
            type="tel"
            inputMode="tel"
            value={draft.phone}
            onChange={(e) => set({ phone: e.target.value })}
          />
        </div>
        <div>
          <Label>Bike plate</Label>
          <Input
            value={draft.bikePlate}
            onChange={(e) => set({ bikePlate: e.target.value.toUpperCase() })}
          />
        </div>
        <div>
          <Label hint="Optional">Bike description</Label>
          <Input
            placeholder="Red Bajaj Boxer"
            value={draft.bikeDescription}
            onChange={(e) => set({ bikeDescription: e.target.value })}
          />
        </div>
        <div>
          <Label hint="Only managers see this">ID number (NIN)</Label>
          <Input value={draft.idNumber} onChange={(e) => set({ idNumber: e.target.value })} />
        </div>
        <div>
          <Label hint="Default: 1 year">Valid until</Label>
          <Input
            type="date"
            value={draft.expiresOn}
            onChange={(e) => set({ expiresOn: e.target.value })}
          />
        </div>
        <div>
          <Label hint="Optional">Guarantor name</Label>
          <Input
            value={draft.guarantorName}
            onChange={(e) => set({ guarantorName: e.target.value })}
          />
        </div>
        <div>
          <Label hint="Optional">Guarantor phone</Label>
          <Input
            type="tel"
            value={draft.guarantorPhone}
            onChange={(e) => set({ guarantorPhone: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <Label hint="Only managers see this">Notes</Label>
          <Textarea rows={2} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} />
        </div>
        {isNew && (
          <label className="flex items-start gap-3 text-sm sm:col-span-2">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"
              checked={draft.consent}
              onChange={(e) => set({ consent: e.target.checked })}
            />
            <span>
              The rider agreed to be registered, photographed, and to have their gate trips
              recorded.
            </span>
          </label>
        )}
      </div>
    </Modal>
  );
}
