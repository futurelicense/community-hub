import { Link } from "@tanstack/react-router";
import myvilaLogo from "@/assets/myvila-logo.png";

type Props = {
  /** Logo image height */
  logoClassName?: string;
  /** Show wordmark beside logo */
  showWordmark?: boolean;
  /** Link logo to home */
  linkHome?: boolean;
  className?: string;
};

export function MyVilaLogo({ className = "h-9 w-auto object-contain" }: { className?: string }) {
  return <img src={myvilaLogo} alt="MyVila App" className={className} />;
}

export function MyVilaWordmark({
  className = "text-lg font-semibold tracking-tight",
}: {
  className?: string;
}) {
  return (
    <span className={className}>
      <span className="text-foreground">My</span>
      <span className="text-[var(--brand-green,#2fb65a)]">Vila</span>{" "}
      <span className="text-gold">App</span>
    </span>
  );
}

export default function MyVilaBrand({
  logoClassName = "h-9 w-auto object-contain",
  showWordmark = true,
  linkHome = false,
  className = "flex items-center gap-2.5",
}: Props) {
  const inner = (
    <>
      <MyVilaLogo className={logoClassName} />
      {showWordmark && <MyVilaWordmark />}
    </>
  );

  if (linkHome) {
    return (
      <Link to="/" className={className}>
        {inner}
      </Link>
    );
  }

  return <div className={className}>{inner}</div>;
}
