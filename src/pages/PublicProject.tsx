import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  Eye,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Button } from "../components/ui/Button";
import { SlowLoadingNotice } from "../components/ui/LoadingState";
import { MarkdownContent } from "../components/ui/MarkdownContent";
import { Skeleton } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/Toast";
import { useSlowLoading } from "../hooks/useSlowLoading";
import { api, getMediaUrl } from "../services/api";
import { getApiErrorMessage } from "../services/errors";
import {
  copyTextToClipboard,
  getDisplayHostname,
  getGitHubRepoName,
} from "../utils/format";
import { SITE_URL, updatePageMeta } from "../utils/seo";

type PublicMedia = {
  id: number;
  path: string;
  alt: string | null;
  position: number;
};

type PublicProjectData = {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  description_md: string;
  tech: string[];
  github_url: string | null;
  demo_url: string | null;
  view_count: number;
  media: PublicMedia[];
};

type PublicDeveloper = {
  username: string;
  display_name: string;
};

type PublicProjectResponse = {
  developer: PublicDeveloper;
  project: PublicProjectData;
};

export function PublicProject() {
  const { username, slug } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [data, setData] = useState<PublicProjectResponse | null>(null);
  const [error, setError] = useState("");
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const loadingStage = useSlowLoading(loading);

  useEffect(() => {
    async function loadProject() {
      try {
        setLoading(true);
        setError("");
        setSelectedMediaIndex(0);

        const response = await api.get<PublicProjectResponse>(
          `/api/public/dev/${username}/${slug}`,
        );

        setData(response.data);
      } catch (err) {
        setData(null);
        setError(getApiErrorMessage(err, "Unable to load this project."));
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [username, slug]);

  const sortedMedia = useMemo(() => {
    if (!data) return [];
    return [...data.project.media].sort((a, b) => a.position - b.position);
  }, [data]);

  useEffect(() => {
    if (!data) {
      if (!loading) {
        updatePageMeta({
          title: "Project not found — DevShow",
          description: "This project could not be found on DevShow.",
          canonicalPath:
            username && slug ? `/dev/${username}/${slug}` : undefined,
          noindex: true,
        });
      }
      return;
    }

    const cover = sortedMedia[0];
    const coverUrl = cover ? getMediaUrl(cover.path) : undefined;
    const projectUrl = `${SITE_URL}/dev/${data.developer.username}/${data.project.slug}`;

    updatePageMeta({
      title: `${data.project.title} — ${data.developer.display_name} · DevShow`,
      description:
        data.project.tagline ||
        `${data.project.title} by ${data.developer.display_name} on DevShow.`,
      canonicalPath: `/dev/${data.developer.username}/${data.project.slug}`,
      ogType: "article",
      ogImage: coverUrl,
      ogImageAlt: `${data.project.title} screenshot`,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "SoftwareSourceCode",
        name: data.project.title,
        description: data.project.tagline,
        url: projectUrl,
        ...(data.project.github_url
          ? { codeRepository: data.project.github_url }
          : {}),
        ...(data.project.tech.length > 0
          ? { programmingLanguage: data.project.tech }
          : {}),
        ...(coverUrl ? { image: coverUrl } : {}),
        author: {
          "@type": "Person",
          name: data.developer.display_name,
          url: `${SITE_URL}/dev/${data.developer.username}`,
        },
      },
    });
  }, [data, loading, sortedMedia, username, slug]);

  useEffect(() => {
    if (sortedMedia.length <= 1) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") {
        setSelectedMediaIndex((current) =>
          current === 0 ? sortedMedia.length - 1 : current - 1,
        );
      } else if (event.key === "ArrowRight") {
        setSelectedMediaIndex((current) =>
          current === sortedMedia.length - 1 ? 0 : current + 1,
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sortedMedia.length]);

  async function handleCopyLink() {
    const ok = await copyTextToClipboard(window.location.href);
    if (ok) {
      setCopied(true);
      showToast({
        variant: "success",
        title: "Project link copied",
      });
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  if (loading) {
    return (
      <main
        role="status"
        aria-live="polite"
        className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8 lg:py-14"
      >
        <span className="sr-only">Loading project...</span>

        {loadingStage !== "normal" && (
          <div className="mb-6 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
            <SlowLoadingNotice stage={loadingStage} />
          </div>
        )}

        <Skeleton className="h-4 w-32" />

        <div className="mt-6 space-y-3 border-b border-[var(--border)] pb-8">
          <Skeleton className="h-10 w-72 max-w-full" />
          <Skeleton className="h-5 w-full max-w-xl" />
          <Skeleton className="h-4 w-40" />
        </div>

        <Skeleton className="mt-8 aspect-[16/9] w-full rounded-[var(--radius-xl)]" />

        <div className="mt-10 space-y-3">
          <Skeleton className="h-4 w-full max-w-2xl" />
          <Skeleton className="h-4 w-5/6 max-w-xl" />
          <Skeleton className="h-4 w-2/3 max-w-lg" />
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate(`/dev/${username}`)}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={15} />
          @{username}
        </button>

        <div className="mt-8 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            Project not found
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {error || "This project may be unpublished or removed."}
          </p>
          <div className="mt-6">
            <Button
              variant="secondary"
              onClick={() => navigate(`/dev/${username}`)}
            >
              View profile
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const { project, developer } = data;
  const selectedMedia = sortedMedia[selectedMediaIndex];

  return (
    <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
      <Link
        to={`/dev/${developer.username}`}
        className="inline-flex min-h-9 touch-manipulation items-center gap-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={15} />
        {developer.display_name}
      </Link>

      {/* Header */}
      <header className="mt-4 border-b border-[var(--border)] pb-6 sm:mt-6 sm:pb-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
              Project
            </p>

            <h1 className="mt-1.5 text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--text-primary)] sm:mt-2 sm:text-4xl lg:text-[2.75rem]">
              {project.title}
            </h1>

            <p className="mt-2.5 max-w-2xl text-[15px] leading-6 text-[var(--text-secondary)] sm:mt-3 sm:text-lg sm:leading-7">
              {project.tagline}
            </p>

            <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)] sm:mt-4">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Eye size={13} />
                {project.view_count}{" "}
                {project.view_count === 1 ? "view" : "views"}
              </span>

              <Link
                to={`/dev/${developer.username}`}
                className="font-mono transition-colors hover:text-[var(--text-primary)]"
              >
                @{developer.username}
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:shrink-0">
            {project.demo_url && (
              <a
                href={project.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full touch-manipulation items-center justify-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--accent-hover)] sm:order-3 sm:h-9 sm:w-auto"
              >
                Live demo
                <ArrowUpRight size={14} />
              </a>
            )}

            <div
              className={[
                "grid gap-2 sm:flex sm:items-center",
                project.github_url ? "grid-cols-2" : "grid-cols-1",
              ].join(" ")}
            >
              <Button
                variant="secondary"
                size="md"
                onClick={handleCopyLink}
                className="w-full sm:w-auto"
              >
                {copied ? (
                  <Check size={14} className="text-[var(--success)]" />
                ) : (
                  <Copy size={14} />
                )}
                {copied ? "Copied" : "Share"}
              </Button>

              {project.github_url && (
                <a
                  href={project.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-full touch-manipulation items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 text-sm font-medium text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface)] sm:h-9 sm:w-auto"
                >
                  <Code2 size={14} />
                  Source
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Screenshots */}
      {sortedMedia.length > 0 && (
        <section className="pt-6 sm:pt-8">
          <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)]">
            <div className="relative flex aspect-[16/9] items-center justify-center p-2 sm:p-4">
              <img
                src={getMediaUrl(selectedMedia.path)}
                alt={selectedMedia.alt ?? project.title}
                className="max-h-full w-full rounded-[var(--radius-md)] object-contain"
              />

              {sortedMedia.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous screenshot"
                    onClick={() =>
                      setSelectedMediaIndex((current) =>
                        current === 0 ? sortedMedia.length - 1 : current - 1,
                      )
                    }
                    className="absolute left-2.5 top-1/2 flex h-10 w-10 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-elevated)]/92 text-[var(--text-primary)] shadow-[var(--shadow-xs)] backdrop-blur-sm transition-colors hover:bg-[var(--surface-elevated)] sm:left-3 sm:h-9 sm:w-9"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <button
                    type="button"
                    aria-label="Next screenshot"
                    onClick={() =>
                      setSelectedMediaIndex((current) =>
                        current === sortedMedia.length - 1 ? 0 : current + 1,
                      )
                    }
                    className="absolute right-2.5 top-1/2 flex h-10 w-10 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-elevated)]/92 text-[var(--text-primary)] shadow-[var(--shadow-xs)] backdrop-blur-sm transition-colors hover:bg-[var(--surface-elevated)] sm:right-3 sm:h-9 sm:w-9"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}

              <span className="absolute bottom-3 right-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-elevated)]/92 px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] backdrop-blur-sm">
                {selectedMediaIndex + 1} / {sortedMedia.length}
              </span>
            </div>
          </div>

          {sortedMedia.length > 1 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {sortedMedia.map((media, index) => (
                <button
                  key={media.id}
                  type="button"
                  onClick={() => setSelectedMediaIndex(index)}
                  aria-label={`View screenshot ${index + 1}`}
                  aria-pressed={index === selectedMediaIndex}
                  className={[
                    "shrink-0 overflow-hidden rounded-[var(--radius-md)] border transition-all",
                    index === selectedMediaIndex
                      ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/25"
                      : "border-[var(--border)] opacity-70 hover:opacity-100",
                  ].join(" ")}
                >
                  <img
                    src={getMediaUrl(media.path)}
                    alt={media.alt ?? `${project.title} screenshot ${index + 1}`}
                    loading="lazy"
                    className="h-16 w-28 object-cover sm:h-20 sm:w-36"
                  />
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Description & details */}
      <section className="grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-14">
        <article className="min-w-0">
          <MarkdownContent content={project.description_md} />
        </article>

        <aside>
          <div className="space-y-7 lg:sticky lg:top-20">
            {project.tech.length > 0 && (
              <div>
                <h2 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Technologies
                </h2>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.tech.map((item) => (
                    <span
                      key={item}
                      className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(project.github_url || project.demo_url) && (
              <div className="border-t border-[var(--border)] pt-6">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Links
                </h2>

                <div className="mt-3 space-y-2">
                  {project.github_url && (
                    <ProjectLink
                      href={project.github_url}
                      label="GitHub repository"
                      detail={getGitHubRepoName(project.github_url)}
                    />
                  )}

                  {project.demo_url && (
                    <ProjectLink
                      href={project.demo_url}
                      label="Live application"
                      detail={getDisplayHostname(project.demo_url)}
                    />
                  )}
                </div>
              </div>
            )}

            <div className="border-t border-[var(--border)] pt-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Built by
              </p>

              <Link
                to={`/dev/${developer.username}`}
                className="mt-2.5 block rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface)]"
              >
                <span className="block text-sm font-medium text-[var(--text-primary)]">
                  {developer.display_name}
                </span>
                <span className="block font-mono text-xs text-[var(--text-muted)]">
                  @{developer.username}
                </span>
              </Link>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}

function ProjectLink({
  href,
  label,
  detail,
}: {
  href: string;
  label: string;
  detail?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface)]"
    >
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-[var(--text-primary)]">
          {label}
        </span>
        {detail && (
          <span className="mt-0.5 block truncate font-mono text-[11px] text-[var(--text-muted)]">
            {detail}
          </span>
        )}
      </span>

      <ExternalLink size={13} className="shrink-0 text-[var(--text-muted)]" />
    </a>
  );
}
