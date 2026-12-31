import type { ReactNode } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useTheme } from "../theme/ThemeProvider";
import { themes, type ThemeName } from "../theme/themes";

const lightThemes = themes.filter((theme) => theme.mode === "light");
const darkThemes = themes.filter((theme) => theme.mode === "dark");

const themeSwatches: Record<ThemeName, { bg: string; accent: string }> = {
  paper: { bg: "#fcfcfb", accent: "#4338ca" },
  arctic: { bg: "#f6f9fc", accent: "#1d4ed8" },
  lavender: { bg: "#faf9fc", accent: "#6d28d9" },
  mint: { bg: "#f6fbf8", accent: "#047857" },
  blush: { bg: "#fcf8f9", accent: "#be123c" },
  obsidian: { bg: "#0b0b0c", accent: "#7c6bf0" },
  midnight: { bg: "#060b14", accent: "#3b82f6" },
  violet: { bg: "#0f0b17", accent: "#9b6cf6" },
  emerald: { bg: "#07120e", accent: "#10b981" },
  rose: { bg: "#140a0d", accent: "#e14969" },
};

export function ThemeSwitcher() {
  const { theme, mode, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function selectTheme(name: ThemeName) {
    setTheme(name);
    setOpen(false);
  }

  const currentTheme = themes.find((item) => item.name === theme);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Change theme (current: ${currentTheme?.label ?? theme})`}
        className="inline-flex h-9 min-w-9 touch-manipulation items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 md:h-8 md:min-w-0"
      >
        {mode === "light" ? <Sun size={14} /> : <Moon size={14} />}
        <span className="hidden sm:inline">{currentTheme?.label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Appearance"
          className="animate-toast-in absolute right-0 top-full z-50 mt-2 w-[min(296px,calc(100vw-2rem))] rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 shadow-[var(--shadow-md)]"
        >
          <div className="mb-3 px-1">
            <h2 className="text-xs font-semibold text-[var(--text-primary)]">
              Theme
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Saved automatically in this browser.
            </p>
          </div>

          <ThemeGroup
            icon={<Sun size={12} />}
            label="Light"
            themes={lightThemes}
            selectedTheme={theme}
            onSelect={selectTheme}
          />

          <div className="my-3 border-t border-[var(--border)]" />

          <ThemeGroup
            icon={<Moon size={12} />}
            label="Dark"
            themes={darkThemes}
            selectedTheme={theme}
            onSelect={selectTheme}
          />
        </div>
      )}
    </div>
  );
}

type ThemeGroupProps = {
  icon: ReactNode;
  label: string;
  themes: typeof themes;
  selectedTheme: ThemeName;
  onSelect: (theme: ThemeName) => void;
};

function ThemeGroup({
  icon,
  label,
  themes: groupThemes,
  selectedTheme,
  onSelect,
}: ThemeGroupProps) {
  return (
    <section>
      <div className="mb-1.5 flex items-center gap-1.5 px-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
        {icon}
        <span>{label}</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {groupThemes.map((item) => {
          const selected = item.name === selectedTheme;
          const swatch = themeSwatches[item.name];

          return (
            <button
              key={item.name}
              type="button"
              onClick={() => onSelect(item.name)}
              aria-pressed={selected}
              className={[
                "flex items-center gap-2 rounded-[var(--radius-md)] border px-2.5 py-2 text-left transition-colors",
                selected
                  ? "border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--text-primary)]"
                  : "border-transparent text-[var(--text-secondary)] hover:border-[var(--border)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]",
              ].join(" ")}
            >
              <span
                className="relative h-4 w-4 shrink-0 overflow-hidden rounded-full border border-black/15"
                style={{ backgroundColor: swatch.bg }}
              >
                <span
                  className="absolute inset-y-0 right-0 w-1/2"
                  style={{ backgroundColor: swatch.accent }}
                />
              </span>

              <span className="min-w-0 flex-1 truncate text-xs font-medium">
                {item.label}
              </span>

              {selected && (
                <Check size={13} className="shrink-0 text-[var(--accent)]" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
