import { ArrowLeft, Check, Copy, ExternalLink, Save } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { Avatar } from "../components/ui/Avatar";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Textarea } from "../components/ui/Textarea";
import { useToast } from "../components/ui/Toast";
import { api } from "../services/api";
import { getApiErrorMessage } from "../services/errors";
import {
  copyTextToClipboard,
  getProfileDisplayPath,
  getProfileUrl,
  isValidOptionalUrl,
} from "../utils/format";
import { updatePageMeta } from "../utils/seo";

export function Profile() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(user?.display_name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [githubUrl, setGithubUrl] = useState(user?.github_url ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedin_url ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(user?.website_url ?? "");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [initialForm, setInitialForm] = useState({
    displayName: user?.display_name ?? "",
    bio: user?.bio ?? "",
    githubUrl: user?.github_url ?? "",
    linkedinUrl: user?.linkedin_url ?? "",
    websiteUrl: user?.website_url ?? "",
  });

  useEffect(() => {
    updatePageMeta({
      title: "Profile settings — DevShow",
      canonicalPath: "/profile",
      noindex: true,
    });
  }, []);

  const isDirty =
    displayName !== initialForm.displayName ||
    bio !== initialForm.bio ||
    githubUrl !== initialForm.githubUrl ||
    linkedinUrl !== initialForm.linkedinUrl ||
    websiteUrl !== initialForm.websiteUrl;

  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  async function handleCopyUrl() {
    if (!user?.username) return;
    const url = getProfileUrl(user.username);
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopied(true);
      showToast({
        variant: "success",
        title: "Profile link copied",
        message: url,
      });
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!displayName.trim()) {
      setError("Display name is required.");
      return;
    }

    if (!isValidOptionalUrl(githubUrl)) {
      setError("GitHub URL must start with http:// or https://.");
      return;
    }

    if (!isValidOptionalUrl(linkedinUrl)) {
      setError("LinkedIn URL must start with http:// or https://.");
      return;
    }

    if (!isValidOptionalUrl(websiteUrl)) {
      setError("Website URL must start with http:// or https://.");
      return;
    }

    try {
      setLoading(true);

      await api.patch("/api/me", {
        display_name: displayName.trim(),
        bio: bio.trim() || null,
        github_url: githubUrl.trim() || null,
        linkedin_url: linkedinUrl.trim() || null,
        website_url: websiteUrl.trim() || null,
      });

      const updatedProfile = {
        displayName: displayName.trim(),
        bio: bio.trim(),
        githubUrl: githubUrl.trim(),
        linkedinUrl: linkedinUrl.trim(),
        websiteUrl: websiteUrl.trim(),
      };

      await refreshUser();
      setInitialForm(updatedProfile);
      showToast({
        variant: "success",
        title: "Profile saved",
        message: "Your public developer profile is updated.",
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to save your profile."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-10 lg:px-8">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={15} />
        Back to workspace
      </button>

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
            Profile settings
          </p>
          {isDirty && <Badge variant="warning">Unsaved changes</Badge>}
        </div>

        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
          Your developer identity
        </h1>

        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          This information appears on your public DevShow portfolio.
        </p>
      </header>

      {/* Live identity preview */}
      <section className="mt-7 overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)]">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6">
          <Avatar
            name={displayName || user?.username || "Developer"}
            src={user?.avatar_path}
            size="lg"
            rounded="xl"
          />

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              {displayName || "Your name"}
            </h2>

            <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
              @{user?.username}
            </p>

            <p className="mt-2.5 line-clamp-3 whitespace-pre-line text-sm leading-6 text-[var(--text-secondary)]">
              {bio || "Your developer bio will appear here."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)]/70 px-5 py-3 sm:px-6">
          <span className="min-w-0 truncate font-mono text-[11px] text-[var(--text-muted)]">
            {getProfileDisplayPath(user?.username)}
          </span>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              {copied ? (
                <Check size={12} className="text-[var(--success)]" />
              ) : (
                <Copy size={12} />
              )}
              {copied ? "Copied" : "Copy"}
            </button>

            <button
              type="button"
              onClick={() => navigate(`/dev/${user?.username}`)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
            >
              View profile
              <ExternalLink size={12} />
            </button>
          </div>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="mt-9 space-y-9">
        {/* Identity */}
        <section>
          <SectionHeading
            number="01"
            title="Identity"
            description="How your name and account appear across DevShow."
          />

          <div className="mt-5 space-y-4">
            <Input
              label="Display name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="Your name"
              maxLength={100}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-[13px] font-medium text-[var(--text-primary)]">
                  Username
                </span>
                <div className="flex h-10 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm">
                  <span className="mr-0.5 text-[var(--text-muted)]">@</span>
                  <span className="truncate font-mono text-[var(--text-secondary)]">
                    {user?.username}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Used in your public profile URL.
                </p>
              </div>

              {user?.email && (
                <div className="space-y-1.5">
                  <span className="block text-[13px] font-medium text-[var(--text-primary)]">
                    Account email
                  </span>
                  <div className="flex h-10 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm">
                    <span className="truncate text-[var(--text-secondary)]">
                      {user.email}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Not shown on your public profile.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="border-t border-[var(--border)]" />

        {/* Bio */}
        <section>
          <SectionHeading
            number="02"
            title="Bio"
            description="Introduce what you build, the stack you enjoy, and what you're focused on."
          />

          <div className="mt-5">
            <Textarea
              label="About you"
              optional
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="Full Stack Developer building web applications and developer tools..."
              rows={6}
              maxLength={1000}
            />
            <div className="mt-1.5 text-right font-mono text-[11px] text-[var(--text-muted)]">
              {bio.length} / 1000
            </div>
          </div>
        </section>

        <div className="border-t border-[var(--border)]" />

        {/* Links */}
        <section>
          <SectionHeading
            number="03"
            title="Developer links"
            description="Connect visitors to the rest of your work online."
          />

          <div className="mt-5 space-y-4">
            <Input
              label="GitHub"
              optional
              type="url"
              value={githubUrl}
              onChange={(event) => setGithubUrl(event.target.value)}
              placeholder="https://github.com/username"
            />

            <Input
              label="LinkedIn"
              optional
              type="url"
              value={linkedinUrl}
              onChange={(event) => setLinkedinUrl(event.target.value)}
              placeholder="https://linkedin.com/in/username"
            />

            <Input
              label="Website"
              optional
              type="url"
              value={websiteUrl}
              onChange={(event) => setWebsiteUrl(event.target.value)}
              placeholder="https://example.com"
            />
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 border-t border-[var(--border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--text-muted)]">
            {isDirty ? "You have unsaved changes." : "All changes saved."}
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/dashboard")}
            >
              Cancel
            </Button>

            <Button type="submit" loading={loading} disabled={!isDirty}>
              {!loading && <Save size={15} />}
              {isDirty ? "Save profile" : "Saved"}
            </Button>
          </div>
        </div>
      </form>
    </main>
  );
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-3.5">
      <span className="pt-0.5 font-mono text-xs text-[var(--text-muted)]">
        {number}
      </span>

      <div>
        <h2 className="text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
          {title}
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {description}
        </p>
      </div>
    </div>
  );
}
