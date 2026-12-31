import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  Link2,
  Pencil,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { Avatar } from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { SlowLoadingNotice } from "../components/ui/LoadingState";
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

export function PublicProfile() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<PublicDeveloper | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const loadingStage = useSlowLoading(loading);

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        setError("");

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
      ogImage: profile.avatar_path ? getMediaUrl(profile.avatar_path) : undefined,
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

  if (loading) {
    return (
      <main
        role="status"
        aria-live="polite"
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <span className="sr-only">Loading developer profile...</span>

        {loadingStage !== "normal" && (
          <div className="mb-8 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
            <SlowLoadingNotice stage={loadingStage} />
          </div>
        )}

        <div className="flex flex-col gap-6 border-b border-[var(--border)] pb-10 sm:flex-row sm:items-start">
          <Skeleton className="h-20 w-20 shrink-0 rounded-[var(--radius-lg)]" />
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-4 h-4 w-full max-w-xl" />
            <Skeleton className="h-4 w-4/5 max-w-lg" />
            <div className="flex gap-2 pt-2">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-24" />
            </div>
          </div>
        </div>

        <div className="pt-10">
          <Skeleton className="h-6 w-32" />
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)]"
              >
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="space-y-2.5 p-5">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-4 w-full" />
                  <div className="flex gap-1.5 pt-2">
                    <Skeleton className="h-5 w-14" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                </div>
              </div>
            ))}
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
  const hasAnyMedia = profile.projects.some(
    (project) => (project.media?.length ?? 0) > 0,
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
      {/* Developer header */}
      <header className="border-b border-[var(--border)] pb-8 sm:pb-12">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            {/* Compact side-by-side avatar & name on mobile */}
            <div className="flex items-center gap-4 sm:items-start sm:gap-5">
              <Avatar
                name={profile.display_name}
                src={profile.avatar_path}
                size="xl"
                rounded="xl"
                className="!h-16 !w-16 !text-lg sm:!h-20 sm:!w-20 sm:!text-xl"
              />

              <div className="min-w-0 flex-1">
                <h1 className="truncate text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-4xl">
                  {profile.display_name}
                </h1>

                <p className="mt-0.5 truncate font-mono text-sm text-[var(--text-muted)]">
                  @{profile.username}
                </p>

                {/* Desktop bio & links */}
                {profile.bio && (
                  <p className="mt-4 hidden max-w-2xl whitespace-pre-line text-[15px] leading-7 text-[var(--text-secondary)] sm:block">
                    {profile.bio}
                  </p>
                )}

                {(profile.github_url ||
                  profile.linkedin_url ||
                  profile.website_url) && (
                  <div className="mt-5 hidden flex-wrap gap-2 sm:flex">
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
              </div>
            </div>

            {/* Mobile bio & links */}
            {profile.bio && (
              <p className="mt-4 whitespace-pre-line text-[15px] leading-6 text-[var(--text-secondary)] sm:hidden">
                {profile.bio}
              </p>
            )}

            {(profile.github_url ||
              profile.linkedin_url ||
              profile.website_url) && (
              <div className="mt-4 flex flex-wrap gap-2 sm:hidden">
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
          </div>

          <div className="flex items-center gap-2 sm:shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyLink}
              className="flex-1 sm:flex-initial"
            >
              {copied ? (
                <Check size={14} className="text-[var(--success)]" />
              ) : (
                <Copy size={14} />
              )}
              {copied ? "Copied" : "Copy link"}
            </Button>

            {isOwner && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate("/profile")}
                className="flex-1 sm:flex-initial sm:border-transparent sm:bg-transparent sm:shadow-none sm:hover:bg-[var(--surface-hover)]"
              >
                <Pencil size={13} />
                Edit profile
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Projects */}
      <section className="pt-8 sm:pt-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Selected work
            </p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-[-0.025em] text-[var(--text-primary)] sm:text-2xl">
              Projects
            </h2>
          </div>

          <span className="font-mono text-xs text-[var(--text-muted)]">
            {profile.projects.length}{" "}
            {profile.projects.length === 1 ? "project" : "projects"}
          </span>
        </div>

        {profile.projects.length === 0 ? (
          <div className="mt-7 rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/50 px-6 py-16 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No published projects yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Check back soon to see what {profile.display_name} is building.
            </p>
          </div>
        ) : hasAnyMedia ? (
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            {profile.projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                username={profile.username}
              />
            ))}
          </div>
        ) : (
          <div className="mt-7 divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)]">
            {profile.projects.map((project, index) => (
              <ProjectListItem
                key={project.id}
                project={project}
                username={profile.username}
                index={index + 1}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function ProjectCard({
  project,
  username,
}: {
  project: PublicProject;
  username: string;
}) {
  const cover = [...(project.media ?? [])].sort(
    (a, b) => a.position - b.position,
  )[0];
  const visibleTech = project.tech.slice(0, 5);
  const extraCount = project.tech.length - visibleTech.length;
  const projectPath = `/dev/${username}/${project.slug}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)] transition-[border-color,box-shadow] duration-150 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-sm)]">
      <Link
        to={projectPath}
        className="relative block aspect-[16/9] overflow-hidden border-b border-[var(--border)] bg-[var(--surface)]"
      >
        {cover ? (
          <img
            src={getMediaUrl(cover.path)}
            alt={cover.alt || project.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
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

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--border)] pt-3.5 text-xs text-[var(--text-muted)]">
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
              Source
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
              Live demo
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function ProjectListItem({
  project,
  username,
  index,
}: {
  project: PublicProject;
  username: string;
  index: number;
}) {
  const projectPath = `/dev/${username}/${project.slug}`;

  return (
    <article className="group p-5 transition-colors hover:bg-[var(--surface)]/70 sm:p-6">
      <div className="flex gap-4 sm:gap-5">
        <span className="hidden shrink-0 pt-1 font-mono text-xs text-[var(--text-muted)] sm:block">
          {String(index).padStart(2, "0")}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <Link
              to={projectPath}
              className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] sm:text-xl"
            >
              {project.title}
            </Link>

            <Link
              to={projectPath}
              aria-label={`Open ${project.title}`}
              className="inline-flex shrink-0 items-center gap-1 pt-1 text-xs font-medium text-[var(--text-secondary)] transition-colors group-hover:text-[var(--accent)]"
            >
              <span className="hidden sm:inline">View</span>
              <ArrowUpRight
                size={15}
                className="transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
            {project.tagline}
          </p>

          {project.tech.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {project.tech.map((item) => (
                <span
                  key={item}
                  className="rounded border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                >
                  {item}
                </span>
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye size={12} />
              {project.view_count}{" "}
              {project.view_count === 1 ? "view" : "views"}
            </span>

            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <Code2 size={12} />
                Source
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
                Live demo
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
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
      className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
    >
      {icon}
      <span>{label}</span>
      <ExternalLink size={11} className="text-[var(--text-muted)]" />
    </a>
  );
}
