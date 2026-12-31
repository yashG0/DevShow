import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  LayoutGrid,
  Link2,
  List,
  Pencil,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { Avatar } from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { SlowLoadingNotice } from "../components/ui/LoadingState";
import { MarkdownContent } from "../components/ui/MarkdownContent";
import { ProjectThumbnailPlaceholder } from "../components/ui/ProjectThumbnailPlaceholder";
import { Skeleton } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/Toast";
import { useSlowLoading } from "../hooks/useSlowLoading";
import { api, getMediaUrl } from "../services/api";
import { getApiErrorMessage } from "../services/errors";
import {
  copyTextToClipboard,
  getDisplayHostname,
  getProfileUrl,
} from "../utils/format";
import { SITE_URL, updatePageMeta } from "../utils/seo";

type PublicMedia = {
  id: number;
  path: string;
  alt: string | null;
  position: number;
};

type PublicProject = {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  description_md: string;
  tech: string[];
  github_url: string | null;
  demo_url: string | null;
  view_count: number;
  media?: PublicMedia[];
};

type PublicDeveloper = {
  username: string;
  display_name: string;
  bio: string | null;
  avatar_path: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  projects: PublicProject[];
};

type ViewMode = "grid" | "list";
type SortMode = "default" | "views";

function getSortedCover(project: PublicProject): PublicMedia | null {
  if (!project.media || project.media.length === 0) {
    return null;
  }
  return [...project.media].sort((a, b) => a.position - b.position)[0] ?? null;
}

