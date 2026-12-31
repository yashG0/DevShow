import { useEffect, useState } from "react";

export type LoadingStage = "normal" | "slow" | "very-slow";

/**
 * Tracks how long an async loading state has been active so the UI can
 * calmly reassure users when the backend is slow or waking up.
 */
export function useSlowLoading(
  active: boolean,
  slowAfterMs = 3500,
  verySlowAfterMs = 12000,
): LoadingStage {
  const [stage, setStage] = useState<LoadingStage>("normal");

  useEffect(() => {
    if (!active) {
      return;
    }

    const slowTimer = window.setTimeout(() => {
      setStage("slow");
    }, slowAfterMs);

    const verySlowTimer = window.setTimeout(() => {
      setStage("very-slow");
    }, verySlowAfterMs);

    return () => {
      window.clearTimeout(slowTimer);
      window.clearTimeout(verySlowTimer);
      setStage("normal");
    };
  }, [active, slowAfterMs, verySlowAfterMs]);

  return active ? stage : "normal";
}
