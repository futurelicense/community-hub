import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppShell, Button, Input, Label } from "@/components/AppShell";
import { MobileCard, SectionTitle } from "@/components/resident/MobileCard";
import { ProfileAvatar } from "@/components/resident/ProfileAvatar";
import { HouseholdEditor } from "@/components/resident/HouseholdEditor";
import { requireAuth } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useUpdatePassword, useUpdateProfile, useUploadAvatar } from "@/hooks/useProfile";
import { useLocationConsent } from "@/hooks/useLocationConsent";
import { Check, Lock, Phone, User } from "lucide-react";

export const Route = createFileRoute("/app/settings")({
  beforeLoad: () => requireAuth(),
  component: ProfileSettings,
});

function ProfileSettings() {
  const { profile, user, role } = useAuth();
  const location = useLocationConsent();
  const fileRef = useRef<HTMLInputElement>(null);
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const updatePassword = useUpdatePassword();

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(profile?.full_name ?? "");
    setPhone(profile?.phone ?? "");
  }, [profile?.full_name, profile?.phone]);

  const saveProfile = async () => {
    setProfileError(null);
    setProfileMsg(null);
    try {
      await updateProfile.mutateAsync({
        full_name: fullName.trim() || null,
        phone: phone.trim() || null,
      });
      setProfileMsg("Profile updated");
      setTimeout(() => setProfileMsg(null), 3000);
    } catch (e) {
      setProfileError((e as Error).message);
    }
  };

  const onAvatarPick = async (file: File | undefined) => {
    if (!file) return;
    setProfileError(null);
    try {
      await uploadAvatar.mutateAsync(file);
      setProfileMsg("Photo updated");
      setTimeout(() => setProfileMsg(null), 3000);
    } catch (e) {
      setProfileError((e as Error).message);
    }
  };

  const savePassword = async () => {
    setPasswordError(null);
    setPasswordMsg(null);
    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }
    try {
      await updatePassword.mutateAsync(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMsg("Password updated");
      setTimeout(() => setPasswordMsg(null), 3000);
    } catch (e) {
      setPasswordError((e as Error).message);
    }
  };

  return (
    <AppShell title="Your profile" subtitle={user?.email ?? "Update your photo and details"}>
      <MobileCard className="flex items-center gap-4 !p-5">
        <ProfileAvatar
          name={profile?.full_name ?? "User"}
          avatarUrl={profile?.avatar_url}
          size="lg"
          uploading={uploadAvatar.isPending}
          onPick={() => fileRef.current?.click()}
        />
        <div className="min-w-0 flex-1">
          <div className="text-lg font-bold">{profile?.full_name ?? "Your profile"}</div>
          <div className="truncate text-base text-muted-foreground">{user?.email}</div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mt-2 text-sm font-semibold text-gold"
          >
            Tap to change photo
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => void onAvatarPick(e.target.files?.[0])}
        />
      </MobileCard>

      <SectionTitle className="mt-6">Personal details</SectionTitle>
      <MobileCard className="space-y-4 !p-4">
        <div>
          <Label>Full name</Label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
            />
          </div>
        </div>
        <div>
          <Label>Phone</Label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234..."
              inputMode="tel"
            />
          </div>
        </div>
        {profileError && <p className="text-sm text-destructive">{profileError}</p>}
        {profileMsg && (
          <p className="flex items-center gap-1.5 text-sm text-success">
            <Check className="h-4 w-4" /> {profileMsg}
          </p>
        )}
        <Button
          className="w-full !rounded-2xl !py-3.5 !text-base !font-semibold"
          onClick={saveProfile}
          disabled={updateProfile.isPending}
        >
          Save my details
        </Button>
      </MobileCard>

      {role === "resident" && (
        <>
          <SectionTitle className="mt-8">Household & vehicles</SectionTitle>
          <HouseholdEditor />
          <SectionTitle className="mt-8">Location sharing</SectionTitle>
          <MobileCard className="space-y-3 !p-4">
            <p className="text-sm text-muted-foreground">
              Share your position with estate management while you use the app. This choice applies
              to your account on this browser.
            </p>
            <p className="text-sm">
              Location sharing is {location.consent === "granted" ? "on" : "off"}.
            </p>
            <Button
              variant="outline"
              onClick={location.consent === "granted" ? location.deny : location.grant}
            >
              {location.consent === "granted" ? "Stop sharing location" : "Allow location sharing"}
            </Button>
          </MobileCard>
        </>
      )}
      <SectionTitle className="mt-8">Password</SectionTitle>
      <MobileCard className="space-y-4 !p-4">
        <div>
          <Label>New password</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
        </div>
        <div>
          <Label>Confirm password</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
            />
          </div>
        </div>
        {passwordError && <p className="text-sm text-destructive">{passwordError}</p>}
        {passwordMsg && (
          <p className="flex items-center gap-1.5 text-sm text-success">
            <Check className="h-4 w-4" /> {passwordMsg}
          </p>
        )}
        <Button
          variant="outline"
          className="w-full !rounded-2xl !py-3.5 !text-base !font-semibold"
          onClick={savePassword}
          disabled={updatePassword.isPending || !newPassword}
        >
          Change my password
        </Button>
      </MobileCard>
    </AppShell>
  );
}