export function PublicProfile() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<PublicDeveloper | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [handleCopied, setHandleCopied] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);

  const [selectedTech, setSelectedTech] = useState<string>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const [previewProject, setPreviewProject] = useState<PublicProject | null>(
    null,
  );

  const loadingStage = useSlowLoading(loading);

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        setError("");
        setSelectedTech("all");
        setPreviewProject(null);
        setBioExpanded(false);

        const response = await api.get<PublicDeveloper>(
          `/api/public/dev/${username}`,
        );

        setProfile(response.data);
      } catch (err) {
        setProfile(null);
        setError(
          getApiErrorMessage(err, "Unable to load this developer profile."),
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [username]);

  useEffect(() => {
    if (!profile) {
      if (!loading) {
        updatePageMeta({
          title: "Profile not found — DevShow",
          description: "This developer profile could not be found on DevShow.",
          canonicalPath: username ? `/dev/${username}` : "/dev",
          noindex: true,
        });
      }
      return;
    }

    const description =
      profile.bio?.replace(/\s+/g, " ").trim().slice(0, 155) ||
      `Explore projects, write-ups, and links from ${profile.display_name} (@${profile.username}) on DevShow.`;

    const sameAs = [
      profile.github_url,
      profile.linkedin_url,
      profile.website_url,
    ].filter((link): link is string => Boolean(link));

    updatePageMeta({
      title: `${profile.display_name} (@${profile.username}) — DevShow`,
      description,
      canonicalPath: `/dev/${profile.username}`,
      ogType: "profile",
      ogImage: profile.avatar_path
        ? getMediaUrl(profile.avatar_path)
        : undefined,
      ogImageAlt: `${profile.display_name} on DevShow`,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "Person",
        name: profile.display_name,
        alternateName: `@${profile.username}`,
        url: `${SITE_URL}/dev/${profile.username}`,
        description,
        ...(profile.avatar_path
          ? { image: getMediaUrl(profile.avatar_path) }
          : {}),
        ...(sameAs.length > 0 ? { sameAs } : {}),
      },
    });
  }, [profile, loading, username]);

  // Close quick-preview modal on Escape and lock body scroll while open.
  useEffect(() => {
    if (!previewProject) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPreviewProject(null);
      }
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewProject]);

  // Aggregate unique tech tags case-insensitively across real projects.
  const techStats = useMemo(() => {
    if (!profile) return [];
    const counts = new Map<string, { label: string; count: number }>();

    for (const project of profile.projects) {
      const seenInProject = new Set<string>();
      for (const rawTag of project.tech) {
        const label = rawTag.trim();
        if (!label) continue;
        const key = label.toLowerCase();
        if (seenInProject.has(key)) continue;
        seenInProject.add(key);

        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { label, count: 1 });
        }
      }
    }

    return [...counts.entries()]
      .map(([key, value]) => ({ key, ...value }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [profile]);

  const totalViews = useMemo(
    () =>
      profile
        ? profile.projects.reduce((sum, p) => sum + (p.view_count || 0), 0)
        : 0,
    [profile],
  );

  const filteredProjects = useMemo(() => {
    if (!profile) return [];
    let list = profile.projects;

    if (selectedTech !== "all") {
      list = list.filter((project) =>
        project.tech.some((t) => t.trim().toLowerCase() === selectedTech),
      );
    }

    if (sortMode === "views") {
      return [...list].sort((a, b) => b.view_count - a.view_count);
    }

    return list;
  }, [profile, selectedTech, sortMode]);

  async function handleCopyLink() {
    if (!profile) return;
    const url = getProfileUrl(profile.username);
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopied(true);
      showToast({
        variant: "success",
        title: "Profile link copied",
        message: url,
      });
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      showToast({
        variant: "error",
        title: "Couldn't copy link",
        message: "Copy the URL from your browser address bar.",
      });
    }
  }

  async function handleShareProfile() {
    if (!profile) return;
    const url = getProfileUrl(profile.username);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${profile.display_name} (@${profile.username}) — DevShow`,
          text:
            profile.bio?.split("\n")[0] ||
            `Check out ${profile.display_name}'s projects on DevShow.`,
          url,
        });
        return;
      } catch {
        // User cancelled share or share failed — fall through silently.
        return;
      }
    }
    handleCopyLink();
  }

  async function handleCopyHandle() {
    if (!profile) return;
    const ok = await copyTextToClipboard(`@${profile.username}`);
    if (ok) {
      setHandleCopied(true);
      showToast({
        variant: "success",
        title: "Handle copied",
        message: `@${profile.username}`,
      });
      window.setTimeout(() => setHandleCopied(false), 1800);
    }
  }

  function handleSelectTechFromHero(techKey: string) {
    setSelectedTech((current) => (current === techKey ? "all" : techKey));
    document
      .getElementById("profile-projects")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (loading) {
    return (
      <main
        role="status"
        aria-live="polite"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
      >
        <span className="sr-only">Loading developer profile...</span>

        {loadingStage !== "normal" && (
          <div className="mb-8 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
            <SlowLoadingNotice stage={loadingStage} />
          </div>
        )}

        <div className="grid gap-6 border-b border-[var(--border)] pb-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="flex items-start gap-4">
            <Skeleton className="h-16 w-16 shrink-0 rounded-2xl sm:h-20 sm:w-20" />
            <div className="min-w-0 flex-1 space-y-3">
              <Skeleton className="h-9 w-56 max-w-full" />
              <Skeleton className="h-4 w-28" />
              <div className="flex gap-2 pt-2">
                <Skeleton className="h-9 w-24" />
                <Skeleton className="h-9 w-24" />
              </div>
            </div>
          </div>
          <Skeleton className="h-40 w-full rounded-[var(--radius-xl)]" />
        </div>

        <div className="pt-10">
          <Skeleton className="h-7 w-40" />
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Skeleton className="aspect-[16/9] w-full rounded-[var(--radius-xl)] sm:col-span-2 sm:aspect-[21/9]" />
            <Skeleton className="h-72 w-full rounded-[var(--radius-xl)]" />
            <Skeleton className="h-72 w-full rounded-[var(--radius-xl)]" />
          </div>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto max-w-4xl px-5 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
            404
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            Developer profile not found
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            {error || `We couldn't find a profile for @${username}.`}
          </p>
          <div className="mt-6">
            <Button variant="secondary" onClick={() => navigate("/")}>
              Back to home
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const isOwner = user?.username === profile.username;
  const hasBioOverflow = (profile.bio?.length ?? 0) > 210;
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const topTech = techStats.slice(0, 6);
  const filterChips = techStats.slice(0, 8);

  // Use a dramatic full-width spotlight card for the first project when there is
  // an odd count (1, 3, 5…) in default grid view so there is never an orphan hole.
  const useSpotlight =
    viewMode === "grid" &&
    filteredProjects.length > 0 &&
    filteredProjects.length % 2 === 1;

  const spotlightProject = useSpotlight ? filteredProjects[0] : null;
  const gridProjects = useSpotlight
    ? filteredProjects.slice(1)
    : filteredProjects;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      {/* Modern editorial profile hero */}
      <header className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)]/65 p-5 sm:p-8 lg:p-10">
        {/* Subtle restrained top glow anchored to the active theme accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-80"
          style={{
            background:
              "linear-gradient(90deg, transparent, var(--accent), transparent)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full opacity-[0.07] blur-3xl"
          style={{ backgroundColor: "var(--accent)" }}
        />

        <div className="relative grid gap-7 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-10">
          {/* Left: Identity + primary actions */}
          <div className="min-w-0">
            <div className="flex items-center gap-4 sm:items-start sm:gap-5">
              <div className="relative shrink-0">
                <Avatar
                  name={profile.display_name}
                  src={profile.avatar_path}
                  size="xl"
                  rounded="xl"
                  className="!h-16 !w-16 !text-lg ring-1 ring-[var(--border-strong)] sm:!h-20 sm:!w-20 sm:!text-xl"
                />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-[1.95rem] font-semibold leading-[1.1] tracking-[-0.035em] text-[var(--text-primary)] sm:text-[2.6rem]">
                  {profile.display_name}
                </h1>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyHandle}
                    title="Copy handle"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--background)] px-2.5 py-0.5 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    @{profile.username}
                    {handleCopied ? (
                      <Check size={11} className="text-[var(--success)]" />
                    ) : (
                      <Copy size={11} className="text-[var(--text-muted)]" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Social links */}
            {(profile.github_url ||
              profile.linkedin_url ||
              profile.website_url) && (
              <div className="mt-5 flex flex-wrap gap-2">
                {profile.github_url && (
                  <SocialPill
                    href={profile.github_url}
                    label="GitHub"
                    icon={<Code2 size={14} />}
                  />
                )}
                {profile.linkedin_url && (
                  <SocialPill
                    href={profile.linkedin_url}
                    label="LinkedIn"
                    icon={<Link2 size={14} />}
                  />
                )}
                {profile.website_url && (
                  <SocialPill
                    href={profile.website_url}
                    label={getDisplayHostname(profile.website_url)}
                    icon={<Globe size={14} />}
                  />
                )}
              </div>
            )}

            {/* Action buttons */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={canNativeShare ? handleShareProfile : handleCopyLink}
                className="flex-1 sm:flex-initial"
              >
                {canNativeShare ? (
                  <Share2 size={14} />
                ) : copied ? (
                  <Check size={14} />
                ) : (
                  <Copy size={14} />
                )}
                {canNativeShare
                  ? "Share profile"
                  : copied
                    ? "Link copied"
                    : "Copy profile link"}
              </Button>

              {canNativeShare && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyLink}
                  aria-label="Copy profile link"
                >
                  {copied ? (
                    <Check size={14} className="text-[var(--success)]" />
                  ) : (
                    <Copy size={14} />
                  )}
                </Button>
              )}

              {isOwner && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate("/profile")}
                  className="flex-1 sm:flex-initial"
                >
                  <Pencil size={13} />
                  Edit profile
                </Button>
              )}
            </div>
          </div>

          {/* Right: Bio & real aggregated snapshot */}
          <div className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-xs)]">
            {profile.bio ? (
              <div>
                <p
                  className={[
                    "text-[14.5px] leading-6 text-[var(--text-secondary)]",
                    hasBioOverflow && !bioExpanded
                      ? "line-clamp-4"
                      : "whitespace-pre-line",
                  ].join(" ")}
                >
                  {hasBioOverflow && !bioExpanded
                    ? profile.bio.replace(/\s+/g, " ").trim()
                    : profile.bio}
                </p>
                {hasBioOverflow && (
                  <button
                    type="button"
                    onClick={() => setBioExpanded((v) => !v)}
                    className="mt-2 text-xs font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                  >
                    {bioExpanded ? "Show less" : "Read more"}
                  </button>
                )}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                Explore {profile.display_name}'s published projects below.
              </p>
            )}

            {/* Real metrics row */}
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Published
                </p>
                <p className="mt-0.5 text-xl font-semibold tracking-[-0.025em] text-[var(--text-primary)] tabular-nums">
                  {profile.projects.length}{" "}
                  <span className="text-xs font-normal text-[var(--text-muted)]">
                    {profile.projects.length === 1 ? "project" : "projects"}
                  </span>
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Project views
                </p>
                <p className="mt-0.5 text-xl font-semibold tracking-[-0.025em] text-[var(--text-primary)] tabular-nums">
                  {totalViews}
                </p>
              </div>
            </div>

            {/* Interactive top stack */}
            {topTech.length > 0 && (
              <div className="mt-4 border-t border-[var(--border)] pt-4">
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Core stack
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {topTech.map((item) => {
                    const active = selectedTech === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelectTechFromHero(item.key)}
                        className={[
                          "rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors",
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                        ].join(" ")}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Projects section */}
      <section id="profile-projects" className="scroll-mt-20 pt-10 sm:pt-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[1.85rem]">
              Selected work
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {selectedTech === "all"
                ? `${profile.projects.length} published ${profile.projects.length === 1 ? "project" : "projects"}`
                : `Showing ${filteredProjects.length} of ${profile.projects.length} matching "${techStats.find((t) => t.key === selectedTech)?.label ?? selectedTech}"`}
            </p>
          </div>

          {/* Sort & view toggles */}
          {profile.projects.length > 1 && (
            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Sort projects"
                className="inline-flex rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setSortMode("default")}
                  className={[
                    "rounded-[calc(var(--radius-md)-2px)] px-2.5 py-1.5 text-xs font-medium transition-colors",
                    sortMode === "default"
                      ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  ].join(" ")}
                >
                  Featured
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode("views")}
                  className={[
                    "rounded-[calc(var(--radius-md)-2px)] px-2.5 py-1.5 text-xs font-medium transition-colors",
                    sortMode === "views"
                      ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  ].join(" ")}
                >
                  Most viewed
                </button>
              </div>

              <div
                role="group"
                aria-label="Layout view"
                className="inline-flex rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-0.5"
              >
                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                  onClick={() => setViewMode("grid")}
                  className={[
                    "inline-flex h-7 w-7 items-center justify-center rounded-[calc(var(--radius-md)-2px)] transition-colors",
                    viewMode === "grid"
                      ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  ].join(" ")}
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                  onClick={() => setViewMode("list")}
                  className={[
                    "inline-flex h-7 w-7 items-center justify-center rounded-[calc(var(--radius-md)-2px)] transition-colors",
                    viewMode === "list"
                      ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  ].join(" ")}
                >
                  <List size={14} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive tech filter strip */}
        {profile.projects.length > 1 && filterChips.length > 0 && (
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedTech("all")}
              className={[
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                selectedTech === "all"
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
              ].join(" ")}
            >
              All ({profile.projects.length})
            </button>

            {filterChips.map((chip) => {
              const active = selectedTech === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() =>
                    setSelectedTech((curr) =>
                      curr === chip.key ? "all" : chip.key,
                    )
                  }
                  className={[
                    "shrink-0 rounded-full border px-3 py-1.5 font-mono text-[11px] transition-colors",
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                  ].join(" ")}
                >
                  {chip.label}
                  {chip.count > 1 && (
                    <span className="ml-1.5 opacity-70">{chip.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Empty states */}
        {profile.projects.length === 0 ? (
          <div className="mt-7 rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/50 px-6 py-16 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No published projects yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Check back soon to see what {profile.display_name} is building.
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="mt-7 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No projects match this filter
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => setSelectedTech("all")}
            >
              Show all projects
            </Button>
          </div>
        ) : viewMode === "list" ? (
          <div className="mt-6 divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)]">
            {filteredProjects.map((project, index) => (
              <ProjectListRow
                key={project.id}
                project={project}
                username={profile.username}
                index={index + 1}
                onQuickPreview={() => setPreviewProject(project)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {spotlightProject && (
              <SpotlightProjectCard
                project={spotlightProject}
                username={profile.username}
                onQuickPreview={() => setPreviewProject(spotlightProject)}
              />
            )}

            {gridProjects.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2">
                {gridProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    username={profile.username}
                    onQuickPreview={() => setPreviewProject(project)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Subtle footer CTA for visitors */}
      {!user && (
        <section className="mt-14 border-t border-[var(--border)] pt-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-sm text-[var(--text-secondary)]">
              Built on{" "}
              <Link
                to="/"
                className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:decoration-[var(--accent)]"
              >
                DevShow
              </Link>{" "}
              — create a clean showcase link for your own projects.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/register")}
            >
              Create your profile
              <ArrowUpRight size={14} />
            </Button>
          </div>
        </section>
      )}

      {/* Interactive Quick Preview Modal (zero API call / zero view inflation) */}
      {previewProject && (
        <QuickPreviewModal
          project={previewProject}
          username={profile.username}
          onClose={() => setPreviewProject(null)}
        />
      )}
    </main>
  );
}

function SpotlightProjectCard({
  project,
  username,
  onQuickPreview,
}: {
  project: PublicProject;
  username: string;
  onQuickPreview: () => void;
}) {
  const cover = getSortedCover(project);
  const projectPath = `/dev/${username}/${project.slug}`;

  return (
    <article className="group grid overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)] transition-[border-color,box-shadow] duration-200 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)] lg:grid-cols-[1.2fr_1fr]">
      <Link
        to={projectPath}
        className="relative block aspect-[16/9] overflow-hidden border-b border-[var(--border)] bg-[var(--surface)] lg:aspect-auto lg:min-h-[290px] lg:border-b-0 lg:border-r"
      >
        {cover ? (
          <img
            src={getMediaUrl(cover.path)}
            alt={cover.alt || project.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.025]"
          />
        ) : (
          <ProjectThumbnailPlaceholder
            title={project.title}
            tech={project.tech}
          />
        )}

        <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)]/92 px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] backdrop-blur-sm">
          <Sparkles size={11} className="text-[var(--accent)]" />
          Featured
        </span>
      </Link>

      <div className="flex flex-col justify-between p-5 sm:p-7">
        <div>
          <Link
            to={projectPath}
            className="block text-xl font-semibold tracking-[-0.025em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] sm:text-2xl"
          >
            {project.title}
          </Link>

          <p className="mt-2.5 text-[14.5px] leading-6 text-[var(--text-secondary)]">
            {project.tagline}
          </p>

          {project.tech.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {project.tech.slice(0, 7).map((item) => (
                <span
                  key={item}
                  className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                >
                  {item}
                </span>
              ))}
              {project.tech.length > 7 && (
                <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  +{project.tech.length - 7}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye size={13} />
              {project.view_count}
            </span>
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <Code2 size={13} />
                Code
              </a>
            )}
            {project.demo_url && (
              <a
                href={project.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <ExternalLink size={13} />
                Live
              </a>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onQuickPreview}
              className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              Quick view
            </button>

            <Link
              to={projectPath}
              className="inline-flex items-center gap-1 rounded-[var(--radius-md)] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              Read more
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function ProjectCard({
  project,
  username,
  onQuickPreview,
}: {
  project: PublicProject;
  username: string;
  onQuickPreview: () => void;
}) {
  const cover = getSortedCover(project);
  const visibleTech = project.tech.slice(0, 5);
  const extraCount = project.tech.length - visibleTech.length;
  const projectPath = `/dev/${username}/${project.slug}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]">
      <Link
        to={projectPath}
        className="relative block aspect-[16/9] overflow-hidden border-b border-[var(--border)] bg-[var(--surface)]"
      >
        {cover ? (
          <img
            src={getMediaUrl(cover.path)}
            alt={cover.alt || project.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <ProjectThumbnailPlaceholder
            title={project.title}
            tech={project.tech}
          />
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <Link
            to={projectPath}
            className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]"
          >
            {project.title}
          </Link>

          <Link
            to={projectPath}
            aria-label={`View ${project.title}`}
            className="mt-1 shrink-0 text-[var(--text-muted)] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
          >
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-6 text-[var(--text-secondary)]">
          {project.tagline}
        </p>

        {project.tech.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {visibleTech.map((item) => (
              <span
                key={item}
                className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
              >
                {item}
              </span>
            ))}
            {extraCount > 0 && (
              <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                +{extraCount}
              </span>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5 text-xs text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye size={12} />
              {project.view_count}
            </span>

            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <Code2 size={12} />
                Code
              </a>
            )}

            {project.demo_url && (
              <a
                href={project.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <ExternalLink size={12} />
                Live
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={onQuickPreview}
            className="text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
          >
            Quick view
          </button>
        </div>
      </div>
    </article>
  );
}

function ProjectListRow({
  project,
  username,
  index,
  onQuickPreview,
}: {
  project: PublicProject;
  username: string;
  index: number;
  onQuickPreview: () => void;
}) {
  const cover = getSortedCover(project);
  const projectPath = `/dev/${username}/${project.slug}`;

  return (
    <article className="group flex flex-col gap-4 p-4 transition-colors hover:bg-[var(--surface)]/70 sm:flex-row sm:items-center sm:p-5">
      <Link
        to={projectPath}
        className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] sm:w-44"
      >
        {cover ? (
          <img
            src={getMediaUrl(cover.path)}
            alt={cover.alt || project.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <ProjectThumbnailPlaceholder
            title={project.title}
            tech={project.tech}
            compact
          />
        )}
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              {String(index).padStart(2, "0")}
            </span>
            <Link
              to={projectPath}
              className="block text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]"
            >
              {project.title}
            </Link>
          </div>

          <Link
            to={projectPath}
            aria-label={`Open ${project.title}`}
            className="mt-1 shrink-0 text-[var(--text-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
          >
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <p className="mt-1 line-clamp-2 text-sm leading-5 text-[var(--text-secondary)]">
          {project.tagline}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {project.tech.slice(0, 5).map((item) => (
              <span
                key={item}
                className="rounded border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
              >
                {item}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye size={12} />
              {project.view_count}
            </span>
            <button
              type="button"
              onClick={onQuickPreview}
              className="font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
            >
              Quick view
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function QuickPreviewModal({
  project,
  username,
  onClose,
}: {
  project: PublicProject;
  username: string;
  onClose: () => void;
}) {
  const cover = getSortedCover(project);
  const projectPath = `/dev/${username}/${project.slug}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-preview-title"
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-5"
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="animate-toast-in relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[var(--shadow-md)] sm:rounded-[var(--radius-xl)]">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
          <div className="min-w-0">
            <h2
              id="quick-preview-title"
              className="truncate text-base font-semibold text-[var(--text-primary)]"
            >
              {project.title}
            </h2>
            <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
              /{project.slug}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={17} />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto p-5">
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
            <div className="aspect-[16/9]">
              {cover ? (
                <img
                  src={getMediaUrl(cover.path)}
                  alt={cover.alt || project.title}
                  className="h-full w-full object-contain"
                />
              ) : (
                <ProjectThumbnailPlaceholder
                  title={project.title}
                  tech={project.tech}
                />
              )}
            </div>
          </div>

          <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
            {project.tagline}
          </p>

          {project.tech.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {project.tech.map((item) => (
                <span
                  key={item}
                  className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                >
                  {item}
                </span>
              ))}
            </div>
          )}

          {project.description_md && (
            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <MarkdownContent content={project.description_md} />
            </div>
          )}
        </div>

        {/* Sticky action bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                <Code2 size={13} />
                Source
              </a>
            )}
            {project.demo_url && (
              <a
                href={project.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                <ExternalLink size={13} />
                Live demo
              </a>
            )}
          </div>

          <Link
            to={projectPath}
            onClick={onClose}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--accent)] px-4 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            Full project page
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}

function SocialPill({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
    >
      {icon}
      <span>{label}</span>
      <ExternalLink size={11} className="text-[var(--text-muted)]" />
    </a>
  );
}
