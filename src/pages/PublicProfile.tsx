import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Share2,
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

  // Unique tech tags aggregated case-insensitively across real projects.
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

  if (loading) {
    return (
      <main
        role="status"
        aria-live="polite"
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8"
      >
        <span className="sr-only">Loading developer profile...</span>

        {loadingStage !== "normal" && (
          <div className="mb-8 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
            <SlowLoadingNotice stage={loadingStage} />
          </div>
        )}

        <div className="border-b border-[var(--border)] pb-10">
          <div className="flex items-center gap-4">
            <Skeleton className="h-14 w-14 shrink-0 rounded-full sm:h-16 sm:w-16" />
            <div className="space-y-2.5">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
          <div className="mt-6 space-y-2.5">
            <Skeleton className="h-4 w-full max-w-2xl" />
            <Skeleton className="h-4 w-4/5 max-w-xl" />
          </div>
        </div>

        <div className="pt-10">
          <Skeleton className="h-6 w-32" />
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <Skeleton className="aspect-[16/9] w-full rounded-[var(--radius-lg)] sm:col-span-2 sm:aspect-[21/9]" />
            <Skeleton className="aspect-[16/10] w-full rounded-[var(--radius-lg)]" />
            <Skeleton className="aspect-[16/10] w-full rounded-[var(--radius-lg)]" />
          </div>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto max-w-4xl px-5 py-16 sm:px-6 lg:px-8">
        <div className="py-12">
          <p className="font-mono text-xs text-[var(--text-muted)]">404</p>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            Developer profile not found
          </h1>
          <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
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
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const hasLongBioOnMobile = (profile.bio?.length ?? 0) > 220;

  // Keep only the top 5 meaningful tech tags as calm underline filters.
  const filterChips = techStats.slice(0, 5);

  // For odd project counts (1, 3, 5…), make the first project full-width so no
  // lonely half-empty row ever appears on desktop.
  const useSpotlight =
    viewMode === "grid" &&
    filteredProjects.length > 0 &&
    filteredProjects.length % 2 === 1;

  const spotlightProject = useSpotlight ? filteredProjects[0] : null;
  const gridProjects = useSpotlight
    ? filteredProjects.slice(1)
    : filteredProjects;

  return (
    <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
      {/* Identity — directly on the page canvas, no boxes inside boxes */}
      <header className="border-b border-[var(--border)] pb-8 sm:pb-12">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar
              name={profile.display_name}
              src={profile.avatar_path}
              size="lg"
              rounded="full"
              className="!h-14 !w-14 !text-base sm:!h-16 sm:!w-16 sm:!text-lg"
            />

            <div className="min-w-0">
              <h1 className="truncate text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--text-primary)] sm:text-[2.25rem]">
                {profile.display_name}
              </h1>

              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[var(--text-muted)]">
                <button
                  type="button"
                  onClick={handleCopyHandle}
                  title="Copy handle"
                  className="inline-flex items-center gap-1 font-mono text-[13px] transition-colors hover:text-[var(--text-primary)]"
                >
                  @{profile.username}
                  {handleCopied && (
                    <Check size={12} className="text-[var(--success)]" />
                  )}
                </button>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-[13px]">
                  {profile.projects.length}{" "}
                  {profile.projects.length === 1 ? "project" : "projects"}
                </span>
                {totalViews > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-[13px]">
                      {totalViews} views
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Quiet right-aligned actions */}
          <div className="flex items-center gap-2 sm:shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={canNativeShare ? handleShareProfile : handleCopyLink}
              className="flex-1 sm:flex-initial"
            >
              {canNativeShare ? (
                <Share2 size={14} />
              ) : copied ? (
                <Check size={14} className="text-[var(--success)]" />
              ) : (
                <Copy size={14} />
              )}
              {canNativeShare
                ? "Share"
                : copied
                  ? "Copied"
                  : "Copy link"}
            </Button>

            {canNativeShare && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyLink}
                aria-label="Copy profile link"
                className="shrink-0"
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
                variant="ghost"
                size="sm"
                onClick={() => navigate("/profile")}
                className="flex-1 border border-[var(--border)] sm:flex-initial sm:border-transparent"
              >
                <Pencil size={13} />
                Edit
              </Button>
            )}
          </div>
        </div>

        {/* Bio directly on canvas, crisp readable measure */}
        {profile.bio && (
          <div className="mt-6 max-w-2xl">
            <p
              className={[
                "text-[15px] leading-[1.7] text-[var(--text-secondary)] sm:text-[15.5px]",
                hasLongBioOnMobile && !bioExpanded
                  ? "line-clamp-4 sm:line-clamp-none sm:whitespace-pre-line"
                  : "whitespace-pre-line",
              ].join(" ")}
            >
              {hasLongBioOnMobile && !bioExpanded
                ? profile.bio.replace(/\s+/g, " ").trim()
                : profile.bio}
            </p>
            {hasLongBioOnMobile && (
              <button
                type="button"
                onClick={() => setBioExpanded((v) => !v)}
                className="mt-2 text-xs font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:decoration-[var(--text-primary)] sm:hidden"
              >
                {bioExpanded ? "Show less" : "Read more"}
              </button>
            )}
          </div>
        )}

        {/* Plain understated social links (no boxy pills) */}
        {(profile.github_url || profile.linkedin_url || profile.website_url) && (
          <nav
            aria-label="Developer links"
            className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px]"
          >
            {profile.github_url && (
              <InlineSocialLink href={profile.github_url} label="GitHub" />
            )}
            {profile.linkedin_url && (
              <InlineSocialLink href={profile.linkedin_url} label="LinkedIn" />
            )}
            {profile.website_url && (
              <InlineSocialLink
                href={profile.website_url}
                label={getDisplayHostname(profile.website_url)}
              />
            )}
          </nav>
        )}
      </header>

      {/* Work section */}
      <section className="pt-8 sm:pt-12">
        <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Clean underline filter tabs */}
          <div className="flex items-center gap-5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:pb-0 [&::-webkit-scrollbar]:hidden">
            <FilterTab
              active={selectedTech === "all"}
              onClick={() => setSelectedTech("all")}
            >
              All projects
            </FilterTab>

            {profile.projects.length > 1 &&
              filterChips.map((chip) => (
                <FilterTab
                  key={chip.key}
                  active={selectedTech === chip.key}
                  onClick={() =>
                    setSelectedTech((curr) =>
                      curr === chip.key ? "all" : chip.key,
                    )
                  }
                >
                  {chip.label}
                </FilterTab>
              ))}
          </div>

          {/* Quiet sort & layout controls */}
          {profile.projects.length > 1 && (
            <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
              <button
                type="button"
                onClick={() =>
                  setSortMode((curr) =>
                    curr === "default" ? "views" : "default",
                  )
                }
                className="text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
              >
                Sort:{" "}
                <span className="text-[var(--text-primary)]">
                  {sortMode === "views" ? "Most viewed" : "Featured"}
                </span>
              </button>

              <div
                role="group"
                aria-label="Layout view"
                className="inline-flex items-center gap-1"
              >
                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                  onClick={() => setViewMode("grid")}
                  className={[
                    "inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors",
                    viewMode === "grid"
                      ? "bg-[var(--surface-hover)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  ].join(" ")}
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                  onClick={() => setViewMode("list")}
                  className={[
                    "inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors",
                    viewMode === "list"
                      ? "bg-[var(--surface-hover)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  ].join(" ")}
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Empty states */}
        {profile.projects.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No published projects yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Check back soon to see what {profile.display_name} is building.
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="py-14 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              No projects tagged with this technology.
            </p>
            <button
              type="button"
              onClick={() => setSelectedTech("all")}
              className="mt-3 text-xs font-medium text-[var(--text-primary)] underline underline-offset-4"
            >
              Show all projects
            </button>
          </div>
        ) : viewMode === "list" ? (
          <div className="divide-y divide-[var(--border)]">
            {filteredProjects.map((project) => (
              <ProjectListRow
                key={project.id}
                project={project}
                username={profile.username}
                onQuickPreview={() => setPreviewProject(project)}
              />
            ))}
          </div>
        ) : (
          <div className="pt-7 space-y-10 sm:pt-8 sm:space-y-12">
            {spotlightProject && (
              <SpotlightProject
                project={spotlightProject}
                username={profile.username}
                onQuickPreview={() => setPreviewProject(spotlightProject)}
              />
            )}

            {gridProjects.length > 0 && (
              <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2">
                {gridProjects.map((project) => (
                  <ProjectItem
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

      {/* Subtle visitor footer strip */}
      {!user && (
        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-[var(--border)] pt-7 text-sm text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>
            Published with{" "}
            <Link
              to="/"
              className="text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:decoration-[var(--text-primary)]"
            >
              DevShow
            </Link>
            .
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] transition-colors hover:text-[var(--accent)]"
          >
            Create your own page
            <ArrowUpRight size={14} />
          </Link>
        </div>
      )}

      {/* Quick preview drawer / modal */}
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

function InlineSocialLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex min-h-8 touch-manipulation items-center gap-1 text-[var(--text-secondary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:decoration-[var(--text-primary)]"
    >
      <span>{label}</span>
      <ArrowUpRight
        size={13}
        className="text-[var(--text-muted)] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]"
      />
    </a>
  );
}

function FilterTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "relative shrink-0 touch-manipulation whitespace-nowrap pb-2 text-[13.5px] transition-colors sm:pb-3 sm:-mb-3",
        active
          ? "font-medium text-[var(--text-primary)] after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-[var(--text-primary)]"
          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function SpotlightProject({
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
    <article className="group grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-center lg:gap-10">
      <Link
        to={projectPath}
        className="block aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] transition-colors duration-200 group-hover:border-[var(--border-strong)]"
      >
        {cover ? (
          <img
            src={getMediaUrl(cover.path)}
            alt={cover.alt || project.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
          />
        ) : (
          <ProjectThumbnailPlaceholder
            title={project.title}
            tech={project.tech}
          />
        )}
      </Link>

      <div className="min-w-0">
        <Link
          to={projectPath}
          className="inline-flex items-start gap-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] sm:text-[1.75rem]"
        >
          <span>{project.title}</span>
          <ArrowUpRight
            size={18}
            className="mt-1.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
          />
        </Link>

        <p className="mt-2.5 text-[15px] leading-6 text-[var(--text-secondary)]">
          {project.tagline}
        </p>

        {project.tech.length > 0 && (
          <p className="mt-4 font-mono text-xs leading-6 text-[var(--text-muted)]">
            {project.tech.slice(0, 6).join(" · ")}
            {project.tech.length > 6 ? ` · +${project.tech.length - 6}` : ""}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[13px]">
          <Link
            to={projectPath}
            className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:decoration-[var(--text-primary)]"
          >
            Read write-up
          </Link>

          <button
            type="button"
            onClick={onQuickPreview}
            className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            Quick view
          </button>

          {project.demo_url && (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              Live demo
              <ExternalLink size={12} />
            </a>
          )}

          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              Code
              <ExternalLink size={12} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function ProjectItem({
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
    <article className="group flex flex-col">
      <Link
        to={projectPath}
        className="block aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] transition-colors duration-200 group-hover:border-[var(--border-strong)]"
      >
        {cover ? (
          <img
            src={getMediaUrl(cover.path)}
            alt={cover.alt || project.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
          />
        ) : (
          <ProjectThumbnailPlaceholder
            title={project.title}
            tech={project.tech}
          />
        )}
      </Link>

      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <Link
            to={projectPath}
            className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]"
          >
            {project.title}
          </Link>

          <span className="mt-1 inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            <Eye size={12} />
            {project.view_count}
          </span>
        </div>

        <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
          {project.tagline}
        </p>

        {project.tech.length > 0 && (
          <p className="mt-2.5 font-mono text-[11.5px] leading-5 text-[var(--text-muted)]">
            {project.tech.slice(0, 5).join(" · ")}
            {project.tech.length > 5 ? ` · +${project.tech.length - 5}` : ""}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-3.5 text-xs">
          <button
            type="button"
            onClick={onQuickPreview}
            className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:decoration-[var(--text-primary)]"
          >
            Quick view
          </button>

          {project.demo_url && (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              Live demo
              <ExternalLink size={11} />
            </a>
          )}

          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              Code
              <ExternalLink size={11} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function ProjectListRow({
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
    <article className="group flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:gap-6 sm:py-6">
      <Link
        to={projectPath}
        className="block aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] sm:w-44"
      >
        {cover ? (
          <img
            src={getMediaUrl(cover.path)}
            alt={cover.alt || project.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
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
          <Link
            to={projectPath}
            className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]"
          >
            {project.title}
          </Link>

          <span className="mt-1 inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            <Eye size={12} />
            {project.view_count}
          </span>
        </div>

        <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
          {project.tagline}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          {project.tech.length > 0 && (
            <p className="font-mono text-[11.5px] text-[var(--text-muted)]">
              {project.tech.slice(0, 5).join(" · ")}
            </p>
          )}

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onQuickPreview}
              className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-[var(--text-primary)]"
            >
              Quick view
            </button>
            <Link
              to={projectPath}
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Open
              <ArrowUpRight size={12} />
            </Link>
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
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="animate-toast-in relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[var(--shadow-md)] sm:rounded-[var(--radius-xl)]">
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
            className="inline-flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={18} />
          </button>
        </div>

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
            <p className="mt-3 font-mono text-xs text-[var(--text-muted)]">
              {project.tech.join(" · ")}
            </p>
          )}

          {project.description_md && (
            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <MarkdownContent content={project.description_md} />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3.5 sm:py-3.5">
          <div className="flex items-center gap-2">
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] sm:h-9"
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
                className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] sm:h-9"
              >
                <ExternalLink size={13} />
                Live
              </a>
            )}
          </div>

          <Link
            to={projectPath}
            onClick={onClose}
            className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--text-primary)] px-4 text-xs font-medium text-[var(--background)] transition-opacity hover:opacity-90 sm:h-9"
          >
            Full page
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}
