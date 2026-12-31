import type { HTMLAttributes } from "react";

type BadgeVariant = "default" | "accent" | "success" | "warning" | "danger" | "mono";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
};

const variantClasses: Record<BadgeVariant, string> = {
  default:
    "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]",
  accent:
    "border-[var(--accent)]/25 bg-[var(--accent-soft)] text-[var(--accent)]",
  success:
    "border-[var(--success)]/25 bg-[var(--success-soft)] text-[var(--success)]",
  warning:
    "border-[var(--warning)]/25 bg-[var(--warning-soft)] text-[var(--warning)]",
  danger:
    "border-[var(--danger)]/25 bg-[var(--danger-soft)] text-[var(--danger)]",
  mono:
    "border-[var(--border)] bg-[var(--surface)] font-mono text-[11px] text-[var(--text-secondary)]",
};

export function Badge({
  variant = "default",
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5",
        "rounded-full border px-2.5 py-0.5",
        "text-xs font-medium whitespace-nowrap",
        variantClasses[variant],
        className,
      ].join(" ")}
      {...props}
    />
  );
}
