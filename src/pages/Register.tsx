import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { SlowLoadingNotice } from "../components/ui/LoadingState";
import { useToast } from "../components/ui/Toast";
import { useSlowLoading } from "../hooks/useSlowLoading";
import { getApiErrorMessage } from "../services/errors";
import { getProfileDisplayPath } from "../utils/format";
import { updatePageMeta } from "../utils/seo";

type FieldErrors = {
  displayName?: string;
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

export function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const loadingStage = useSlowLoading(loading);

  useEffect(() => {
    updatePageMeta({
      title: "Create your workspace — DevShow",
      description: "Create your DevShow developer profile and start sharing your projects.",
      canonicalPath: "/register",
      noindex: true,
    });
  }, []);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  function clearFieldError(field: keyof FieldErrors) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const nextErrors: FieldErrors = {};

    if (!displayName.trim()) {
      nextErrors.displayName = "Enter your display name.";
    }

    const cleanUsername = username.trim();
    if (!cleanUsername) {
      nextErrors.username = "Choose a username for your public URL.";
    } else if (cleanUsername.length < 3) {
      nextErrors.username = "Username must be at least 3 characters.";
    } else if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      nextErrors.username =
        "Use only letters, numbers, and underscores.";
    }

    if (!email.trim()) {
      nextErrors.email = "Enter your email address.";
    }

    if (!password) {
      nextErrors.password = "Create a password.";
    } else if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    try {
      setLoading(true);
      await register({
        display_name: displayName.trim(),
        username: cleanUsername,
        email: email.trim(),
        password,
      });
      showToast({
        variant: "success",
        title: "Workspace created",
        message: `Welcome to DevShow, ${displayName.trim()}.`,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to create your profile. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] items-start justify-center px-4 pb-10 pt-6 sm:items-center sm:px-6 sm:py-10 lg:py-14">
      <div className="grid w-full max-w-4xl items-center gap-10 lg:grid-cols-[0.85fr_1fr] lg:gap-14">
        {/* Compact context column */}
        <div className="hidden lg:block">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
            Get started
          </p>

          <h1 className="mt-3 text-3xl font-semibold leading-[1.15] tracking-[-0.035em] text-[var(--text-primary)]">
            Set up your developer showcase in minutes.
          </h1>

          <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
            Claim your public link, add your best projects with screenshots and
            write-ups, and share everything from one clean page.
          </p>

          <ul className="mt-7 space-y-3 border-t border-[var(--border)] pt-6">
            {[
              "Public profile at your own /dev/username URL",
              "Markdown project descriptions with live preview",
              "Up to 5 screenshots per project with gallery viewer",
              "Draft privately and publish when ready",
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]"
              >
                <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border border-[var(--accent)]/25 bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Check size={11} strokeWidth={2.5} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Form */}
        <div className="mx-auto w-full max-w-[440px]">
          <div className="mb-6 lg:hidden">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
              Get started
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
              Create your workspace
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Set up your developer profile and start showcasing projects.
            </p>
          </div>

          <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-sm)] sm:p-7">
            <div className="mb-5 hidden lg:block">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                Create your workspace
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Enter your details to create your public profile.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Display name"
                  autoComplete="name"
                  value={displayName}
                  onChange={(event) => {
                    setDisplayName(event.target.value);
                    clearFieldError("displayName");
                  }}
                  error={fieldErrors.displayName}
                  placeholder="Alex Rivera"
                />

                <Input
                  label="Username"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value.toLowerCase());
                    clearFieldError("username");
                  }}
                  error={fieldErrors.username}
                  hint={getProfileDisplayPath(username)}
                  placeholder="alexrivera"
                  className="font-mono text-[13px]"
                />
              </div>

              <Input
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  clearFieldError("email");
                }}
                error={fieldErrors.email}
                placeholder="you@example.com"
              />

              <Input
                label="Password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearFieldError("password");
                }}
                error={fieldErrors.password}
                hint="At least 8 characters."
                placeholder="Create a password"
              />

              <Input
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  clearFieldError("confirmPassword");
                }}
                error={fieldErrors.confirmPassword}
                placeholder="Repeat your password"
              />

              {error && (
                <div
                  role="alert"
                  className="rounded-[var(--radius-md)] border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs leading-5 text-[var(--danger)]"
                >
                  {error}
                </div>
              )}

              <div className="pt-1">
                <Button
                  type="submit"
                  size="lg"
                  loading={loading}
                  className="w-full"
                >
                  {loading ? "Creating workspace..." : "Create workspace"}
                  {!loading && <ArrowRight size={16} />}
                </Button>

                <SlowLoadingNotice
                  stage={loadingStage}
                  className="mt-3 text-center"
                />
              </div>
            </form>
          </div>

          <p className="mt-5 text-center text-sm text-[var(--text-secondary)]">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)] hover:underline hover:underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
