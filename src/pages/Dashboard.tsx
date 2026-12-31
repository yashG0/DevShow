import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Eye,
  FolderGit2,
  Globe,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { Avatar } from "../components/ui/Avatar";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { SlowLoadingNotice } from "../components/ui/LoadingState";
import { ProjectThumbnailPlaceholder } from "../components/ui/ProjectThumbnailPlaceholder";
import { Skeleton } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/Toast";
import { useSlowLoading } from "../hooks/useSlowLoading";
import { api, getMediaUrl } from "../services/api";
import { getApiErrorMessage } from "../services/errors";
import {
  getProjects,
  toggleProjectPublish,
  type Project,
} from "../services/projects";
import {
  copyTextToClipboard,
  formatRelativeDate,
  getProfileUrl,
} from "../utils/format";
import { updatePageMeta } from "../utils/seo";

type StatusFilter = "all" | "published" | "draft";

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const loadingStage = useSlowLoading(loading);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  useEffect(() => {
    updatePageMeta({
      title: "Workspace — DevShow",
      canonicalPath: "/dashboard",
      noindex: true,
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadProjects() {
      try {
        setLoading(true);
        setError("");
        const data = await getProjects();

        if (cancelled) return;
        setProjects(data);
        setLoading(false);

        const projectsMissingMedia = data.filter(
          (project) => !project.media || project.media.length === 0,
        );

        if (projectsMissingMedia.length === 0) return;

        // List endpoint may omit media; hydrate cover images from owner detail endpoint.
        const detailResults = await Promise.allSettled(
          projectsMissingMedia.map((project) =>
            api
              .get<Project>(`/api/projects/${project.id}`)
              .then((res) => ({ id: project.id, media: res.data.media ?? [] })),
          ),
        );

        if (cancelled) return;

        const mediaById = new Map<number, Project["media"]>();
        for (const result of detailResults) {
          if (result.status === "fulfilled" && result.value.media.length > 0) {
            mediaById.set(result.value.id, result.value.media);
          }
        }

        if (mediaById.size > 0) {
          setProjects((current) =>
            current.map((project) => {
              const hydratedMedia = mediaById.get(project.id);
              return hydratedMedia ? { ...project, media: hydratedMedia } : project;
            }),
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, "Unable to load your projects."));
          setLoading(false);
        }
      }
    }

    loadProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  const totalViews = useMemo(
    () => projects.reduce((total, project) => total + project.view_count, 0),
    [projects],
  );

  const publishedCount = useMemo(
    () => projects.filter((project) => project.is_published).length,
    [projects],
  );

  const draftCount = projects.length - publishedCount;

  const profileCompletion = useMemo(() => {
    const checks = [
      Boolean(user?.bio?.trim()),
      Boolean(user?.github_url || user?.linkedin_url || user?.website_url),
      projects.length > 0,
      publishedCount > 0,
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [user, projects.length, publishedCount]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return projects
      .filter((project) => {
        if (statusFilter === "published" && !project.is_published) return false;
        if (statusFilter === "draft" && project.is_published) return false;
        if (!query) return true;

        return (
          project.title.toLowerCase().includes(query) ||
          project.tagline.toLowerCase().includes(query) ||
          project.tech.some((tag) => tag.toLowerCase().includes(query))
        );
      })
      .sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
      );
  }, [projects, searchQuery, statusFilter]);

  async function handleCopyProfileLink() {
    if (!user?.username) return;
    const ok = await copyTextToClipboard(getProfileUrl(user.username));
    if (ok) {
      setCopiedLink(true);
      showToast({
        variant: "success",
        title: "Profile link copied",
        message: getProfileUrl(user.username),
      });
      window.setTimeout(() => setCopiedLink(false), 2000);
    } else {
      showToast({
        variant: "error",
        title: "Couldn't copy link",
        message: "Copy the URL manually from your browser.",
      });
    }
  }

  async function handleTogglePublish(project: Project) {
    try {
      setTogglingId(project.id);
      const updated = await toggleProjectPublish(project.id);
      setProjects((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      showToast({
        variant: "success",
        title: updated.is_published ? "Project published" : "Moved to drafts",
        message: updated.is_published
          ? `${updated.title} is now visible on your public profile.`
          : `${updated.title} is hidden from your public profile.`,
      });
    } catch (err) {
      showToast({
        variant: "error",
        title: "Status update failed",
        message: getApiErrorMessage(err, "Unable to update project status."),
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!projectToDelete) return;

    try {
      setDeleting(true);
      await api.delete(`/api/projects/${projectToDelete.id}`);
      setProjects((current) =>
        current.filter((item) => item.id !== projectToDelete.id),
      );
      showToast({
        variant: "success",
        title: "Project deleted",
        message: `"${projectToDelete.title}" has been removed.`,
      });
      setProjectToDelete(null);
    } catch (err) {
      showToast({
        variant: "error",
        title: "Delete failed",
        message: getApiErrorMessage(err, "Unable to delete this project."),
      });
    } finally {
      setDeleting(false);
    }
  }

  const hasFilters = Boolean(searchQuery.trim()) || statusFilter !== "all";
  const publicUrlPath = user?.username ? `/dev/${user.username}` : "";

  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-10 lg:px-8">
      {/* Workspace header */}
      <section className="border-b border-[var(--border)] pb-6 sm:pb-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
            <Avatar
              name={user?.display_name ?? "Developer"}
              src={user?.avatar_path}
              size="lg"
              rounded="xl"
              className="!h-12 !w-12 sm:!h-14 sm:!w-14"
            />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-3xl">
                  {user?.display_name}
                </h1>
                <Badge variant="success">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                  Live
                </Badge>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                <span className="font-mono">@{user?.username}</span>

                {publicUrlPath && (
                  <Link
                    to={publicUrlPath}
                    className="inline-flex items-center gap-1 font-mono text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
                  >
                    <Globe size={11} />
                    {publicUrlPath}
                  </Link>
                )}
              </div>

              {user?.bio ? (
                <p className="mt-2.5 max-w-2xl line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">
                  {user.bio}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("/profile")}
                  className="mt-2 text-xs font-medium text-[var(--accent)] hover:underline hover:underline-offset-4"
                >
                  Add a short bio to introduce yourself →
                </button>
              )}

              {(user?.github_url || user?.linkedin_url || user?.website_url) && (
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  {user.github_url && (
                    <ProfileLink label="GitHub" href={user.github_url} />
                  )}
                  {user.linkedin_url && (
                    <ProfileLink label="LinkedIn" href={user.linkedin_url} />
                  )}
                  {user.website_url && (
                    <ProfileLink label="Website" href={user.website_url} />
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:shrink-0">
            <Button
              size="sm"
              onClick={() => navigate(`/dev/${user?.username}`)}
              className="w-full sm:order-3 sm:w-auto"
            >
              View profile
              <ArrowUpRight size={14} />
            </Button>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyProfileLink}
                className="w-full sm:w-auto"
              >
                {copiedLink ? (
                  <Check size={14} className="text-[var(--success)]" />
                ) : (
                  <Copy size={14} />
                )}
                {copiedLink ? "Copied" : "Copy link"}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate("/profile")}
                className="w-full sm:w-auto"
              >
                <Pencil size={13} />
                Edit profile
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Real overview metrics */}
      <section aria-label="Workspace overview" className="mt-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <MetricCard
            label="Total projects"
            value={loading ? "—" : String(projects.length)}
            sub={
              loading
                ? ""
                : draftCount > 0
                  ? `${draftCount} draft${draftCount === 1 ? "" : "s"}`
                  : "All published"
            }
          />
          <MetricCard
            label="Published"
            value={loading ? "—" : String(publishedCount)}
            sub="Visible publicly"
          />
          <MetricCard
            label="Public views"
            value={loading ? "—" : String(totalViews)}
            sub="Across all projects"
          />
          <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Profile readiness
              </p>
              <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                {profileCompletion}%
              </span>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                style={{ width: `${profileCompletion}%` }}
              />
            </div>

            <p className="mt-2.5 text-[11px] text-[var(--text-muted)]">
              {profileCompletion === 100 ? (
                "Profile is complete"
              ) : (
                <Link
                  to={!user?.bio || (!user?.github_url && !user?.linkedin_url && !user?.website_url) ? "/profile" : "/projects/new"}
                  className="font-medium text-[var(--accent)] hover:underline hover:underline-offset-2"
                >
                  {!user?.bio
                    ? "Add a bio →"
                    : !user?.github_url && !user?.linkedin_url && !user?.website_url
                      ? "Add developer links →"
                      : projects.length === 0
                        ? "Add your first project →"
                        : "Publish a project →"}
                </Link>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Projects section */}
      <section className="mt-9">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-xl">
              Projects
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Create, organize, and publish the projects shown on your profile.
            </p>
          </div>

          <Button onClick={() => navigate("/projects/new")} className="w-full sm:w-auto">
            <Plus size={15} />
            New project
          </Button>
        </div>

        {/* Filters & search */}
        {!loading && !error && projects.length > 0 && (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Filter projects"
              className="inline-flex w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-0.5 sm:w-auto"
            >
              {(
                [
                  { id: "all", label: `All (${projects.length})` },
                  { id: "published", label: `Published (${publishedCount})` },
                  { id: "draft", label: `Drafts (${draftCount})` },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={[
                      "flex-1 rounded-[calc(var(--radius-md)-2px)] px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:flex-initial",
                      active
                        ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                    ].join(" ")}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search title or tech..."
                aria-label="Search projects"
                className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] pl-9 pr-8 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 sm:h-9 sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="mt-6 space-y-3" role="status" aria-live="polite">
            <span className="sr-only">Loading your projects...</span>

            {loadingStage !== "normal" && (
              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
                <SlowLoadingNotice stage={loadingStage} />
              </div>
            )}

            <div className="divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)]">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5"
                >
                  <Skeleton className="aspect-[16/9] w-full shrink-0 sm:w-40" />
                  <div className="min-w-0 flex-1 space-y-2.5 py-0.5">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-5 w-44" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                    <Skeleton className="h-4 w-3/4" />
                    <div className="flex gap-1.5 pt-1">
                      <Skeleton className="h-5 w-14" />
                      <Skeleton className="h-5 w-16" />
                      <Skeleton className="h-5 w-12" />
                    </div>
                  </div>
                  <div className="flex gap-2 sm:shrink-0">
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-8 w-16" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div
            role="alert"
            className="mt-6 rounded-[var(--radius-lg)] border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3.5 text-sm text-[var(--danger)]"
          >
            {error}
          </div>
        )}

        {/* True empty state */}
        {!loading && !error && projects.length === 0 && (
          <div className="mt-6 flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/60 px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--accent)]">
              <FolderGit2 size={20} />
            </div>

            <h3 className="mt-5 text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Your showcase starts here.
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--text-secondary)]">
              Add your first project to give visitors a look at what you've
              built.
            </p>

            <div className="mt-6">
              <Button onClick={() => navigate("/projects/new")}>
                <Plus size={15} />
                Add your first project
              </Button>
            </div>
          </div>
        )}

        {/* Filtered empty state */}
        {!loading &&
          !error &&
          projects.length > 0 &&
          filteredProjects.length === 0 && (
            <div className="mt-5 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No matching projects
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Try adjusting your search query or status filter.
              </p>
              {hasFilters && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              )}
            </div>
          )}

        {/* Project list */}
        {!loading && !error && filteredProjects.length > 0 && (
          <div className="mt-4 divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)]">
            {filteredProjects.map((project) => (
              <ProjectRow
                key={project.id}
                project={project}
                toggling={togglingId === project.id}
                onOpen={() => navigate(`/projects/${project.id}`)}
                onEdit={() => navigate(`/projects/${project.id}/edit`)}
                onTogglePublish={() => handleTogglePublish(project)}
                onDelete={() => setProjectToDelete(project)}
              />
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={projectToDelete !== null}
        title="Delete project"
        description={
          projectToDelete
            ? `Are you sure you want to delete "${projectToDelete.title}"? This will remove the project and all of its screenshots permanently.`
            : ""
        }
        confirmLabel="Delete project"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setProjectToDelete(null)}
      />
    </main>
  );
}

function MetricCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
      <p className="text-xs font-medium text-[var(--text-muted)]">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums sm:text-[1.7rem]">
        {value}
      </p>
      {sub && (
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">{sub}</p>
      )}
    </div>
  );
}

function ProjectRow({
  project,
  toggling,
  onOpen,
  onEdit,
  onTogglePublish,
  onDelete,
}: {
  project: Project;
  toggling: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onTogglePublish: () => void;
  onDelete: () => void;
}) {
  const coverMedia = [...(project.media ?? [])].sort(
    (a, b) => a.position - b.position,
  )[0];
  const visibleTech = project.tech.slice(0, 5);
  const extraTechCount = project.tech.length - visibleTech.length;
  const updatedLabel = formatRelativeDate(project.updated_at);

  const [failedImageSrc, setFailedImageSrc] = useState<string | null>(null);
  const coverSrc = coverMedia ? getMediaUrl(coverMedia.path) : null;
  const showCover = Boolean(coverSrc) && failedImageSrc !== coverSrc;

  return (
    <article className="group flex flex-col gap-4 p-4 transition-colors hover:bg-[var(--surface)]/70 sm:flex-row sm:items-start sm:p-5">
      {/* Thumbnail (always rendered for consistent row alignment) */}
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${project.title}`}
        className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] text-left transition-colors hover:border-[var(--border-strong)] sm:w-40"
      >
        {showCover && coverSrc ? (
          <img
            src={coverSrc}
            alt={coverMedia?.alt || `${project.title} preview`}
            loading="lazy"
            onError={() => setFailedImageSrc(coverSrc)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <ProjectThumbnailPlaceholder
            title={project.title}
            tech={project.tech}
            compact
          />
        )}
      </button>

      {/* Main details */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="text-left text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent)]"
          >
            {project.title}
          </button>

          <Badge variant={project.is_published ? "success" : "default"}>
            {project.is_published ? "Published" : "Draft"}
          </Badge>
        </div>

        <p className="mt-1 line-clamp-2 text-sm leading-5 text-[var(--text-secondary)]">
          {project.tagline}
        </p>

        {project.tech.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {visibleTech.map((item) => (
              <span
                key={item}
                className="rounded border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
              >
                {item}
              </span>
            ))}
            {extraTechCount > 0 && (
              <span className="rounded border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                +{extraTechCount}
              </span>
            )}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Eye size={12} />
            {project.view_count} {project.view_count === 1 ? "view" : "views"}
          </span>

          {updatedLabel && <span>Updated {updatedLabel}</span>}

          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              GitHub
              <ExternalLink size={11} />
            </a>
          )}

          {project.demo_url && (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              Demo
              <ExternalLink size={11} />
            </a>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 border-t border-[var(--border)] pt-3 sm:shrink-0 sm:flex-nowrap sm:gap-1.5 sm:border-0 sm:pt-0">
        <Button
          variant="ghost"
          size="sm"
          loading={toggling}
          onClick={onTogglePublish}
          className="flex-1 text-xs sm:flex-initial"
        >
          {project.is_published ? "Unpublish" : "Publish"}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={onEdit}
          aria-label={`Edit ${project.title}`}
          className="flex-1 sm:flex-initial"
        >
          <Pencil size={13} />
          Edit
        </Button>

        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${project.title}`}
          className="inline-flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] text-[var(--text-muted)] transition-colors hover:border-[var(--danger)]/20 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--danger)]/40 sm:h-8 sm:w-8 sm:border-transparent"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </article>
  );
}

function ProfileLink({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
    >
      {label}
      <ExternalLink size={11} className="text-[var(--text-muted)]" />
    </a>
  );
}
