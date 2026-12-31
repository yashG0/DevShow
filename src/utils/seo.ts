export const SITE_URL = "https://devshow.yashgaurkar.me";
export const SITE_NAME = "DevShow";
export const DEFAULT_DESCRIPTION =
  "One link for your projects: screenshots, write-ups, demo and code.";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/profile-preview.png`;

export type PageMetaOptions = {
  title: string;
  description?: string;
  canonicalPath?: string;
  ogType?: "website" | "profile" | "article";
  ogImage?: string | null;
  ogImageAlt?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | null;
};

const JSON_LD_SCRIPT_ID = "devshow-json-ld";

function setMetaTag(
  selector: string,
  attributes: Record<string, string>,
  content: string,
) {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);

  if (!tag) {
    tag = document.createElement("meta");
    for (const [key, value] of Object.entries(attributes)) {
      tag.setAttribute(key, value);
    }
    document.head.appendChild(tag);
  }

  tag.setAttribute("content", content);
}

function setCanonicalLink(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );

  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }

  link.setAttribute("href", href);
}

export function setStructuredData(data: Record<string, unknown> | null) {
  const existing = document.getElementById(JSON_LD_SCRIPT_ID);

  if (!data) {
    existing?.remove();
    return;
  }

  const script = existing ?? document.createElement("script");
  script.id = JSON_LD_SCRIPT_ID;
  script.setAttribute("type", "application/ld+json");
  script.textContent = JSON.stringify(data);

  if (!existing) {
    document.head.appendChild(script);
  }
}

export function updatePageMeta({
  title,
  description = DEFAULT_DESCRIPTION,
  canonicalPath,
  ogType = "website",
  ogImage = DEFAULT_OG_IMAGE,
  ogImageAlt = "DevShow developer portfolio preview",
  noindex = false,
  jsonLd = null,
}: PageMetaOptions) {
  const cleanDescription = description.replace(/\s+/g, " ").trim().slice(0, 160);
  const resolvedOrigin =
    typeof window !== "undefined" ? window.location.origin : SITE_URL;
  const canonicalUrl = canonicalPath
    ? `${SITE_URL}${canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`}`
    : `${SITE_URL}${typeof window !== "undefined" ? window.location.pathname : "/"}`;
  const resolvedImage = ogImage || DEFAULT_OG_IMAGE;

  document.title = title;

  setMetaTag(
    'meta[name="description"]',
    { name: "description" },
    cleanDescription,
  );
  setMetaTag(
    'meta[name="robots"]',
    { name: "robots" },
    noindex ? "noindex, nofollow" : "index, follow",
  );
  setCanonicalLink(canonicalUrl);

  setMetaTag(
    'meta[property="og:site_name"]',
    { property: "og:site_name" },
    SITE_NAME,
  );
  setMetaTag('meta[property="og:type"]', { property: "og:type" }, ogType);
  setMetaTag('meta[property="og:title"]', { property: "og:title" }, title);
  setMetaTag(
    'meta[property="og:description"]',
    { property: "og:description" },
    cleanDescription,
  );
  setMetaTag(
    'meta[property="og:url"]',
    { property: "og:url" },
    canonicalUrl,
  );
  setMetaTag(
    'meta[property="og:image"]',
    { property: "og:image" },
    resolvedImage,
  );
  setMetaTag(
    'meta[property="og:image:alt"]',
    { property: "og:image:alt" },
    ogImageAlt,
  );

  setMetaTag(
    'meta[name="twitter:card"]',
    { name: "twitter:card" },
    "summary_large_image",
  );
  setMetaTag('meta[name="twitter:title"]', { name: "twitter:title" }, title);
  setMetaTag(
    'meta[name="twitter:description"]',
    { name: "twitter:description" },
    cleanDescription,
  );
  setMetaTag(
    'meta[name="twitter:image"]',
    { name: "twitter:image" },
    resolvedImage,
  );
  setMetaTag(
    'meta[name="twitter:url"]',
    { name: "twitter:url" },
    resolvedOrigin && canonicalPath ? canonicalUrl : SITE_URL,
  );

  setStructuredData(jsonLd);
}
