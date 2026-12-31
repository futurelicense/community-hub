import { Bike } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Rider } from "@/hooks/useRiders";

/** Rider photo, or a bike icon when there is none. Guards compare this face with the rider. */
export function RiderPhoto({
  rider,
  url,
  size = "md",
  className,
}: {
  rider: Pick<Rider, "full_name" | "photo_path">;
  url?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dims = { sm: "h-10 w-10", md: "h-14 w-14", lg: "h-28 w-28" }[size];
  if (url) {
    return (
      <img
        src={url}
        alt={`Photo of ${rider.full_name}`}
        className={cn(dims, "shrink-0 rounded-2xl object-cover hairline", className)}
      />
    );
  }
  return (
    <div
      className={cn(
        dims,
        "grid shrink-0 place-items-center rounded-2xl bg-primary/10 text-gold hairline",
        className,
      )}
      aria-label={rider.photo_path ? "Photo loading" : "No photo on file"}
    >
      <Bike className={size === "lg" ? "h-10 w-10" : "h-5 w-5"} />
    </div>
  );
}

export function RiderTag({ tag }: { tag: string }) {
  return (
    <span className="whitespace-nowrap rounded-md bg-amber-400/15 px-2 py-0.5 font-mono text-sm font-bold text-amber-300">
      {tag}
    </span>
  );
}
