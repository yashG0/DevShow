import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ImagePlus,
  Plus,
  Save,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Input } from "../components/ui/Input";
import { LoadingState } from "../components/ui/LoadingState";
import { MarkdownContent } from "../components/ui/MarkdownContent";
import { Spinner } from "../components/ui/Spinner";
import { Textarea } from "../components/ui/Textarea";
import { useToast } from "../components/ui/Toast";
import { api, getMediaUrl } from "../services/api";
import { getApiErrorMessage } from "../services/errors";
import {
  deleteProjectMedia,
  type Project,
  type ProjectMedia,
  uploadProjectMedia,
} from "../services/projects";
import { isValidOptionalUrl } from "../utils/format";
import { updatePageMeta } from "../utils/seo";

const MARKDOWN_PLACEHOLDER = `# Project Name

A concise overview of what you built and the problem it solves.

## Features

- Key capability one
- Key capability two`;

const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
const MAX_MEDIA_COUNT = 5;

export function ProjectEdit() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [media, setMedia] = useState<ProjectMedia[]>([]);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mediaToDelete, setMediaToDelete] = useState<ProjectMedia | null>(null);
  const [deletingMedia, setDeletingMedia] = useState(false);

  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [techInput, setTechInput] = useState("");
  const [tech, setTech] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [mobilePreview, setMobilePreview] = useState(false);

  const [initialForm, setInitialForm] = useState({
    title: "",
    tagline: "",
    description: "",
    githubUrl: "",
    demoUrl: "",
    tech: [] as string[],
  });

  useEffect(() => {
    async function loadProject() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get<Project>(`/api/projects/${projectId}`);
        const data = response.data;
        const sortedMedia = [...(data.media ?? [])].sort(
          (a, b) => a.position - b.position,
        );

        setProject(data);
        setTitle(data.title);
        setTagline(data.tagline);
        setDescription(data.description_md);
        setGithubUrl(data.github_url ?? "");
        setDemoUrl(data.demo_url ?? "");
        setTech(data.tech);
        setMedia(sortedMedia);
        setInitialForm({
          title: data.title,
          tagline: data.tagline,
          description: data.description_md,
          githubUrl: data.github_url ?? "",
          demoUrl: data.demo_url ?? "",
          tech: data.tech,
        });
        updatePageMeta({
          title: `Edit ${data.title} — DevShow`,
          canonicalPath: `/projects/${data.id}/edit`,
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

  const isDirty =
    title !== initialForm.title ||
    tagline !== initialForm.tagline ||
    description !== initialForm.description ||
    githubUrl !== initialForm.githubUrl ||
    demoUrl !== initialForm.demoUrl ||
    JSON.stringify(tech) !== JSON.stringify(initialForm.tech);

  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function addTech() {
    const parts = techInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (parts.length === 0) return;

    setTech((current) => {
      const next = [...current];
      for (const part of parts) {
        if (!next.includes(part)) {
          next.push(part);
        }
      }
      return next;
    });
    setTechInput("");
  }

  function handleTechKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTech();
    }
  }

  function removeTech(value: string) {
    setTech((current) => current.filter((item) => item !== value));
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !project) return;

    if (file.size > MAX_MEDIA_BYTES) {
      setError("Screenshot must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);
      setError("");

      const uploaded = await uploadProjectMedia(project.id, file, (percent) => {
        setUploadProgress(percent);
      });

      setMedia((current) => [...current, uploaded]);
      showToast({
        variant: "success",
        title: "Screenshot uploaded",
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to upload screenshot."));
    } finally {
      setUploading(false);
      setUploadProgress(0);
      event.target.value = "";
    }
  }

  async function handleConfirmDeleteMedia() {
    if (!project || !mediaToDelete) return;

    try {
      setDeletingMedia(true);
      setError("");

      await deleteProjectMedia(project.id, mediaToDelete.id);
      setMedia((current) =>
        current.filter((item) => item.id !== mediaToDelete.id),
      );
      setMediaToDelete(null);
      showToast({
        variant: "success",
        title: "Screenshot removed",
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to remove screenshot."));
    } finally {
      setDeletingMedia(false);
    }
  }

  async function handleMoveMedia(mediaId: number, direction: "up" | "down") {
    if (!project) return;

    const currentIndex = media.findIndex((item) => item.id === mediaId);
    if (currentIndex === -1) return;

    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= media.length) return;

    const reordered = [...media];
    [reordered[currentIndex], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[currentIndex],
    ];

    const previous = media;
    setMedia(reordered);
    setError("");

    try {
      await api.put(`/api/projects/${project.id}/media/reorder`, {
        media_ids: reordered.map((item) => item.id),
      });
    } catch (err) {
      setMedia(previous);
      setError(getApiErrorMessage(err, "Unable to reorder screenshots."));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Project title is required.");
      return;
    }

    if (!tagline.trim()) {
      setError("A short tagline is required.");
      return;
    }

    if (!description.trim()) {
      setError("Project description is required.");
      return;
    }

    if (!isValidOptionalUrl(githubUrl)) {
      setError("GitHub repository URL must start with http:// or https://.");
      return;
    }

    if (!isValidOptionalUrl(demoUrl)) {
      setError("Live demo URL must start with http:// or https://.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.patch<Project>(`/api/projects/${projectId}`, {
        title: title.trim(),
        tagline: tagline.trim(),
        description_md: description.trim(),
        tech,
        github_url: githubUrl.trim() || null,
        demo_url: demoUrl.trim() || null,
      });

      setProject(response.data);
      setInitialForm({
        title: response.data.title,
        tagline: response.data.tagline,
        description: response.data.description_md,
        githubUrl: response.data.github_url ?? "",
        demoUrl: response.data.demo_url ?? "",
        tech: response.data.tech,
      });

      showToast({
        variant: "success",
        title: "Changes saved",
        message: `${response.data.title} has been updated.`,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to save your project."));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading project editor..." />;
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
          className="mt-8 rounded-[var(--radius-lg)] border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3.5 text-sm text-[var(--danger)]"
        >
          {error || "Project not found."}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-10 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(`/projects/${project.id}`)}
        className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={15} />
        Back to project
      </button>

      {/* Edit form */}
      <form onSubmit={handleSubmit} className="mt-6">
        <header className="flex flex-col gap-5 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
                Edit project
              </p>
              <Badge variant={project.is_published ? "success" : "default"}>
                {project.is_published ? "Published" : "Draft"}
              </Badge>
              {isDirty && (
                <Badge variant="warning">Unsaved changes</Badge>
              )}
            </div>

            <h1 className="mt-2 truncate text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              {project.title}
            </h1>

            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Update project details, tech stack, links, and screenshots.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/projects/${project.id}`)}
            >
              View
            </Button>

            <Button
              type="submit"
              size="sm"
              loading={saving}
              disabled={!isDirty}
            >
              {!saving && <Save size={14} />}
              {isDirty ? "Save changes" : "Saved"}
            </Button>
          </div>
        </header>

        {/* Project details */}
        <section className="mt-8">
          <SectionHeading
            number="01"
            title="Project details"
            description="The core information visitors see first."
          />

          <div className="mt-5 space-y-5">
            <Input
              label="Project name"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={150}
              required
            />

            <Input
              label="Short tagline"
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              hint="One clear sentence shown on your profile card."
              maxLength={255}
              required
            />

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label className="text-[13px] font-medium text-[var(--text-primary)]">
                  Detailed description
                </label>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  Markdown supported
                </span>
              </div>

              <div
                className="mb-3 grid grid-cols-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-0.5 lg:hidden"
                role="tablist"
                aria-label="Description editor"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!mobilePreview}
                  onClick={() => setMobilePreview(false)}
                  className={`min-h-10 rounded-[calc(var(--radius-md)-2px)] px-3 py-2 text-xs font-medium transition-colors ${
                    !mobilePreview
                      ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Write
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={mobilePreview}
                  onClick={() => setMobilePreview(true)}
                  className={`min-h-10 rounded-[calc(var(--radius-md)-2px)] px-3 py-2 text-xs font-medium transition-colors ${
                    mobilePreview
                      ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Preview
                </button>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className={mobilePreview ? "hidden lg:block" : "block"}>
                  <Textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder={MARKDOWN_PLACEHOLDER}
                    rows={12}
                    className="h-[260px] resize-none font-mono text-base leading-6 sm:h-[380px] sm:text-[13px]"
                  />
                </div>

                <div className={mobilePreview ? "block" : "hidden lg:block"}>
                  <div className="h-[260px] overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:h-[380px] sm:p-5">
                    <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      Live preview
                    </p>

                    {description.trim() ? (
                      <MarkdownContent content={description} />
                    ) : (
                      <p className="text-sm text-[var(--text-muted)]">
                        Your Markdown preview will appear here.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="my-10 border-t border-[var(--border)]" />

        {/* Technology */}
        <section>
          <SectionHeading
            number="02"
            title="Technologies"
            description="Languages, frameworks, and tools behind this project."
          />

          <div className="mt-5">
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  label="Add technology"
                  optional
                  value={techInput}
                  onChange={(event) => setTechInput(event.target.value)}
                  onKeyDown={handleTechKeyDown}
                  placeholder="Python, React, PostgreSQL..."
                />
              </div>

              <Button
                type="button"
                variant="secondary"
                onClick={addTech}
                className="h-11 shrink-0 sm:h-10"
              >
                <Plus size={15} />
                Add
              </Button>
            </div>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              Press Enter or comma to add multiple tags.
            </p>

            {tech.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {tech.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-xs text-[var(--text-secondary)]"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => removeTech(item)}
                      aria-label={`Remove ${item}`}
                      className="rounded-full p-0.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        <div className="my-10 border-t border-[var(--border)]" />

        {/* Links */}
        <section>
          <SectionHeading
            number="03"
            title="Links"
            description="Connect visitors to your source repository and live deployment."
          />

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Input
              label="GitHub repository"
              optional
              type="url"
              value={githubUrl}
              onChange={(event) => setGithubUrl(event.target.value)}
              placeholder="https://github.com/username/project"
            />

            <Input
              label="Live demo"
              optional
              type="url"
              value={demoUrl}
              onChange={(event) => setDemoUrl(event.target.value)}
              placeholder="https://example.com"
            />
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mt-7 rounded-[var(--radius-md)] border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
          >
            {error}
          </div>
        )}

        {/* Bottom save bar */}
        <div className="mt-8 flex flex-col-reverse gap-2.5 border-t border-[var(--border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--text-muted)]">
            {isDirty
              ? "You have unsaved changes."
              : "All project details are saved."}
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate(`/projects/${project.id}`)}
            >
              Cancel
            </Button>

            <Button type="submit" loading={saving} disabled={!isDirty}>
              {!saving && <Save size={15} />}
              {isDirty ? "Save changes" : "Saved"}
            </Button>
          </div>
        </div>
      </form>

      {/* Screenshots */}
      <section className="mt-12 border-t border-[var(--border)] pt-10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex gap-3.5">
            <span className="pt-0.5 font-mono text-xs text-[var(--text-muted)]">
              04
            </span>
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                <ImagePlus size={16} className="text-[var(--accent)]" />
                Screenshots
              </h2>
              <p className="mt-1 max-w-xl text-sm text-[var(--text-secondary)]">
                The first screenshot is used as your project's cover image.
                Reorder with the arrows below.
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-muted)]">
            {media.length} / {MAX_MEDIA_COUNT}
          </span>
        </div>

        {media.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {media.map((item, index) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-[var(--surface)]">
                  <img
                    src={getMediaUrl(item.path)}
                    alt={item.alt || `${project.title} screenshot ${index + 1}`}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />

                  <span className="absolute left-2.5 top-2.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-elevated)]/92 px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)] backdrop-blur-sm">
                    {index === 0 ? "Cover" : `#${index + 1}`}
                  </span>

                  <button
                    type="button"
                    onClick={() => setMediaToDelete(item)}
                    aria-label={`Remove screenshot ${index + 1}`}
                    className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--danger)]/25 bg-[var(--surface-elevated)]/95 px-2 py-1 text-[11px] font-medium text-[var(--danger)] backdrop-blur-sm transition-colors hover:bg-[var(--danger-soft)]"
                  >
                    <Trash2 size={12} />
                    Remove
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] px-3.5 py-2.5">
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    Screenshot {index + 1}
                  </p>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveMedia(item.id, "up")}
                      disabled={index === 0}
                      aria-label={`Move screenshot ${index + 1} up`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowUp size={13} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMoveMedia(item.id, "down")}
                      disabled={index === media.length - 1}
                      aria-label={`Move screenshot ${index + 1} down`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowDown size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {media.length < MAX_MEDIA_COUNT ? (
          <label
            className={[
              "mt-5 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/60 px-6 py-8 text-center transition-colors hover:border-[var(--accent)]/60 hover:bg-[var(--surface)]",
              uploading ? "pointer-events-none" : "",
            ].join(" ")}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-elevated)]">
              {uploading ? (
                <Spinner size="sm" />
              ) : (
                <UploadCloud size={18} className="text-[var(--accent)]" />
              )}
            </div>

            <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
              {uploading
                ? uploadProgress > 0
                  ? `Uploading screenshot... ${uploadProgress}%`
                  : "Uploading screenshot..."
                : "Click to upload a screenshot"}
            </p>

            <p className="mt-1 text-xs text-[var(--text-muted)]">
              PNG, JPEG, or WebP · max 5 MB each
            </p>

            {uploading && (
              <div className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-150"
                  style={{ width: `${Math.max(uploadProgress, 8)}%` }}
                />
              </div>
            )}

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={uploading}
              onChange={handleUpload}
            />
          </label>
        ) : (
          <div className="mt-5 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 text-center text-xs text-[var(--text-muted)]">
            Maximum of {MAX_MEDIA_COUNT} screenshots reached. Remove one to
            upload another.
          </div>
        )}
      </section>

      <ConfirmDialog
        open={mediaToDelete !== null}
        title="Remove screenshot"
        description="This screenshot will be permanently removed from your project gallery."
        confirmLabel="Remove screenshot"
        loading={deletingMedia}
        onConfirm={handleConfirmDeleteMedia}
        onCancel={() => setMediaToDelete(null)}
      />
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
