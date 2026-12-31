import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Copy,
  Eye,
  FileText,
  FolderGit2,
  Globe,
  Images,
  Layers,
  Link2,
  Palette,
  ToggleRight,
} from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { Button } from "../components/ui/Button";

const features = [
  {
    icon: Globe,
    title: "Personal developer profile",
    description:
      "A clean public page at /dev/yourname with your bio, GitHub, LinkedIn, website, and published work.",
  },
  {
    icon: FileText,
    title: "Markdown project write-ups",
    description:
      "Document what you built, design trade-offs, and key features with a live side-by-side editor and preview.",
  },
  {
    icon: Images,
    title: "Screenshot gallery",
    description:
      "Upload up to 5 screenshots per project, reorder them anytime, and present them in a clean image viewer.",
  },
  {
    icon: Layers,
    title: "Tech stack & direct links",
    description:
      "Tag the tools behind each build and surface both source repository and live demo links clearly.",
  },
  {
    icon: ToggleRight,
    title: "Draft and publish control",
    description:
      "Work on projects privately as drafts and flip them live only when the description and visuals are ready.",
  },
  {
    icon: Palette,
    title: "Light & dark themes",
    description:
      "Ten restrained light and dark palettes built in, alongside a simple view counter for every published project.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your workspace",
    description:
      "Register your username, write a short introduction, and connect your GitHub, LinkedIn, or personal site.",
    preview: "profile" as const,
  },
  {
    number: "02",
    title: "Add your projects and media",
    description:
      "Write your project overview in Markdown, add your tech stack and links, and attach screenshots.",
    preview: "project" as const,
  },
  {
    number: "03",
    title: "Share your public profile",
    description:
      "Publish finished projects and share one memorable link in your resume, GitHub bio, or applications.",
    preview: "link" as const,
  },
];

