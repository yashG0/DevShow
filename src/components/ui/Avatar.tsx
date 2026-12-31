import { useState } from "react";
import { getMediaUrl } from "../../services/api";
import { getInitials } from "../../utils/format";

type AvatarSize = "sm" | "md" | "lg" | "xl";

type AvatarProps = {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  rounded?: "full" | "xl";
  className?: string;
};

const sizeClasses: Record<AvatarSize, string> = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
};

export function Avatar({
  name,
  src,
  size = "md",
  rounded = "full",
  className = "",
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const showImage = Boolean(src) && failedSrc !== src;
  const radiusClass =
    rounded === "full" ? "rounded-full" : "rounded-[var(--radius-lg)]";

  return (
    <div
      className={[
        "inline-flex shrink-0 items-center justify-center overflow-hidden font-semibold select-none",
        showImage
          ? "border border-[var(--border)] bg-[var(--surface)]"
          : "bg-[var(--accent)] text-[var(--accent-foreground)]",
        radiusClass,
        sizeClasses[size],
        className,
      ].join(" ")}
    >
      {showImage ? (
        <img
          src={getMediaUrl(src!)}
          alt={name}
          onError={() => setFailedSrc(src ?? null)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
}
