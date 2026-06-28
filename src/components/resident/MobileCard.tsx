import type { ReactNode } from "react";

export function MobileCard({
  children,
  className = "",
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={
        "w-full rounded-2xl hairline bg-card p-5 text-left shadow-card transition active:scale-[0.99] " +
        (onClick ? "cursor-pointer hover:bg-card/90" : "") +
        " " +
        className
      }
    >
      {children}
    </Tag>
  );
}

export function SectionTitle({
  children,
  action,
  className = "",
}: {
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={"mb-3.5 flex items-center justify-between gap-3 px-0.5 " + className}>
      <h2 className="text-base font-bold tracking-tight text-foreground">{children}</h2>
      {action}
    </div>
  );
}