export function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "DevShow — Your work deserves a better showcase";
  }, []);

  function scrollToHowItWorks() {
    document
      .getElementById("how-it-works")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  const previewName = user?.display_name || "Alex Rivera";
  const previewUsername = user?.username || "alexrivera";
  const previewInitial = previewName.charAt(0).toUpperCase();

  return (
    <main>
      {/* Hero */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
            {/* Hero copy */}
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                Developer portfolio & showcase
              </div>

              <h1 className="mt-5 text-3xl font-semibold leading-[1.1] tracking-[-0.038em] text-[var(--text-primary)] sm:text-5xl lg:text-[3.35rem]">
                Your work deserves a better showcase.
              </h1>

              <p className="mt-5 max-w-lg text-[15px] leading-7 text-[var(--text-secondary)] sm:text-base">
                {user ? (
                  <>
                    Welcome back,{" "}
                    <span className="font-medium text-[var(--text-primary)]">
                      {user.display_name}
                    </span>
                    . Manage your projects, refine screenshots, and keep your
                    public portfolio up to date from one place.
                  </>
                ) : (
                  "Build your developer portfolio, organize your projects, and share everything through one simple link."
                )}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                {user ? (
                  <>
                    <Button size="lg" onClick={() => navigate("/dashboard")}>
                      Open workspace
                      <ArrowUpRight size={16} />
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={() => navigate(`/dev/${user.username}`)}
                    >
                      View public profile
                    </Button>
                  </>
                ) : (
                  <>
                    <Button size="lg" onClick={() => navigate("/register")}>
                      Create your workspace
                      <ArrowRight size={16} />
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={scrollToHowItWorks}
                    >
                      Explore how it works
                    </Button>
                  </>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Code2 size={13} />
                  Markdown write-ups
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Images size={13} />
                  Screenshot galleries
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Link2 size={13} />
                  Clean public URLs
                </span>
              </div>
            </div>

            {/* Realistic product preview */}
            <div className="relative">
              <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[var(--shadow-md)]">
                {/* Browser chrome */}
                <div className="flex h-10 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-3.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                  </div>

                  <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                    <Globe size={11} className="shrink-0" />
                    <span className="truncate">
                      devshow/dev/{previewUsername}
                    </span>
                  </div>

                  <span className="hidden items-center gap-1 font-mono text-[10px] text-[var(--text-muted)] sm:inline-flex">
                    <Copy size={11} />
                    Copy
                  </span>
                </div>

                {/* Mocked public profile content */}
                <div className="p-5 sm:p-6">
                  {/* Profile header */}
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-5">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent)] text-sm font-semibold text-[var(--accent-foreground)]">
                        {previewInitial}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {previewName}
                        </p>
                        <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                          @{previewUsername}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                      {user ? "Your link" : "Preview"}
                    </span>
                  </div>

                  {/* Bio */}
                  <p className="mt-4 text-xs leading-5 text-[var(--text-secondary)]">
                    {user?.bio?.split("\n")[0] ||
                      "Backend and full-stack developer building reliable APIs, developer tools, and clean web interfaces."}
                  </p>

                  {/* Sample project cards with visual thumbnails */}
                  <div className="mt-5">
                    <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <FolderGit2 size={12} />
                        Selected work
                      </span>
                      <span>2 projects</span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <PreviewCard
                        title="StatusPage API"
                        description="Uptime checks and incident history with clean public status pages."
                        tech={["FastAPI", "PostgreSQL"]}
                        views="142"
                        variant="metrics"
                      />

                      <PreviewCard
                        title="QueryLens"
                        description="Visual SQL query plan inspector for debugging slow indexes."
                        tech={["React", "TypeScript"]}
                        views="96"
                        variant="editor"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem & value explanation */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]/55">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent)]">
                Why DevShow
              </p>

              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                Repositories show the code. DevShow shows the full project.
              </h2>

              <p className="mt-4 max-w-lg text-[15px] leading-7 text-[var(--text-secondary)]">
                Most developers keep projects scattered across GitHub repos,
                hosted demos, folders of screenshots, and readme notes. DevShow
                brings them together into one organized showcase that recruiters
                and collaborators can actually read in seconds.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--background)] p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  Scattered across tabs
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
                  <li className="flex items-center gap-2 font-mono text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
                    github.com/you/repo-v2
                  </li>
                  <li className="flex items-center gap-2 font-mono text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
                    demo-app-final.vercel.app
                  </li>
                  <li className="flex items-center gap-2 font-mono text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
                    screenshots/final_v3.png
                  </li>
                  <li className="flex items-center gap-2 font-mono text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
                    README notes buried in folders
                  </li>
                </ul>
              </div>

              <div className="rounded-[var(--radius-lg)] border border-[var(--accent)]/30 bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-xs)]">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--accent)]">
                  One organized link
                </p>
                <p className="mt-3 font-mono text-xs font-medium text-[var(--text-primary)]">
                  /dev/yourname
                </p>
                <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                  <li className="flex items-center gap-2 text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                    Profile bio and social links
                  </li>
                  <li className="flex items-center gap-2 text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                    Ordered screenshot galleries
                  </li>
                  <li className="flex items-center gap-2 text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                    Stack tags, repo & demo links
                  </li>
                  <li className="flex items-center gap-2 text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                    Readable project descriptions
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-16 border-b border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent)]">
              How it works
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              From workspace to shareable portfolio in three steps.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.number}
                className="flex flex-col rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-5"
              >
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {step.number}
                </span>

                <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
                  {step.title}
                </h3>

                <p className="mt-2 flex-1 text-sm leading-6 text-[var(--text-secondary)]">
                  {step.description}
                </p>

                <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-[11px] text-[var(--text-secondary)]">
                  {step.preview === "profile" && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="h-5 w-5 rounded bg-[var(--accent)]" />
                        <span className="text-[var(--text-primary)]">
                          @yourname
                        </span>
                      </div>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        github · linkedin · website
                      </p>
                    </div>
                  )}

                  {step.preview === "project" && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--text-primary)]">
                          README.md
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          5 shots
                        </span>
                      </div>
                      <div className="flex gap-1.5">
                        <span className="rounded border border-[var(--border)] bg-[var(--background)] px-1.5 py-0.5 text-[10px]">
                          React
                        </span>
                        <span className="rounded border border-[var(--border)] bg-[var(--background)] px-1.5 py-0.5 text-[10px]">
                          FastAPI
                        </span>
                      </div>
                    </div>
                  )}

                  {step.preview === "link" && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[var(--text-primary)]">
                        /dev/yourname
                      </span>
                      <span className="shrink-0 rounded bg-[var(--success-soft)] px-1.5 py-0.5 text-[10px] text-[var(--success)]">
                        live
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent)]">
              Capabilities
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              Everything you need to present your projects clearly.
            </h2>
          </div>

          <div className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title}>
                  <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                    <Icon size={17} strokeWidth={1.85} />
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-[var(--text-primary)]">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section>
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-10 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                Give your projects a place to be seen.
              </h2>
              <p className="mt-2.5 text-sm leading-6 text-[var(--text-secondary)] sm:text-[15px]">
                Set up your profile in minutes and start sharing work with
                context, screenshots, and clean links.
              </p>
            </div>

            <div className="shrink-0">
              <Button
                size="lg"
                onClick={() => navigate(user ? "/dashboard" : "/register")}
              >
                {user ? "Open workspace" : "Create your DevShow"}
                <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function PreviewCard({
  title,
  description,
  tech,
  views,
  variant,
}: {
  title: string;
  description: string;
  tech: string[];
  views: string;
  variant: "metrics" | "editor";
}) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)]">
      {/* Subtle UI wireframe thumbnail */}
      <div
        aria-hidden="true"
        className="flex aspect-[16/9] items-center justify-center border-b border-[var(--border)] bg-[var(--surface)] p-3"
      >
        {variant === "metrics" ? (
          <div className="w-full space-y-2 rounded border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5">
            <div className="flex items-center justify-between">
              <div className="h-1.5 w-14 rounded-full bg-[var(--border-strong)]" />
              <div className="h-1.5 w-6 rounded-full bg-[var(--success)]/70" />
            </div>
            <div className="grid grid-cols-10 items-end gap-1 pt-1">
              {[50, 75, 65, 90, 82, 96, 88, 70, 92, 100].map((height, idx) => (
                <span
                  key={idx}
                  className="rounded-sm bg-[var(--accent)]/60"
                  style={{ height: `${Math.round(height * 0.24)}px` }}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full space-y-1.5 rounded border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 font-mono text-[8px]">
            <div className="flex gap-1.5">
              <span className="h-1.5 w-8 rounded-full bg-[var(--accent)]/65" />
              <span className="h-1.5 w-12 rounded-full bg-[var(--border-strong)]" />
            </div>
            <div className="flex gap-1.5 pl-3">
              <span className="h-1.5 w-14 rounded-full bg-[var(--border)]" />
              <span className="h-1.5 w-7 rounded-full bg-[var(--accent)]/35" />
            </div>
            <div className="flex gap-1.5 pl-3">
              <span className="h-1.5 w-10 rounded-full bg-[var(--border-strong)]" />
              <span className="h-1.5 w-9 rounded-full bg-[var(--border)]" />
            </div>
            <div className="flex gap-1.5">
              <span className="h-1.5 w-12 rounded-full bg-[var(--success)]/50" />
            </div>
          </div>
        )}
      </div>

      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
            {title}
          </p>
          <ArrowUpRight
            size={12}
            className="mt-0.5 shrink-0 text-[var(--text-muted)]"
          />
        </div>

        <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-[var(--text-secondary)]">
          {description}
        </p>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            {tech.map((item) => (
              <span
                key={item}
                className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--text-secondary)]"
              >
                {item}
              </span>
            ))}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[9px] text-[var(--text-muted)]">
            <Eye size={10} />
            {views}
          </span>
        </div>
      </div>
    </div>
  );
}
