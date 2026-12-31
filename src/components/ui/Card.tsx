import type { HTMLAttributes } from "react";

export function Card({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={[
        "rounded-[var(--radius-lg)]",
        "border border-[var(--border)]",
        "bg-[var(--surface-elevated)]",
        "shadow-[var(--shadow-xs)]",
        className,
      ].join(" ")}
      {...props}
    />
  );
}
