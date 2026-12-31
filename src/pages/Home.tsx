import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthProvider";
import { useTheme } from "../theme/ThemeProvider";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  SITE_URL,
  updatePageMeta,
} from "../utils/seo";

const LIGHT_PREVIEW_SRC = "/images/profile-preview.png";
const DARK_PREVIEW_SRC = "/images/profile-preview-dark.png";

export function Home() {
  const { user } = useAuth();
  const { mode } = useTheme();
  const navigate = useNavigate();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const previewSrc = mode === "dark" ? DARK_PREVIEW_SRC : LIGHT_PREVIEW_SRC;
  const imageMissing = failedSrc === previewSrc;

  useEffect(() => {
    updatePageMeta({
      title: "DevShow — One link for your projects",
      description: DEFAULT_DESCRIPTION,
      canonicalPath: "/",
      ogType: "website",
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt:
        "A public developer profile on DevShow displaying a bio, links, and published projects.",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "DevShow",
        url: `${SITE_URL}/`,
        description: DEFAULT_DESCRIPTION,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Web",
      },
    });
  }, []);

  const ctaLabel = user ? "Open workspace" : "Create your profile";
  const ctaDestination = user ? "/dashboard" : "/register";

  return (
    <main className="landing-editorial min-h-[calc(100vh-3.5rem)]">
      {/* Hero */}
      <section className="mx-auto max-w-5xl px-4 pb-12 pt-9 sm:px-8 sm:pb-20 sm:pt-20 lg:pt-24">
        <header className="max-w-5xl">
          <h1 className="landing-editorial-heading text-balance text-[2rem] leading-[1.12] tracking-[-0.025em] sm:text-[3rem] lg:text-[3.35rem]">
            One link for your projects: screenshots,{" "}
            <span className="whitespace-nowrap">write-ups</span>, demo and code.
          </h1>

          <p className="mt-4 max-w-2xl text-pretty text-[15px] leading-6 text-[var(--ed-secondary)] sm:mt-6 sm:text-[1.0625rem] sm:leading-7">
            DevShow gives each project a single, readable page under your public
            profile so people can see what you built without chasing scattered
            links.
          </p>

          <div className="mt-7 sm:mt-9">
            <button
              type="button"
              onClick={() => navigate(ctaDestination)}
              className="inline-flex h-12 w-full touch-manipulation items-center justify-center rounded-[var(--radius-sm)] bg-[var(--ed-accent)] px-6 text-[15px] font-medium text-[var(--ed-accent-fg)] transition-colors duration-150 hover:bg-[var(--ed-accent-hover)] focus-visible:outline-none sm:h-11 sm:w-auto"
            >
              {ctaLabel}
            </button>
          </div>
        </header>

        {/* Real public profile screenshot */}
        <figure className="mt-10 sm:mt-16">
          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--ed-border)] bg-[var(--ed-surface)]">
            {imageMissing ? (
              <div className="flex aspect-[16/9] w-full flex-col items-center justify-center px-6 py-12 text-center">
                <p className="text-sm font-medium text-[var(--ed-text)]">
                  Public profile screenshot placeholder
                </p>
                <p className="mt-2 max-w-md text-sm leading-6 text-[var(--ed-muted)]">
                  Add a real screenshot at{" "}
                  <code className="rounded border border-[var(--ed-border)] bg-[var(--ed-bg)] px-1.5 py-0.5 font-mono text-[13px] text-[var(--ed-text)]">
                    public{previewSrc}
                  </code>{" "}
                  to display it here.
                </p>
              </div>
            ) : (
              <img
                src={previewSrc}
                alt="A real public developer profile on DevShow displaying a short bio, social links, and published projects."
                onError={() => setFailedSrc(previewSrc)}
                className="block h-auto w-full object-cover"
              />
            )}
          </div>

          <figcaption className="mt-3 text-sm text-[var(--ed-muted)]">
            Example public profile at{" "}
            <span className="font-mono text-[13px] text-[var(--ed-secondary)]">
              /dev/username
            </span>
            .
          </figcaption>
        </figure>
      </section>

      {/* What a profile holds */}
      <section className="border-t border-[var(--ed-border)]">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-20">
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <div>
              <h2 className="landing-editorial-heading text-2xl leading-[1.2] tracking-[-0.02em] sm:text-[2rem]">
                Everything needed to understand a project.
              </h2>
            </div>

            <div className="divide-y divide-[var(--ed-border)] border-y border-[var(--ed-border)]">
              <DetailRow
                title="Public developer profile"
                description="Share your name, bio, GitHub, LinkedIn, website, and published work from one link."
              />
              <DetailRow
                title="Screenshots and galleries"
                description="Upload up to five screenshots per project, arrange their order, and show them in a clean viewer."
              />
              <DetailRow
                title="Write-ups in Markdown"
                description="Explain what you built and how it works with a live preview while you write."
              />
              <DetailRow
                title="Tech stack and links"
                description="List the technologies used and link straight to the source repository and live demo."
              />
              <DetailRow
                title="Drafts until ready"
                description="Keep unfinished work private in your workspace and publish each project when it is ready to share."
              />
            </div>
          </div>
        </div>
      </section>

      {/* Closing invitation */}
      <section className="border-t border-[var(--ed-border)]">
        <div className="mx-auto flex max-w-5xl flex-col items-stretch justify-between gap-6 px-4 py-12 sm:flex-row sm:items-end sm:px-8 sm:py-20">
          <div className="max-w-lg">
            <h2 className="landing-editorial-heading text-2xl leading-[1.2] tracking-[-0.02em] sm:text-[2rem]">
              Ready when you are.
            </h2>
            <p className="mt-2.5 text-[15px] leading-6 text-[var(--ed-secondary)] sm:mt-3">
              Set up your profile, add the projects you want to share, and keep
              one link up to date.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate(ctaDestination)}
            className="inline-flex h-12 w-full shrink-0 touch-manipulation items-center justify-center rounded-[var(--radius-sm)] bg-[var(--ed-accent)] px-6 text-[15px] font-medium text-[var(--ed-accent-fg)] transition-colors duration-150 hover:bg-[var(--ed-accent-hover)] focus-visible:outline-none sm:h-11 sm:w-auto"
          >
            {ctaLabel}
          </button>
        </div>
      </section>
    </main>
  );
}

function DetailRow({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="grid gap-1.5 py-5 sm:grid-cols-[0.42fr_0.58fr] sm:gap-6">
      <h3 className="text-[15px] font-medium text-[var(--ed-text)]">{title}</h3>
      <p className="text-pretty text-[15px] leading-6 text-[var(--ed-secondary)]">
        {description}
      </p>
    </div>
  );
}
