import { toast } from "sonner";
import { useConfirm } from "@/hooks/useConfirm";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { AdminCard, AdminShell, AdminTable } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import {
  usePlatformAddMember,
  usePlatformMemberInvitations,
  usePlatformCancelMemberInvitation,
  usePlatformAppointManager,
  usePlatformBulkAddMembers,
  usePlatformCreateInvite,
  usePlatformDeleteLevy,
  usePlatformEstate,
  usePlatformInvites,
  usePlatformLevies,
  usePlatformMembers,
  usePlatformRevokeInvite,
  usePlatformUpdateEstate,
  usePlatformUpdateEstateModules,
  usePlatformUpdateMember,
  usePlatformUpsertLevy,
} from "@/hooks/usePlatformAdmin";
import type { EstateBranding, EstateStatus, MemberRole } from "@/lib/supabase/database.types";
import { parseEstateBranding } from "@/lib/estate-branding";
import { parseEstateModules } from "@/lib/estate-modules";
import { formatNaira } from "@/lib/format";
import { Badge, Button, Input, Label, Select } from "@/components/AppShell";
import { usePlatformSetVehicleStickerPolicy } from "@/hooks/useVehicleStickers";
import { INVITE_DEFAULTS, generateInviteCode } from "@/lib/invite-code";
import { parseMemberCsv } from "@/lib/member-csv";
import {
  Car,
  Crown,
  MessageCircle,
  Palette,
  ShoppingBag,
  Trash2,
  Upload,
  UserPlus,
  Wallet,
  Wrench,
} from "lucide-react";

export const Route = createFileRoute("/app/admin/estates/$estateId")({
  beforeLoad: () => requirePlatformAdmin(),
  component: PlatformEstateDetail,
});

const ROLES: MemberRole[] = ["resident", "guard", "manager"];
type Tab = "members" | "invites" | "branding" | "modules" | "lifecycle" | "finance";

