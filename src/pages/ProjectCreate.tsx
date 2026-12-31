import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowLeft, ImagePlus, Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { MarkdownContent } from "../components/ui/MarkdownContent";
import { Textarea } from "../components/ui/Textarea";
import { useToast } from "../components/ui/Toast";
import { api } from "../services/api";
import { getApiErrorMessage } from "../services/errors";
import type { Project } from "../services/projects";
import { isValidOptionalUrl } from "../utils/format";
import { updatePageMeta } from "../utils/seo";

const MARKDOWN_PLACEHOLDER = `# Project Name

A concise overview of what you built and the problem it solves.

## Features

- Key capability one
- Key capability two
- REST API and clean deployment`;

export function ProjectCreate() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [techInput, setTechInput] = useState("");
  const [tech, setTech] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mobilePreview, setMobilePreview] = useState(false);

  const isDirty = Boolean(
    title || tagline || description || githubUrl || demoUrl || tech.length > 0,
  );

  useEffect(() => {
    updatePageMeta({
      title: "New project — DevShow",
      canonicalPath: "/projects/new",
      noindex: true,
    });
  }, []);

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

  function removeTech(value: string) {
    setTech((current) => current.filter((item) => item !== value));
  }

  function handleTechKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTech();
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
      setLoading(true);

      const response = await api.post<Project>("/api/projects", {
        title: title.trim(),
        tagline: tagline.trim(),
        description_md: description.trim(),
        tech,
        github_url: githubUrl.trim() || null,
        demo_url: demoUrl.trim() || null,
      });

      const createdId = response.data?.id;

      showToast({
        variant: "success",
        title: "Project created",
        message: createdId
          ? "Saved as a draft. You can upload screenshots now."
          : "Your project is now in your workspace.",
      });

      if (createdId) {
        navigate(`/projects/${createdId}/edit`, { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create your project."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-10 lg:px-8">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={15} />
        Back to workspace
      </button>

      <header className="mt-6 border-b border-[var(--border)] pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
          New project
        </p>

        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
          Add a project to your showcase
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
          New projects start as drafts so you can add screenshots and polish the
          details before publishing.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="mt-8 space-y-10">
        {/* Details */}
        <section>
          <SectionHeading
            number="01"
            title="Project details"
            description="Title, summary, and full Markdown description."
          />

          <div className="mt-5 space-y-5">
            <Input
              label="Project name"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="StatusPage API"
              maxLength={150}
              required
            />

            <Input
              label="Short tagline"
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              placeholder="Uptime monitoring and public status page service"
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

              {/* Mobile edit/preview tabs */}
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
                    className="h-[260px] resize-none font-mono text-base leading-6 sm:h-[360px] sm:text-[13px]"
                  />
                </div>

                <div className={mobilePreview ? "block" : "hidden lg:block"}>
                  <div className="h-[260px] overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:h-[360px] sm:p-5">
                    <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      Live preview
                    </p>

                    {description.trim() ? (
                      <MarkdownContent content={description} />
                    ) : (
                      <p className="text-sm text-[var(--text-muted)]">
                        Your formatted description will appear here as you type.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="border-t border-[var(--border)]" />

        {/* Technology */}
        <section>
          <SectionHeading
            number="02"
            title="Technologies"
            description="Add languages, frameworks, and tools used in this project."
          />

          <div className="mt-5">
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  label="Tech stack"
                  optional
                  value={techInput}
                  onChange={(event) => setTechInput(event.target.value)}
                  onKeyDown={handleTechKeyDown}
                  placeholder="TypeScript, React, FastAPI..."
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
                      className="rounded-full p-0.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                      aria-label={`Remove ${item}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        <div className="border-t border-[var(--border)]" />

        {/* Links */}
        <section>
          <SectionHeading
            number="03"
            title="Links"
            description="Connect visitors to the repository and live deployment."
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

        {/* Note about screenshots */}
        <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-xs leading-5 text-[var(--text-secondary)]">
          <ImagePlus
            size={16}
            className="mt-0.5 shrink-0 text-[var(--accent)]"
          />
          <p>
            <span className="font-medium text-[var(--text-primary)]">
              Next step — Screenshots:
            </span>{" "}
            After creating this project, you'll be taken straight to the editor
            where you can upload and reorder up to 5 screenshots (PNG, JPEG, or
            WebP).
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 border-t border-[var(--border)] pt-6 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate("/dashboard")}
          >
            Cancel
          </Button>

          <Button type="submit" loading={loading}>
            Create project
          </Button>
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
