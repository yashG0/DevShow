import {
  ChevronDown,
  Code2,
  ExternalLink,
  FolderGit2,
  Home,
  LogOut,
  Menu,
  Plus,
  User as UserIcon,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { Avatar } from "./ui/Avatar";
import { Button } from "./ui/Button";
import { useToast } from "./ui/Toast";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { showToast } = useToast();

  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const [openAccountPath, setOpenAccountPath] = useState<string | null>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  const menuOpen = openMenuPath === pathname;
  const accountOpen = openAccountPath === pathname;

  const setMenuOpen = (open: boolean) => setOpenMenuPath(open ? pathname : null);
  const setAccountOpen = (open: boolean) =>
    setOpenAccountPath(open ? pathname : null);

  useEffect(() => {
    if (!accountOpen) {
      return;
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setOpenAccountPath(null);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenAccountPath(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenuPath(null);
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [menuOpen]);

  function handleLogout() {
    setMenuOpen(false);
    setAccountOpen(false);
    logout();
    showToast({
      variant: "info",
      title: "Signed out",
      message: "You've been logged out of your workspace.",
    });
    navigate("/", { replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="group inline-flex shrink-0 items-center gap-2 rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--accent)] shadow-[var(--shadow-xs)] transition-colors group-hover:border-[var(--border-strong)]">
            <Code2 size={15} strokeWidth={2.2} />
          </span>

          <span className="text-[15px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
            DevShow
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Main"
          className="ml-4 hidden items-center gap-1 md:flex"
        >
          <NavItem to="/" end icon={<Home size={14} />}>
            Home
          </NavItem>

          {user && (
            <>
              <NavItem to="/dashboard" icon={<FolderGit2 size={14} />}>
                Workspace
              </NavItem>
              <NavItem
                to={`/dev/${user.username}`}
                icon={<ExternalLink size={14} />}
              >
                Public profile
              </NavItem>
            </>
          )}
        </nav>

        {/* Right controls */}
        <div className="ml-auto flex items-center gap-2">
          <ThemeSwitcher />

          {user ? (
            <>
              <div className="hidden h-4 w-px bg-[var(--border)] md:block" />

              {/* Account menu (desktop) */}
              <div ref={accountRef} className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccountPath((current) =>
                      current === pathname ? null : pathname,
                    )
                  }
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                  className="inline-flex h-8 items-center gap-2 rounded-[var(--radius-md)] border border-transparent px-1.5 pr-2 text-left transition-colors hover:border-[var(--border)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                >
                  <Avatar
                    name={user.display_name}
                    src={user.avatar_path}
                    size="sm"
                    className="!h-6 !w-6 !text-[10px]"
                  />

                  <span className="max-w-28 truncate text-[13px] font-medium text-[var(--text-primary)]">
                    {user.display_name}
                  </span>

                  <ChevronDown
                    size={13}
                    className={[
                      "text-[var(--text-muted)] transition-transform duration-150",
                      accountOpen ? "rotate-180" : "",
                    ].join(" ")}
                  />
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    className="animate-toast-in absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[var(--shadow-md)]"
                  >
                    <div className="border-b border-[var(--border)] px-3.5 py-3">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {user.display_name}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                        @{user.username}
                      </p>
                    </div>

                    <div className="p-1.5">
                      <AccountMenuItem
                        icon={<FolderGit2 size={14} />}
                        onClick={() => navigate("/dashboard")}
                      >
                        Workspace
                      </AccountMenuItem>

                      <AccountMenuItem
                        icon={<Plus size={14} />}
                        onClick={() => navigate("/projects/new")}
                      >
                        New project
                      </AccountMenuItem>

                      <AccountMenuItem
                        icon={<UserIcon size={14} />}
                        onClick={() => navigate("/profile")}
                      >
                        Profile settings
                      </AccountMenuItem>

                      <AccountMenuItem
                        icon={<ExternalLink size={14} />}
                        onClick={() => navigate(`/dev/${user.username}`)}
                      >
                        Public profile
                      </AccountMenuItem>
                    </div>

                    <div className="border-t border-[var(--border)] p-1.5">
                      <AccountMenuItem
                        icon={<LogOut size={14} />}
                        destructive
                        onClick={handleLogout}
                      >
                        Log out
                      </AccountMenuItem>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <div className="h-4 w-px bg-[var(--border)]" />

              <NavLink
                to="/login"
                className="inline-flex h-8 items-center rounded-[var(--radius-md)] px-3 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              >
                Sign in
              </NavLink>

              <Button size="sm" onClick={() => navigate("/register")}>
                Create workspace
              </Button>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() =>
              setOpenMenuPath((current) =>
                current === pathname ? null : pathname,
              )
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] md:hidden"
          >
            {menuOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <div
          id="mobile-navigation"
          className="animate-fade-in max-h-[calc(100vh-3.5rem)] overflow-y-auto border-t border-[var(--border)] bg-[var(--background)] md:hidden"
        >
          <div className="mx-auto max-w-6xl space-y-1 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            {user && (
              <div className="mb-2 flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                <Avatar
                  name={user.display_name}
                  src={user.avatar_path}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {user.display_name}
                  </p>
                  <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                    @{user.username}
                  </p>
                </div>
              </div>
            )}

            <MobileNavItem to="/" end icon={<Home size={15} />}>
              Home
            </MobileNavItem>

            {user ? (
              <>
                <MobileNavItem to="/dashboard" icon={<FolderGit2 size={15} />}>
                  Workspace
                </MobileNavItem>

                <MobileNavItem to="/projects/new" icon={<Plus size={15} />}>
                  New project
                </MobileNavItem>

                <MobileNavItem to="/profile" icon={<UserIcon size={15} />}>
                  Profile settings
                </MobileNavItem>

                <MobileNavItem
                  to={`/dev/${user.username}`}
                  icon={<ExternalLink size={15} />}
                >
                  Public profile
                </MobileNavItem>

                <div className="my-2 border-t border-[var(--border)]" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 w-full touch-manipulation items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]"
                >
                  <LogOut size={15} />
                  Log out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--border)] pt-3">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => navigate("/login")}
                >
                  Sign in
                </Button>
                <Button size="md" onClick={() => navigate("/register")}>
                  Get started
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function NavItem({
  to,
  end,
  icon,
  children,
}: {
  to: string;
  end?: boolean;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          "inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] px-2.5 text-[13px] font-medium transition-colors",
          isActive
            ? "bg-[var(--surface)] text-[var(--text-primary)]"
            : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]",
        ].join(" ")
      }
    >
      {icon}
      {children}
    </NavLink>
  );
}

function MobileNavItem({
  to,
  end,
  icon,
  children,
}: {
  to: string;
  end?: boolean;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          "flex min-h-11 touch-manipulation items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-colors",
          isActive
            ? "bg-[var(--surface)] text-[var(--text-primary)]"
            : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]",
        ].join(" ")
      }
    >
      {icon}
      {children}
    </NavLink>
  );
}

function AccountMenuItem({
  icon,
  children,
  destructive = false,
  onClick,
}: {
  icon: ReactNode;
  children: ReactNode;
  destructive?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={[
        "flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-[13px] font-medium transition-colors",
        destructive
          ? "text-[var(--danger)] hover:bg-[var(--danger-soft)]"
          : "text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]",
      ].join(" ")}
    >
      {icon}
      {children}
    </button>
  );
}