function ModuleToggle({
  icon: Icon,
  title,
  description,
  enabled,
  loading,
  onToggle,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  enabled: boolean;
  loading?: boolean;
  onToggle: (enabled: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl bg-background/50 p-4 hairline">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-gold">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium">{title}</span>
          <Badge tone={enabled ? "success" : "muted"}>{enabled ? "On" : "Off"}</Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        type="button"
        disabled={loading}
        onClick={() => onToggle(!enabled)}
        className={
          "relative h-8 w-14 shrink-0 rounded-full transition " +
          (enabled ? "bg-success" : "bg-muted") +
          (loading ? " opacity-50" : "")
        }
        aria-pressed={enabled}
        aria-label={`${title} ${enabled ? "on" : "off"}`}
      >
        <span
          className={
            "absolute top-1 h-6 w-6 rounded-full bg-white shadow transition " +
            (enabled ? "left-7" : "left-1")
          }
        />
      </button>
    </div>
  );
}

function PlatformEstateDetail() {
  const confirm = useConfirm();
  const { estateId } = Route.useParams();
  const [tab, setTab] = useState<Tab>("members");
  const { data: estateDetail } = usePlatformEstate(estateId);
  const estate = estateDetail;
  const branding = parseEstateBranding(estate?.branding);
  const modules = parseEstateModules(estate?.modules);
  const updateModules = usePlatformUpdateEstateModules(estateId);
  const setStickerPolicy = usePlatformSetVehicleStickerPolicy();
  const stickerEnabled = Boolean(
    (estate as { vehicle_stickers_enabled?: boolean } | undefined)?.vehicle_stickers_enabled,
  );
  const stickerQuota = Number(
    (estate as { vehicle_sticker_resident_quota?: number } | undefined)
      ?.vehicle_sticker_resident_quota ?? 0,
  );
  const [stickerQuotaInput, setStickerQuotaInput] = useState("0");
  useEffect(() => {
    setStickerQuotaInput(String(stickerQuota));
  }, [estate?.id, stickerQuota]);
  const { data: members = [], isLoading, error } = usePlatformMembers(estateId);
  const { data: invites = [] } = usePlatformInvites(estateId);
  const { data: levies = [] } = usePlatformLevies(estateId);
  const updateMember = usePlatformUpdateMember(estateId);
  const addMember = usePlatformAddMember(estateId);
  const { data: memberInvitations = [], error: invitationError } =
    usePlatformMemberInvitations(estateId);
  const cancelMemberInvitation = usePlatformCancelMemberInvitation(estateId);
  const bulkAdd = usePlatformBulkAddMembers(estateId);
  const appointManager = usePlatformAppointManager(estateId);
  const updateEstate = usePlatformUpdateEstate();
  const createInvite = usePlatformCreateInvite();
  const revokeInvite = usePlatformRevokeInvite(estateId);
  const upsertLevy = usePlatformUpsertLevy(estateId);
  const deleteLevy = usePlatformDeleteLevy(estateId);
  const fileRef = useRef<HTMLInputElement>(null);

  const [addEmail, setAddEmail] = useState("");
  const [addUnit, setAddUnit] = useState("");
  const [addRole, setAddRole] = useState<MemberRole>("resident");
  const [managerEmail, setManagerEmail] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [brandForm, setBrandForm] = useState<EstateBranding>({});
  const [levyName, setLevyName] = useState("");
  const [levyAmount, setLevyAmount] = useState("");

  const flash = (text: string) => toast(text);

  const setStatus = async (status: EstateStatus) => {
    try {
      await updateEstate.mutateAsync({ estateId, status });
      flash(`Estate marked ${status}.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const saveBranding = async () => {
    try {
      await updateEstate.mutateAsync({ estateId, branding: { ...branding, ...brandForm } });
      flash("Branding saved. Members will see theme on next load.");
      setBrandForm({});
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const toggleModule = async (
    key: "marketplace" | "artisans" | "discussions",
    enabled: boolean,
    label: string,
  ) => {
    try {
      await updateModules.mutateAsync({ [key]: enabled });
      flash(`${label} ${enabled ? "enabled" : "disabled"}.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "members", label: "People" },
    { id: "invites", label: "Invites" },
    { id: "branding", label: "Whitelabel" },
    { id: "modules", label: "Modules" },
    { id: "lifecycle", label: "Lifecycle" },
    { id: "finance", label: "Levies" },
  ];

  return (
    <AdminShell
      title={branding.display_name || estate?.name || "Estate"}
      subtitle={estate?.slug}
      breadcrumbs={[
        { label: "Admin", to: "/app/admin" },
        { label: "Estates", to: "/app/admin/estates" },
        { label: estate?.name ?? "Detail" },
      ]}
    >
      {error && <AdminCard className="mb-4 text-destructive">{(error as Error).message}</AdminCard>}

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={
              "rounded-full px-4 py-2 text-sm font-medium transition hairline " +
              (tab === t.id
                ? "bg-gold-gradient text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground")
            }
          >
            {t.label}
          </button>
        ))}
        {estate?.status && estate.status !== "active" && (
          <span className="ml-auto">
            <Badge tone="danger">{estate.status}</Badge>
          </span>
        )}
      </div>

      {tab === "members" && (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <AdminCard>
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-gold" />
                <h2 className="font-display text-xl">Appoint manager</h2>
              </div>
              <div className="mt-4 flex gap-2">
                <Input
                  value={managerEmail}
                  onChange={(e) => setManagerEmail(e.target.value)}
                  placeholder="email"
                  className="flex-1"
                />
                <Button
                  onClick={() =>
                    appointManager
                      .mutateAsync({ email: managerEmail })
                      .then((result) => {
                        setManagerEmail("");
                        if (result?.invited) {
                          toast.success("Manager invitation saved", {
                            description:
                              "They become manager when they sign up with this email. Copy their sign-up link from the invitations list.",
                          });
                        } else {
                          toast.success("Manager appointed.");
                        }
                      })
                      .catch((e) => toast.error((e as Error).message))
                  }
                >
                  Appoint
                </Button>
              </div>
            </AdminCard>
            <AdminCard>
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-gold" />
                <h2 className="font-display text-xl">Add member</h2>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Existing users are added immediately. New users receive a pending invitation; share
                their sign-up link to get them started.
              </p>
              <form
                aria-label="Add estate member"
                className="mt-4 grid gap-2 sm:grid-cols-3"
                onSubmit={async (event) => {
                  event.preventDefault();
                  try {
                    const result = await addMember.mutateAsync({
                      email: addEmail,
                      role: addRole,
                      unitLabel: addUnit,
                    });
                    flash(
                      result.invited
                        ? "Invitation saved. Copy the sign-up link below and share it with the resident."
                        : "Member added.",
                    );
                    setAddEmail("");
                    setAddUnit("");
                  } catch (error) {
                    toast.error((error as Error).message);
                  }
                }}
              >
                <Input
                  aria-label="Member email"
                  type="email"
                  required
                  value={addEmail}
                  onChange={(event) => setAddEmail(event.target.value)}
                  placeholder="Email address"
                  className="sm:col-span-2"
                />
                <Select
                  aria-label="Member role"

                  value={addRole}
                  onChange={(event) => setAddRole(event.target.value as MemberRole)}
                >
                  <option value="resident">Resident</option>
                  <option value="guard">Guard</option>
                </Select>
                <Input
                  aria-label="Member unit"
                  value={addUnit}
                  onChange={(event) => setAddUnit(event.target.value)}
                  placeholder="Unit or house number (optional)"
                  className="sm:col-span-3"
                />
                <Button type="submit" className="sm:col-span-3" disabled={addMember.isPending}>
                  {addMember.isPending ? "Saving…" : "Add member"}
                </Button>
              </form>
            </AdminCard>
          </div>

          <AdminCard>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl">Bulk import (CSV)</h2>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  const { rows, errors } = parseMemberCsv(text);
                  e.target.value = "";
                  if (errors.length) {
                    flash(errors.slice(0, 3).join(" "));
                    return;
                  }
                  bulkAdd
                    .mutateAsync(rows)
                    .then((r) =>
                      flash(
                        `Added ${r.added}, pending invitations ${r.invited ?? 0}, skipped ${r.skipped}.`,
                      ),
                    )
                    .catch((err) => toast.error((err as Error).message));
                }}
              />
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                <Upload className="mr-2 h-4 w-4" />
                Upload CSV
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Format: <code className="text-gold">email,role,unit</code> — new email addresses
              create pending invitations.
            </p>
          </AdminCard>

          <AdminCard>
            <h2 className="font-display text-xl">
              Pending member invitations ({memberInvitations.length})
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Share the sign-up link. The person must verify this exact email address to join the
              estate automatically. No invitation email has been sent.
            </p>
            {invitationError && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                Could not load member invitations.
              </p>
            )}
            <div className="mt-4 space-y-3">
              {memberInvitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"
                >
                  <div>
                    <p className="font-medium">{invitation.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {invitation.role} · {invitation.unit_label}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={async () => {
                        const url = new URL("/login", window.location.origin);
                        url.searchParams.set("mode", "signup");
                        url.searchParams.set("email", invitation.email);
                        try {
                          await navigator.clipboard.writeText(url.toString());
                          flash("Sign-up link copied. Share it with the resident.");
                        } catch {
                          flash(`Sign-up link: ${url.toString()}`);
                        }
                      }}
                    >
                      Copy sign-up link
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={cancelMemberInvitation.isPending}
                      onClick={() =>
                        cancelMemberInvitation
                          .mutateAsync(invitation.id)
                          .then(() => flash("Invitation cancelled."))
                          .catch((error) => toast.error((error as Error).message))
                      }
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard>
            <h2 className="font-display text-xl">Members ({members.length})</h2>
            <AdminTable>
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8">
                      Loading…
                    </td>
                  </tr>
                )}
                {members.map((m) => (
                  <tr key={m.member_id} className="border-b border-border/60">
                    <td className="px-4 py-3">
                      <div className="font-medium">{m.full_name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">{m.email}</div>
                    </td>
                    <td className="px-4 py-3 text-sm">{m.unit_label ?? "—"}</td>
                    <td className="px-4 py-3">
                      <Select
                        aria-label={`Role for ${m.full_name ?? m.email ?? "member"}`}
                        className="w-32"
                        selectClassName="py-1.5 pl-3 text-xs capitalize"
                        value={m.role}
                        onChange={(e) =>
                          updateMember.mutate({
                            memberId: m.member_id,
                            role: e.target.value as MemberRole,
                          })
                        }
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={m.status === "active" ? "success" : "danger"}>{m.status}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Button
                          variant="outline"
                          className="!px-2 !py-1 !text-xs"
                          onClick={() =>
                            updateMember.mutate({
                              memberId: m.member_id,
                              status: m.status === "active" ? "suspended" : "active",
                            })
                          }
                        >
                          {m.status === "active" ? "Suspend" : "Activate"}
                        </Button>
                        {m.user_id && (
                          <Link
                            to="/app/admin/users/$userId"
                            params={{ userId: m.user_id }}
                            className="text-xs text-gold hover:underline self-center px-2"
                          >
                            Profile
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </AdminTable>
          </AdminCard>
        </div>
      )}

      {tab === "invites" && (
        <AdminCard>
          <h2 className="font-display text-xl">Invite codes</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="Leave blank to generate"
              className="max-w-xs"
            />
            {(["resident", "guard"] as const).map((inviteRole) => (
              <Button
                key={inviteRole}
                variant={inviteRole === "resident" ? "primary" : "outline"}
                disabled={createInvite.isPending}
                onClick={() => {
                  const code =
                    inviteCode.trim() || generateInviteCode(inviteRole === "guard" ? "GRD" : "RES");
                  createInvite
                    .mutateAsync({
                      estateId,
                      code,
                      role: inviteRole,
                      maxUses: INVITE_DEFAULTS[inviteRole].maxUses,
                      expiresDays: INVITE_DEFAULTS[inviteRole].expiresDays,
                    })
                    .then(() => {
                      setInviteCode("");
                      flash(
                        `${inviteRole === "guard" ? "Guard" : "Resident"} invite ${code} saved.`,
                      );
                    })
                    .catch((e: Error) => toast.error(e.message));
                }}
              >
                {inviteRole === "guard" ? "Create guard invite" : "Create resident invite"}
              </Button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Resident codes: {INVITE_DEFAULTS.resident.maxUses} uses,{" "}
            {INVITE_DEFAULTS.resident.expiresDays} days. Guard codes:{" "}
            {INVITE_DEFAULTS.guard.maxUses} uses, {INVITE_DEFAULTS.guard.expiresDays} days. Every
            join now needs a code for the matching role.
          </p>
          <ul className="mt-6 space-y-2">
            {invites.map((inv) => (
              <li
                key={inv.id}
                className="flex items-center gap-3 rounded-xl bg-background/50 px-4 py-3 hairline"
              >
                <span className="font-mono text-gold">{inv.code}</span>
                <Badge tone="muted">{inv.role}</Badge>
                <span className="text-sm text-muted-foreground">
                  {inv.uses_count}/{inv.max_uses} uses
                </span>
                <Button
                  aria-label="Revoke invite code"
                  variant="ghost"
                  className="!ml-auto !px-2 !py-1 !text-xs"
                  onClick={() =>
                    revokeInvite
                      .mutateAsync(inv.id)
                      .then(() => flash("Revoked."))
                      .catch((e: Error) => toast.error(e.message))
                  }
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </li>
            ))}
          </ul>
        </AdminCard>
      )}

      {tab === "branding" && (
        <AdminCard className="max-w-2xl">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-gold" />
            <h2 className="font-display text-xl">Whitelabel branding</h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Theme applies to residents, guards, and managers in this estate.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {(
              [
                ["display_name", "Display name", branding.display_name],
                ["logo_url", "Logo URL", branding.logo_url],
                ["primary_color", "Primary (#hex)", branding.primary_color],
                ["accent_color", "Accent (#hex)", branding.accent_color],
                ["custom_domain", "Custom domain", branding.custom_domain],
                ["support_email", "Support email", branding.support_email],
                ["support_phone", "Support phone", branding.support_phone],
                ["welcome_tagline", "Welcome tagline", branding.welcome_tagline],
              ] as const
            ).map(([key, label, defaultVal]) => (
              <div key={key}>
                <Label>{label}</Label>
                <Input
                  defaultValue={defaultVal ?? ""}
                  onChange={(e) =>
                    setBrandForm((f) => ({ ...f, [key]: e.target.value || undefined }))
                  }
                  placeholder={key.includes("color") ? "#C9A227" : ""}
                />
              </div>
            ))}
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                defaultChecked={branding.hide_powered_by}
                onChange={(e) => setBrandForm((f) => ({ ...f, hide_powered_by: e.target.checked }))}
              />
              Hide &quot;Powered by MyVila&quot; in app footer
            </label>
          </div>
          <Button className="mt-6" onClick={saveBranding}>
            Save branding
          </Button>
        </AdminCard>
      )}

      {tab === "modules" && (
        <AdminCard className="max-w-xl">
          <h2 className="font-display text-xl">Feature modules</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Turn features on or off for this estate. When disabled, residents and managers no longer
            see those sections; access is blocked server-side.
          </p>
          <div className="mt-6 space-y-4">
            <ModuleToggle
              icon={ShoppingBag}
              title="Marketplace (Shop)"
              description="In-estate grocery, essentials, and orders."
              enabled={modules.marketplace}
              loading={updateModules.isPending}
              onToggle={(v) => void toggleModule("marketplace", v, "Shop")}
            />
            <ModuleToggle
              icon={Wrench}
              title="Artisans"
              description="Book plumbers, electricians, and other verified artisans."
              enabled={modules.artisans}
              loading={updateModules.isPending}
              onToggle={(v) => void toggleModule("artisans", v, "Artisans")}
            />
            <ModuleToggle
              icon={MessageCircle}
              title="Discussions"
              description="Estate chat — #announcements (managers) and #general (everyone). Supplementary to WhatsApp."
              enabled={modules.discussions}
              loading={updateModules.isPending}
              onToggle={(v) => void toggleModule("discussions", v, "Discussions")}
            />
          </div>

          <div className="mt-8 border-t border-border pt-6">
            <div className="flex items-center gap-2">
              <Car className="h-5 w-5 text-gold" />
              <h3 className="font-display text-lg">Vehicle stickers</h3>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Allow the estate manager to generate printable vehicle stickers (QR + plate) for
              residents. Set how many residents can receive stickers.
            </p>
            <ModuleToggle
              icon={Car}
              title="Manager can issue stickers"
              description="Managers access Vehicle stickers to print resident vehicle passes."
              enabled={stickerEnabled}
              loading={setStickerPolicy.isPending}
              onToggle={(v) =>
                setStickerPolicy
                  .mutateAsync({
                    estateId,
                    enabled: v,
                    residentQuota: Number(stickerQuotaInput) || stickerQuota,
                  })
                  .then(() => flash(v ? "Vehicle stickers enabled." : "Vehicle stickers disabled."))
                  .catch((e) => toast.error((e as Error).message))
              }
            />
            <div className="mt-4 max-w-xs">
              <Label hint="estate-wide">Residents who can hold a sticker</Label>
              <div className="mt-1 flex gap-2">
                <Input
                  type="number"
                  min={0}
                  value={stickerQuotaInput}
                  onChange={(e) => setStickerQuotaInput(e.target.value)}
                />
                <Button
                  variant="outline"
                  disabled={setStickerPolicy.isPending}
                  onClick={() =>
                    setStickerPolicy
                      .mutateAsync({
                        estateId,
                        enabled: stickerEnabled,
                        residentQuota: Number(stickerQuotaInput) || 0,
                      })
                      .then(() => flash("Sticker quota updated."))
                      .catch((e) => toast.error((e as Error).message))
                  }
                >
                  Save quota
                </Button>
              </div>
            </div>
          </div>
        </AdminCard>
      )}

      {tab === "lifecycle" && (
        <AdminCard className="max-w-lg">
          <h2 className="font-display text-xl">Estate lifecycle</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Active estates run normally. Suspended or archived estates are locked: members see an
            &ldquo;estate paused&rdquo; screen and nobody new can join until you set it active
            again.
          </p>
          <div className="mt-4 grid gap-4">
            <div>
              <Label>Name</Label>
              <Input
                defaultValue={estate?.name}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== estate?.name)
                    updateEstate.mutateAsync({ estateId, name: v }).then(() => flash("Updated."));
                }}
              />
            </div>
            <div>
              <Label>City</Label>
              <Input
                defaultValue={estate?.city ?? ""}
                onBlur={(e) =>
                  updateEstate
                    .mutateAsync({ estateId, city: e.target.value })
                    .then(() => flash("Updated."))
                }
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                variant={estate?.status === "pending" ? "primary" : "outline"}
                onClick={() => setStatus("active")}
              >
                {estate?.status === "pending" ? "Approve estate" : "Set active"}
              </Button>
              <Button variant="outline" onClick={() => setStatus("suspended")}>
                Suspend
              </Button>
              <Button
                variant="danger"
                onClick={async () => {
                  const ok = await confirm({
                    title: "Archive this estate?",
                    description:
                      "Members are locked out and nobody can join until you set it active again.",
                    confirmLabel: "Archive estate",
                    destructive: true,
                  });
                  if (ok) await setStatus("archived");
                }}
              >
                Archive
              </Button>
            </div>
          </div>
        </AdminCard>
      )}

      {tab === "finance" && (
        <AdminCard>
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-gold" />
            <h2 className="font-display text-xl">Levies & compliance</h2>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Input
              value={levyName}
              onChange={(e) => setLevyName(e.target.value)}
              placeholder="Levy name"
              className="max-w-xs"
            />
            <Input
              value={levyAmount}
              onChange={(e) => setLevyAmount(e.target.value)}
              placeholder="Amount (NGN)"
              type="number"
              className="max-w-[140px]"
            />
            <Button
              onClick={() => {
                const amount = Number(levyAmount);
                if (!levyName || !amount) return flash("Name and amount required.");
                upsertLevy.mutateAsync({ name: levyName, amount }).then(() => {
                  setLevyName("");
                  setLevyAmount("");
                  flash("Levy created.");
                });
              }}
            >
              Add levy
            </Button>
          </div>
          <AdminTable>
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Collected</th>
                <th className="px-4 py-3">Payments</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {levies.map((l) => (
                <tr key={l.id} className="border-b border-border/60">
                  <td className="px-4 py-3">{l.name}</td>
                  <td className="px-4 py-3">{formatNaira(l.amount)}</td>
                  <td className="px-4 py-3">{formatNaira(l.collected)}</td>
                  <td className="px-4 py-3">{l.payment_count}</td>
                  <td className="px-4 py-3">
                    <Button
                      aria-label="Delete levy"
                      variant="ghost"
                      className="!px-2"
                      onClick={() => deleteLevy.mutateAsync(l.id).then(() => flash("Deleted."))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </AdminCard>
      )}
    </AdminShell>
  );
}
