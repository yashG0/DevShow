import { useId, type TextareaHTMLAttributes } from "react";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: string;
  error?: string;
  optional?: boolean;
};

export function Textarea({
  label,
  hint,
  error,
  optional = false,
  className = "",
  id,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  const describedBy = [
    error ? errorId : null,
    hint && !error ? hintId : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor={textareaId}
            className="block text-[13px] font-medium text-[var(--text-primary)]"
          >
            {label}
          </label>
          {optional && (
            <span className="text-[11px] text-[var(--text-muted)]">
              Optional
            </span>
          )}
        </div>
      )}

      <textarea
        id={textareaId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={[
          "min-h-28 w-full resize-y rounded-[var(--radius-md)]",
          "border",
          error
            ? "border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[var(--danger)]/20"
            : "border-[var(--border)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:ring-[var(--accent)]/20",
          "bg-[var(--surface-elevated)]",
          "px-3.5 py-2.5 text-base sm:text-sm leading-6",
          "text-[var(--text-primary)]",
          "placeholder:text-[var(--text-muted)]",
          "outline-none",
          "transition-[border-color,box-shadow,background-color] duration-150",
          "focus:ring-2",
          className,
        ].join(" ")}
        {...props}
      />

      {error ? (
        <p id={errorId} className="text-xs text-[var(--danger)]">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-xs text-[var(--text-muted)]">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
