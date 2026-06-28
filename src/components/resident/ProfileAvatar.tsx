import { Camera } from "lucide-react";

export function ProfileAvatar({
  name,
  avatarUrl,
  size = "lg",
  onPick,
  uploading,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: "md" | "lg";
  onPick?: () => void;
  uploading?: boolean;
}) {
  const dim = size === "lg" ? "h-20 w-20" : "h-16 w-16";
  const initial = (name || "U").charAt(0).toUpperCase();

  const inner = avatarUrl ? (
    <img src={avatarUrl} alt="" className={"rounded-2xl object-cover " + dim} />
  ) : (
    <div
      className={
        "grid place-items-center rounded-2xl bg-gold-gradient font-semibold text-primary-foreground shadow-glow " +
        dim +
        (size === "lg" ? " text-2xl" : " text-xl")
      }
    >
      {initial}
    </div>
  );

  if (!onPick) return inner;

  return (
    <button
      type="button"
      onClick={onPick}
      disabled={uploading}
      className={"group relative shrink-0 rounded-2xl " + dim}
      aria-label="Change profile picture"
    >
      {inner}
      <span className="absolute inset-0 grid place-items-center rounded-2xl bg-black/45 opacity-0 transition group-hover:opacity-100 group-active:opacity-100">
        {uploading ? (
          <span className="text-[10px] font-medium text-white">Uploading…</span>
        ) : (
          <Camera className="h-5 w-5 text-white" />
        )}
      </span>
    </button>
  );
}
