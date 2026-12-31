import { Spinner } from "./Spinner";
import type { ComponentPropsWithRef } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "dangerGhost";

type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[var(--shadow-xs)] hover:bg-[var(--accent-hover)]",
  secondary:
    "border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-xs)] hover:border-[var(--border-strong)] hover:bg-[var(--surface)]",
  ghost:
    "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]",
  danger:
    "bg-[var(--danger)] text-white shadow-[var(--shadow-xs)] hover:opacity-90",
  dangerGhost:
    "border border-[var(--danger)]/20 bg-[var(--danger-soft)] text-[var(--danger)] hover:bg-[var(--danger)]/15",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-[13px] sm:h-8",
  md: "h-10 px-4 text-sm sm:h-9",
  lg: "h-12 px-5 text-[15px] sm:h-11",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  children,
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={[
        "inline-flex items-center justify-center gap-2",
        "rounded-[var(--radius-md)]",
        "font-medium tracking-[-0.005em]",
        "whitespace-nowrap",
        "select-none",
        "touch-manipulation",

        "transition-[background-color,border-color,color,box-shadow,transform,opacity]",
        "duration-150",
        "ease-out",

        "focus-visible:outline-none",
        "focus-visible:ring-2",
        "focus-visible:ring-[var(--accent)]/40",
        "focus-visible:ring-offset-2",
        "focus-visible:ring-offset-[var(--background)]",

        "active:scale-[0.99]",

        "disabled:pointer-events-none",
        "disabled:opacity-50",

        variantClasses[variant],
        sizeClasses[size],
        className,
      ].join(" ")}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
}
