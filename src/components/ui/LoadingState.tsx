import { useSlowLoading, type LoadingStage } from "../../hooks/useSlowLoading";
import { Spinner } from "./Spinner";

type LoadingStateProps = {
  label?: string;
  minHeightClass?: string;
  showRetryHint?: boolean;
};

export function SlowLoadingNotice({
  stage,
  className = "",
}: {
  stage: LoadingStage;
  className?: string;
}) {
  if (stage === "normal") {
    return null;
  }

  return (
    <p
      role="status"
      aria-live="polite"
      className={`animate-fade-in text-xs leading-5 text-[var(--text-muted)] ${className}`.trim()}
    >
      {stage === "very-slow"
        ? "Still waiting for the server to respond. You can keep this page open or try refreshing shortly."
        : "Taking a bit longer than usual — the server may be waking up. Thanks for waiting."}
    </p>
  );
}

export function LoadingState({
  label = "Loading...",
  minHeightClass = "min-h-[60vh]",
}: LoadingStateProps) {
  const stage = useSlowLoading(true);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex ${minHeightClass} flex-col items-center justify-center px-6 py-12 text-center`}
    >
      <Spinner size="lg" className="text-[var(--accent)]" />

      <p className="mt-4 text-sm font-medium text-[var(--text-secondary)]">
        {label}
      </p>

      <SlowLoadingNotice stage={stage} className="mt-2 max-w-sm" />
    </div>
  );
}
