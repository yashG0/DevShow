const SITE_URL = "https://devshow.yashgaurkar.me";
const API_BASE_URL = (
  process.env.VITE_API_URL || "https://api.devshow.yashgaurkar.me"
).replace(/\/+$/, "");

const DEFAULT_TITLE = "DevShow — One link for your projects";
const DEFAULT_DESCRIPTION =
  "One link for your projects: screenshots, write-ups, demo and code. Build a clean developer profile and share your work with DevShow.";
const DEFAULT_IMAGE = `${SITE_URL}/images/profile-preview.png`;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toAbsoluteMediaUrl(path) {
  if (!path || typeof path !== "string") {
    return null;
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;
}

function guessImageType(url) {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "image/jpeg";
  if (clean.endsWith(".webp")) return "image/webp";
  return null;
}

function truncateText(text, max = 160) {
  const clean = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= max) {
    return clean;
  }
  const sliced = clean.slice(0, max - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).replace(/[,;:\-–—]+$/, "").trimEnd()}…`;
}

function getSortedCover(mediaList) {
  if (!Array.isArray(mediaList) || mediaList.length === 0) {
    return null;
  }
  const sorted = [...mediaList].sort(
    (a, b) => (a?.position ?? 0) - (b?.position ?? 0),
  );
  return sorted[0]?.path ? toAbsoluteMediaUrl(sorted[0].path) : null;
}

function buildMetaHead({
  title,
  description,
  url,
  image,
  imageAlt,
  ogType = "website",
  robots = "index, follow",
  jsonLd = null,
}) {
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeUrl = escapeHtml(url);
  const safeImage = escapeHtml(image || DEFAULT_IMAGE);
  const safeAlt = escapeHtml(imageAlt || title);
  const imageType = guessImageType(image || DEFAULT_IMAGE);

  const jsonLdTag = jsonLd
    ? `<script type="application/ld+json" id="devshow-json-ld">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`
    : "";

  return [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDesc}" />`,
    `<meta name="robots" content="${escapeHtml(robots)}" />`,
    `<link rel="canonical" href="${safeUrl}" />`,
    `<meta property="og:site_name" content="DevShow" />`,
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
    `<meta property="og:image" content="${safeImage}" />`,
    `<meta property="og:image:secure_url" content="${safeImage}" />`,
    imageType ? `<meta property="og:image:type" content="${imageType}" />` : "",
    `<meta property="og:image:alt" content="${safeAlt}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
    `<meta name="twitter:image" content="${safeImage}" />`,
    `<meta name="twitter:image:alt" content="${safeAlt}" />`,
    `<meta name="twitter:url" content="${safeUrl}" />`,
    jsonLdTag,
  ]
    .filter(Boolean)
    .join("\n  ");
}

function injectIntoSpaHtml(templateHtml, metaOptions) {
  // Remove static default SEO tags so crawlers always read our dynamic tags first (and only once).
  const cleaned = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<link[^>]*rel=["']canonical["'][^>]*>/gi, "")
    .replace(/<meta[^>]*name=["'](?:description|robots)["'][^>]*>/gi, "")
    .replace(/<meta[^>]*property=["']og:[^"']*["'][^>]*>/gi, "")
    .replace(/<meta[^>]*name=["']twitter:[^"']*["'][^>]*>/gi, "")
    .replace(
      /<script[^>]*id=["']devshow-json-ld["'][^>]*>[\s\S]*?<\/script>/gi,
      "",
    );

  const metaHead = buildMetaHead(metaOptions);
  return cleaned.replace("</head>", `  ${metaHead}\n</head>`);
}

function renderFallbackHtml(metaOptions) {
  const safeUrl = escapeHtml(metaOptions.url);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="${SITE_URL}/devshow-favicon.svg" />
  ${buildMetaHead(metaOptions)}
</head>
<body>
  <main>
    <h1>${escapeHtml(metaOptions.title)}</h1>
    <p>${escapeHtml(metaOptions.description)}</p>
    <p><a href="${safeUrl}">Open on DevShow</a></p>
  </main>
</body>
</html>`;
}

