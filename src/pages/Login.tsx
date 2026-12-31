import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { SlowLoadingNotice } from "../components/ui/LoadingState";
import { useToast } from "../components/ui/Toast";
import { useSlowLoading } from "../hooks/useSlowLoading";
import { getApiErrorMessage } from "../services/errors";
import { updatePageMeta } from "../utils/seo";

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const loadingStage = useSlowLoading(loading);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  useEffect(() => {
    updatePageMeta({
      title: "Sign in — DevShow",
      description: "Sign in to manage your DevShow developer profile and projects.",
      canonicalPath: "/login",
      noindex: true,
    });
  }, []);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const nextFieldErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      nextFieldErrors.email = "Enter your email address.";
    }

    if (!password) {
      nextFieldErrors.password = "Enter your password.";
    }

    setFieldErrors(nextFieldErrors);

    if (Object.keys(nextFieldErrors).length > 0) {
      return;
    }

    try {
      setLoading(true);
      await login({
        email: email.trim(),
        password,
      });
      showToast({
        variant: "success",
        title: "Signed in",
        message: "Welcome back to DevShow.",
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to sign in. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] items-start justify-center px-4 pb-10 pt-8 sm:items-center sm:px-6 sm:py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 sm:mb-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
            Sign in
          </p>

          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[1.75rem]">
            Welcome back to DevShow
          </h1>

          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
            Sign in to manage your developer profile and projects.
          </p>
        </div>

        <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-sm)] sm:p-7">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              error={fieldErrors.email}
              placeholder="you@example.com"
            />

            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              error={fieldErrors.password}
              placeholder="Enter your password"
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
                {loading ? "Signing in..." : "Sign in"}
                {!loading && <ArrowRight size={16} />}
              </Button>

              <SlowLoadingNotice
                stage={loadingStage}
                className="mt-3 text-center"
              />
            </div>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          New to DevShow?{" "}
          <Link
            to="/register"
            className="font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)] hover:underline hover:underline-offset-4"
          >
            Create your workspace
          </Link>
        </p>
      </div>
    </main>
  );
}
