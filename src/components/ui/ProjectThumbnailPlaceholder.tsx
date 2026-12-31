type ProjectThumbnailPlaceholderProps = {
  title: string;
  tech?: string[];
  className?: string;
  compact?: boolean;
};

export function ProjectThumbnailPlaceholder({
  title,
  tech = [],
  className = "",
  compact = false,
}: ProjectThumbnailPlaceholderProps) {
  const initials = title
    .trim()
    .split(/[\s\-_]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const subtitle = tech.slice(0, 2).join(" · ");

  return (
    <div
      aria-hidden="true"
      className={[
        "relative flex h-full w-full flex-col justify-between overflow-hidden bg-[var(--surface)] select-none",
        compact ? "p-2" : "p-3.5",
        className,
      ].join(" ")}
    >
      {/* Subtle grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            "radial-gradient(var(--border-strong) 0.75px, transparent 0.75px)",
          backgroundSize: compact ? "10px 10px" : "14px 14px",
        }}
      />

      {/* Soft restrained corner tint */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 85% 15%, var(--accent-soft), transparent 62%)",
        }}
      />

      {/* Minimal window dots */}
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <span
            className={[
              "rounded-full bg-[var(--border-strong)]",
              compact ? "h-1.5 w-1.5" : "h-2 w-2",
            ].join(" ")}
          />
          <span
            className={[
              "rounded-full bg-[var(--border-strong)]",
              compact ? "h-1.5 w-1.5" : "h-2 w-2",
            ].join(" ")}
          />
          <span
            className={[
              "rounded-full bg-[var(--border-strong)]",
              compact ? "h-1.5 w-1.5" : "h-2 w-2",
            ].join(" ")}
          />
        </div>

        {subtitle && (
          <span
            className={[
              "truncate font-mono text-[var(--text-muted)]",
              compact ? "max-w-[78px] text-[8px]" : "max-w-[160px] text-[10px]",
            ].join(" ")}
          >
            {subtitle}
          </span>
        )}
      </div>

      {/* Centered monogram + subtle title bar */}
      <div className="relative flex flex-1 flex-col items-center justify-center">
        <div
          className={[
            "flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] font-mono font-semibold text-[var(--accent)] shadow-[var(--shadow-xs)]",
            compact ? "h-7 w-7 text-[11px]" : "h-11 w-11 text-sm",
          ].join(" ")}
        >
          {initials || "</>"}
        </div>

        {!compact && (
          <p className="mt-2.5 max-w-[85%] truncate text-xs font-medium text-[var(--text-secondary)]">
            {title}
          </p>
        )}
      </div>

      {/* Minimal bottom balance strip */}
      <div className="relative flex items-center gap-1.5">
        <span
          className={[
            "rounded-full bg-[var(--border-strong)]/70",
            compact ? "h-1 w-8" : "h-1.5 w-12",
          ].join(" ")}
        />
        <span
          className={[
            "rounded-full bg-[var(--border)]",
            compact ? "h-1 w-4" : "h-1.5 w-6",
          ].join(" ")}
        />
      </div>
    </div>
  );
}