async function fetchWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchPublicProfile(username) {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/api/public/dev/${encodeURIComponent(username)}`,
      6500,
    );

    if (response.status === 404) {
      return { notFound: true, data: null };
    }

    if (!response.ok) {
      return { notFound: false, data: null };
    }

    const data = await response.json();
    return { notFound: false, data };
  } catch {
    return { notFound: false, data: null };
  }
}

async function fetchSpaTemplate() {
  try {
    const response = await fetchWithTimeout(`${SITE_URL}/index.html`, 4000);
    if (!response.ok) {
      return null;
    }
    return await response.text();
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const rawUsername = Array.isArray(req.query?.username)
    ? req.query.username[0]
    : req.query?.username;
  const rawSlug = Array.isArray(req.query?.slug)
    ? req.query.slug[0]
    : req.query?.slug;

  const username = typeof rawUsername === "string" ? rawUsername.trim() : "";
  const slug = typeof rawSlug === "string" ? rawSlug.trim() : "";

  res.setHeader("Content-Type", "text/html; charset=utf-8");

  // Always fetch the live SPA template alongside the profile list endpoint
  // (using the list endpoint ensures link previews NEVER inflate project view_count).
  const [templateHtml, profileResult] = await Promise.all([
    fetchSpaTemplate(),
    username ? fetchPublicProfile(username) : Promise.resolve({ notFound: false, data: null }),
  ]);

  const sendPage = (status, metaOptions) => {
    const html = templateHtml
      ? injectIntoSpaHtml(templateHtml, metaOptions)
      : renderFallbackHtml(metaOptions);
    return res.status(status).send(html);
  };

  if (!username) {
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=600, stale-while-revalidate=1200",
    );
    return sendPage(200, {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      url: `${SITE_URL}/`,
      image: DEFAULT_IMAGE,
      imageAlt:
        "A public developer profile on DevShow displaying a bio, links, and published projects.",
    });
  }

  const { notFound, data: profile } = profileResult;
  const fallbackUrl = slug
    ? `${SITE_URL}/dev/${encodeURIComponent(username)}/${encodeURIComponent(slug)}`
    : `${SITE_URL}/dev/${encodeURIComponent(username)}`;

  if (notFound) {
    res.setHeader("Cache-Control", "public, s-maxage=60");
    return sendPage(404, {
      title: slug ? "Project not found — DevShow" : "Profile not found — DevShow",
      description: slug
        ? "This project could not be found on DevShow."
        : "This developer profile could not be found on DevShow.",
      url: fallbackUrl,
      image: DEFAULT_IMAGE,
      robots: "noindex, nofollow",
    });
  }

  if (!profile) {
    res.setHeader("Cache-Control", "public, s-maxage=30");
    return sendPage(200, {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      url: fallbackUrl,
      image: DEFAULT_IMAGE,
    });
  }

  const projects = Array.isArray(profile.projects) ? profile.projects : [];

  // Project share preview: /dev/:username/:slug
  if (slug) {
    const project = projects.find((item) => item?.slug === slug);

    if (!project) {
      res.setHeader("Cache-Control", "public, s-maxage=60");
      return sendPage(404, {
        title: "Project not found — DevShow",
        description: "This project may be unpublished or removed.",
        url: fallbackUrl,
        image: DEFAULT_IMAGE,
        robots: "noindex, nofollow",
      });
    }

    const coverImage =
      getSortedCover(project.media) ||
      toAbsoluteMediaUrl(profile.avatar_path) ||
      DEFAULT_IMAGE;
    const projectUrl = `${SITE_URL}/dev/${profile.username}/${project.slug}`;
    const techSummary =
      Array.isArray(project.tech) && project.tech.length > 0
        ? ` · ${project.tech.slice(0, 4).join(", ")}`
        : "";
    const description = truncateText(
      project.tagline
        ? `${project.tagline}${techSummary}`
        : `${project.title} by ${profile.display_name} on DevShow.`,
    );

    res.setHeader(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=900",
    );
    return sendPage(200, {
      title: `${project.title} — ${profile.display_name} · DevShow`,
      description,
      url: projectUrl,
      image: coverImage,
      imageAlt: `${project.title} screenshot`,
      ogType: "article",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "SoftwareSourceCode",
        name: project.title,
        description: project.tagline || description,
        url: projectUrl,
        ...(project.github_url ? { codeRepository: project.github_url } : {}),
        ...(Array.isArray(project.tech) && project.tech.length > 0
          ? { programmingLanguage: project.tech }
          : {}),
        ...(coverImage ? { image: coverImage } : {}),
        author: {
          "@type": "Person",
          name: profile.display_name,
          url: `${SITE_URL}/dev/${profile.username}`,
        },
      },
    });
  }

  // Developer profile share preview: /dev/:username
  const firstProjectCover =
    projects
      .map((item) => getSortedCover(item?.media))
      .find((url) => Boolean(url)) || null;

  const profileImage =
    toAbsoluteMediaUrl(profile.avatar_path) ||
    firstProjectCover ||
    DEFAULT_IMAGE;

  const profileUrl = `${SITE_URL}/dev/${profile.username}`;
  const description = truncateText(
    profile.bio ||
      `Explore ${projects.length} ${projects.length === 1 ? "project" : "projects"} by ${profile.display_name} (@${profile.username}) on DevShow.`,
  );

  const sameAs = [
    profile.github_url,
    profile.linkedin_url,
    profile.website_url,
  ].filter(Boolean);

  res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=900",
  );
  return sendPage(200, {
    title: `${profile.display_name} (@${profile.username}) — DevShow`,
    description,
    url: profileUrl,
    image: profileImage,
    imageAlt: `${profile.display_name} (@${profile.username}) on DevShow`,
    ogType: "profile",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Person",
      name: profile.display_name,
      alternateName: `@${profile.username}`,
      url: profileUrl,
      description,
      ...(profileImage ? { image: profileImage } : {}),
      ...(sameAs.length > 0 ? { sameAs } : {}),
    },
  });
}
