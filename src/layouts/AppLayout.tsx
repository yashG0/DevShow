import { Code2 } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { useAuth } from "../auth/AuthProvider";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  const isAuthPage = pathname === "/login" || pathname === "/register";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text)]">
      <Navbar />

      <div className="flex-1">{children}</div>

      {!isAuthPage && (
        <footer className="border-t border-[var(--border)] bg-[var(--background)]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-7 sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                <Code2 size={13} strokeWidth={2.2} />
              </span>
              <span className="font-medium text-[var(--text-primary)]">
                DevShow
              </span>
              <span className="hidden text-[var(--text-muted)] sm:inline">
                ·
              </span>
              <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
                Portfolio & project showcase for developers
              </span>
            </div>

            <nav
              aria-label="Footer"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]"
            >
              <Link
                to="/"
                className="transition-colors hover:text-[var(--text-primary)]"
              >
                Home
              </Link>
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    className="transition-colors hover:text-[var(--text-primary)]"
                  >
                    Workspace
                  </Link>
                  <Link
                    to={`/dev/${user.username}`}
                    className="transition-colors hover:text-[var(--text-primary)]"
                  >
                    Public profile
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="transition-colors hover:text-[var(--text-primary)]"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="transition-colors hover:text-[var(--text-primary)]"
                  >
                    Create workspace
                  </Link>
                </>
              )}
            </nav>
          </div>
        </footer>
      )}
    </div>
  );
}
