import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Code2,
  ExternalLink,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { LoadingState } from "../components/ui/LoadingState";
import { MarkdownContent } from "../components/ui/MarkdownContent";
import { useToast } from "../components/ui/Toast";
import { api, getMediaUrl } from "../services/api";
import { getApiErrorMessage } from "../services/errors";
import { toggleProjectPublish, type Project } from "../services/projects";
import { formatShortDate, getGitHubRepoName } from "../utils/format";
import { updatePageMeta } from "../utils/seo";

export function ProjectDetail() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);

  useEffect(() => {
    async function loadProject() {
      try {
        setLoading(true);
        setError("");
        setSelectedMediaIndex(0);

        const response = await api.get<Project>(`/api/projects/${projectId}`);
        setProject(response.data);
        updatePageMeta({
          title: `${response.data.title} — DevShow`,
          canonicalPath: `/projects/${response.data.id}`,
          noindex: true,
        });
      } catch (err) {
        setError(getApiErrorMessage(err, "Unable to load this project."));
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [projectId]);

  async function handlePublishToggle() {
    if (!project) return;

    try {
      setPublishing(true);
      setError("");

      const updatedProject = await toggleProjectPublish(project.id);
      setProject(updatedProject);
      showToast({
        variant: "success",
        title: updatedProject.is_published
          ? "Project published"
          : "Moved to drafts",
        message: updatedProject.is_published
          ? "It is now visible on your public profile."
          : "It is hidden from your public profile.",
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to update project status."));
    } finally {
      setPublishing(false);
    }
  }

  async function handleConfirmDelete() {
    if (!project) return;

    try {
      setDeleting(true);
      await api.delete(`/api/projects/${project.id}`);
      showToast({
        variant: "success",
        title: "Project deleted",
        message: `"${project.title}" has been removed.`,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to delete this project."));
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading project..." />;
  }

  if (!project) {
    return (
      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={15} />
          Back to workspace
        </button>

        <div
          role="alert"
          className="mt-8 rounded-[var(--radius-lg)] border border-[var(--danger)]/25 bg-[var(--danger-soft)] p-5 text-sm text-[var(--danger)]"
        >
          {error || "Project not found."}
        </div>
      </main>
    );
  }

  const sortedMedia = [...(project.media ?? [])].sort(
    (a, b) => a.position - b.position,
  );
  const selectedMedia = sortedMedia[selectedMediaIndex];
  const publicUrl =
    project.is_published && user?.username
      ? `/dev/${user.username}/${project.slug}`
      : null;

  return (
    <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-10 lg:px-8">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={15} />
        Back to workspace
      </button>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-[var(--radius-md)] border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {/* Header */}
      <header className="mt-6 border-b border-[var(--border)] pb-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={project.is_published ? "success" : "default"}>
                {project.is_published ? "Published" : "Draft"}
              </Badge>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                /{project.slug}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-4xl">
              {project.title}
            </h1>

            <p className="mt-2.5 max-w-2xl text-base leading-7 text-[var(--text-secondary)]">
              {project.tagline}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Eye size={13} />
                {project.view_count}{" "}
                {project.view_count === 1 ? "view" : "views"}
              </span>

              {project.updated_at && (
                <span>Updated {formatShortDate(project.updated_at)}</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:shrink-0">
            {publicUrl && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(publicUrl)}
                className="col-span-2 border border-[var(--border)] sm:col-span-1 sm:border-transparent"
              >
                Live page
                <ArrowUpRight size={14} />
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={handlePublishToggle}
              loading={publishing}
            >
              {project.is_published ? "Unpublish" : "Publish"}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/projects/${project.id}/edit`)}
            >
              <Pencil size={14} />
              Edit
            </Button>

            <Button
              variant="dangerGhost"
              size="sm"
              onClick={() => setConfirmDeleteOpen(true)}
              className="col-span-2 sm:col-span-1"
            >
              <Trash2 size={14} />
              Delete
            </Button>
          </div>
        </div>
      </header>

      {/* Screenshots */}
      {sortedMedia.length > 0 && (
        <section className="pt-7">
          <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)]">
            <div className="relative flex aspect-[16/9] items-center justify-center p-2 sm:p-4">
              <img
                src={getMediaUrl(selectedMedia.path)}
                alt={selectedMedia.alt ?? project.title}
                className="max-h-full w-full rounded-[var(--radius-md)] object-contain"
              />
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

      {/* Body + metadata */}
      <section className="grid gap-10 py-9 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
        <article className="min-w-0">
          <MarkdownContent content={project.description_md} />
        </article>

        <aside className="space-y-7">
          {project.tech.length > 0 && (
            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Built with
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
            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Links
              </h2>

              <div className="mt-3 space-y-2">
                {project.github_url && (
                  <ProjectLink
                    label="GitHub"
                    detail={getGitHubRepoName(project.github_url)}
                    href={project.github_url}
                    icon={<Code2 size={15} />}
                  />
                )}

                {project.demo_url && (
                  <ProjectLink
                    label="Live demo"
                    href={project.demo_url}
                    icon={<ExternalLink size={15} />}
                  />
                )}
              </div>
            </div>
          )}
        </aside>
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete project"
        description={`Are you sure you want to delete "${project.title}"? This will remove the project and all of its screenshots permanently.`}
        confirmLabel="Delete project"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </main>
  );
}

function ProjectLink({
  label,
  detail,
  href,
  icon,
}: {
  label: string;
  detail?: string;
  href: string;
  icon: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface)]"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="shrink-0 text-[var(--text-muted)]">{icon}</span>
        <span className="min-w-0">
          <span className="block text-[13px] font-medium text-[var(--text-primary)]">
            {label}
          </span>
          {detail && (
            <span className="block truncate font-mono text-[11px] text-[var(--text-muted)]">
              {detail}
            </span>
          )}
        </span>
      </span>

      <ExternalLink size={13} className="shrink-0 text-[var(--text-muted)]" />
    </a>
  );
}
