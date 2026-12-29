import hubFr from "../../content/data/hub.fr.json";
import hubEn from "../../content/data/hub.en.json";
import type { Metadata } from "next";

export const DATA_HUBS = { fr: hubFr, en: hubEn };

export const SITE_NAME = "The Vibe Company";
export const SITE_URL = "https://www.thevibecompany.co";

/**
 * The office, the one postal address the site states: the Organization
 * JSON-LD and the AI agency in Paris landing both read it from here. No
 * phone number, anywhere.
 */
export const OFFICE_ADDRESS = {
  streetAddress: "10 rue La Vacquerie",
  postalCode: "75011",
  addressLocality: "Paris",
  addressCountry: "FR",
  /** As it is written on the page. */
  display: "10 rue La Vacquerie, 75011 Paris, France",
} as const;
export const SITE_DESCRIPTION =
  "An AI-native agency. Everything 10 to 20× faster with AI: products, ops, training. Our agency runs on AI too.";

export type SiteRoute = {
  path: string;
  title: string;
  description: string;
  changeFrequency: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
};

export const INDEXABLE_STATIC_ROUTES: SiteRoute[] = [
  {
    path: "/",
    title: SITE_NAME,
    description:
      "The Vibe Company is an AI-native agency. We make every part of your business 10 to 20× faster with AI: products, agent ops, training.",
    changeFrequency: "weekly",
    priority: 1,
  },
  {
    path: "/portfolio",
    title: "Projects",
    description:
      "A selection of projects built by The Vibe Company.",
    changeFrequency: "weekly",
    priority: 0.9,
  },
  {
    path: "/resources",
    title: "Resources",
    description:
      "Shareable AI skills and articles from The Vibe Company.",
    changeFrequency: "weekly",
    priority: 0.8,
  },
];

/**
 * A page whose URL segment is translated, so each language owns its own path.
 * "/about" in English, "/a-propos" in French: one page, two canonicals, each
 * declaring the other through hreflang.
 */
export type SplitPaths = { fr: string; en: string };

export const ABOUT_PATHS: SplitPaths = { fr: "/a-propos", en: "/about" };

/** The team page: who builds, and where they come from. Translated segment. */
export const TEAM_PATHS: SplitPaths = { fr: "/equipe", en: "/team" };

/** The service landing on hardening a product and its stack with AI agents. */
export const HARDENING_PATHS: SplitPaths = {
  fr: "/agents-ia-securite-produit",
  en: "/ai-agents-product-hardening",
};

/** The service landing on taking a company's AI agents from POC to production. */
export const AGENTS_PRODUCTION_PATHS: SplitPaths = {
  fr: "/agents-ia-production",
  en: "/ai-agents-in-production",
};

/** The commercial "AI agency in Paris" landing page. */
export const AGENCY_PARIS_PATHS: SplitPaths = {
  fr: "/agence-ia-paris",
  en: "/ai-agency-paris",
};

/** The healthcare AI landing: AI products built to GDPR and HDS requirements. */
export const HEALTHCARE_AI_PATHS: SplitPaths = {
  fr: "/ia-sante-hds",
  en: "/healthcare-ai-hds",
};

/** The media AI landing: newsroom tools, with the AFP / MediaGen proof. */
export const MEDIA_AI_PATHS: SplitPaths = {
  fr: "/ia-medias",
  en: "/ai-for-media",
};

/** The custom AI application development landing: AI apps, RAG, agents, integrations. */
export const CUSTOM_AI_APP_PATHS: SplitPaths = {
  fr: "/developpement-application-ia-sur-mesure",
  en: "/custom-ai-app-development",
};

/**
 * The contact page. Same segment in both languages, declared as split paths so
 * it sits with the other key pages in the sitemap, llms.txt and the footer.
 */
export const CONTACT_PATHS: SplitPaths = { fr: "/contact", en: "/contact" };

/** The privacy policy. Translated segment, like the About page. */
export const PRIVACY_PATHS: SplitPaths = { fr: "/confidentialite", en: "/privacy" };

/**
 * The free tools section and its first tool, the agent-ready scanner. Same
 * segment in both languages, declared as split paths so they sit with the
 * other key pages in the sitemap and llms.txt.
 */
export const TOOLS_PATHS: SplitPaths = { fr: "/tools", en: "/tools" };
export const AGENT_READY_PATHS: SplitPaths = {
  fr: "/tools/agent-ready",
  en: "/tools/agent-ready",
};

export type SplitPathRoute = Omit<SiteRoute, "path"> & { paths: SplitPaths };

export const INDEXABLE_SPLIT_PATH_ROUTES: SplitPathRoute[] = [
  {
    paths: ABOUT_PATHS,
    title: "About",
    description:
      "Who The Vibe Company is: an AI-first agency in Paris, YC W24, with the key facts about the company, its team, and how it works.",
    changeFrequency: "monthly",
    priority: 0.7,
  },
  {
    paths: TEAM_PATHS,
    title: "Team",
    description:
      "The people who build at The Vibe Company: Stan Girard, Antoine Dewez, Victor Nivault and Baptiste Ofcard, their careers, their skills and what each one does on a project.",
    changeFrequency: "monthly",
    priority: 0.6,
  },
  {
    paths: AGENCY_PARIS_PATHS,
    title: "AI agency in Paris",
    description:
      "The Vibe Company, an AI agency in Paris (YC W24): AI products, agents and training shipped to production, with the Monka, AFP and LocService cases.",
    changeFrequency: "monthly",
    priority: 0.9,
  },
  {
    paths: HARDENING_PATHS,
    title: "AI agents to harden your product & stack",
    description:
      "The Vibe Company deploys AI agents that harden a product and its infrastructure: secrets, dependencies, IAM, configs and security PR review, with a human signing off on critical changes.",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    paths: AGENTS_PRODUCTION_PATHS,
    title: "AI agents in production",
    description:
      "The Vibe Company takes a company's AI agents from POC to daily production: workflow scoping, skills wired into existing tools, authority and guardrails, measurement and handoff.",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    paths: HEALTHCARE_AI_PATHS,
    title: "Healthcare AI & HDS",
    description:
      "The Vibe Company builds AI products and agents on French health data, to GDPR and HDS requirements, inside the client's HDS environment. The Monka case: in production in two months.",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    paths: MEDIA_AI_PATHS,
    title: "AI for media",
    description:
      "The Vibe Company builds generative AI tools for newsrooms and media organizations, all the way to production, under journalist control: monitoring, multimodal archive search, production assist. Proof: MediaGen, AFP's France 2030 project.",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    paths: CUSTOM_AI_APP_PATHS,
    title: "Custom AI app development",
    description:
      "The Vibe Company builds custom AI applications and SaaS, from idea to production: RAG architecture, agents, security, GDPR and business integrations, with the Monka, LocService and AFP cases.",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    paths: CONTACT_PATHS,
    title: "Contact",
    description:
      "How to reach The Vibe Company: the two founders, Stan Girard and Antoine Dewez, an email address, and a 30-minute call to book online. Offices in Paris, registered office in Montreuil.",
    changeFrequency: "yearly",
    priority: 0.6,
  },
  {
    paths: TOOLS_PATHS,
    title: "Free AI tools",
    description:
      "Small free tools from The Vibe Company to work better with AI day to day, starting with a check of how ready a website is for AI agents.",
    changeFrequency: "monthly",
    priority: 0.6,
  },
  {
    paths: AGENT_READY_PATHS,
    title: "Is your website ready for AI agents? Free checker",
    description:
      "Free scan of a website's readiness for AI agents: robots.txt, sitemap, llms.txt, Markdown, AI crawler access and agent protocols, scored with fixes.",
    changeFrequency: "monthly",
    priority: 0.7,
  },
  {
    paths: PRIVACY_PATHS,
    title: "Legal notice and privacy",
    description:
      "What thevibecompany.co collects and why: PostHog audience measurement, the cal.com booking link, Vercel hosting, cookies and local storage, and your GDPR rights.",
    changeFrequency: "yearly",
    priority: 0.3,
  },
];

export function splitPath(paths: SplitPaths, locale: string): string {
  return locale === "en" ? paths.en : paths.fr;
}

/**
 * The current language's version of a prefix-less path, when the path is a
 * page whose segment is translated: `/privacy` in French is `/confidentialite`.
 * Any other path comes back unchanged. Lets the middleware send `/about` or
 * `/privacy` to the right page in one hop.
 */
export function translatedSplitPath(path: string, locale: string): string {
  const route = INDEXABLE_SPLIT_PATH_ROUTES.find(
    ({ paths }) => paths.fr === path || paths.en === path,
  );
  return route ? splitPath(route.paths, locale) : path;
}

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

export function localizedPath(locale: string, path = "/"): string {
  const suffix = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `/${locale}${suffix}`;
}

export function localizedUrl(locale: string, path = "/"): string {
  return absoluteUrl(localizedPath(locale, path));
}

export function localizedAlternates(locale: string, path = "/") {
  return {
    canonical: localizedUrl(locale, path),
    languages: localizedLanguages(path),
  };
}

/**
 * The self-inclusive hreflang set of a page served at the same path in both
 * languages. The French URL (the site's default language, keep in sync with
 * `routing.defaultLocale`) doubles as `x-default`.
 */
export function localizedLanguages(path = "/"): Record<string, string> {
  return splitPathLanguages({ fr: path, en: path });
}

/** The hreflang set of a page whose path differs per language. */
export function splitPathLanguages(paths: SplitPaths): Record<string, string> {
  return {
    fr: localizedUrl("fr", paths.fr),
    en: localizedUrl("en", paths.en),
    "x-default": localizedUrl("fr", paths.fr),
  };
}

/**
 * Alternates for a page whose path differs per language: the canonical is the
 * current language's own URL, and both languages stay in the hreflang set.
 */
export function splitPathAlternates(locale: string, paths: SplitPaths) {
  return {
    canonical: localizedUrl(locale, splitPath(paths, locale)),
    languages: splitPathLanguages(paths),
  };
}

/** A language version of a piece of content, as an unprefixed site path. */
export type ContentVersion = { language: string; path: string };

/**
 * Alternates for content published in one or more languages. Each version is
 * canonical on its own URL and declares every translation, so a pair points at
 * itself and at the other; `x-default` goes to the French version, the site's
 * default language. Content published in a single language keeps the
 * monolingual declaration.
 */
export function contentAlternates(
  language: string,
  path: string,
  versions: ContentVersion[],
) {
  if (versions.length < 2) return monolingualAlternates(language, path);

  const languages: Record<string, string> = {};
  for (const version of versions) {
    languages[version.language] = localizedUrl(version.language, version.path);
  }

  // Keep this in sync with `routing.defaultLocale`.
  const fallback = versions.find((version) => version.language === "fr") ?? versions[0];
  languages["x-default"] = localizedUrl(fallback.language, fallback.path);

  return {
    canonical: localizedUrl(language, path),
    languages,
  };
}

/**
 * Content published in a single language: it declares itself, and doubles as
 * `x-default` since there is no other version to send anyone to.
 */
export function monolingualAlternates(language: string, path: string) {
  const canonical = localizedUrl(language, path);

  return {
    canonical,
    languages: {
      [language]: canonical,
      "x-default": canonical,
    },
  };
}

export function openGraphLocale(locale: string): string {
  return locale === "fr" ? "fr_FR" : "en_US";
}

/**
 * A social card image, as a site path, with its alt text and, when known, its
 * size and MIME type.
 */
export type SocialImage = { path: string; width?: number; height?: number; type?: string; alt: string };

/**
 * The site's square logo (`public/icon.png`, generated from `favicon.svg` by
 * `bun run favicons:generate`), declared as the logo in the Organization
 * structured data. Not a social card: networks crop a square into their 1.91:1
 * frame.
 */
export const SITE_LOGO = { path: "/icon.png", width: 512, height: 512 } as const;

/**
 * Every favicon, declared in <head> by the locale layout. The rasters are
 * generated from `favicon.svg` by `bun run favicons:generate`; Google's
 * search-result favicon needs a square raster whose side is a multiple of 48.
 */
export const SITE_ICONS = {
  icon: [
    { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
    { url: "/favicon.svg", type: "image/svg+xml" },
    { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
    { url: "/favicon-96.png", sizes: "96x96", type: "image/png" },
    { url: "/favicon-192.png", sizes: "192x192", type: "image/png" },
  ],
  apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
} satisfies NonNullable<Metadata["icons"]>;

/**
 * The social card of any page that has no image of its own. A 1.91:1 JPEG
 * (not WebP, which LinkedIn does not render in link previews).
 */
export const DEFAULT_OG_IMAGE = {
  path: "/og/default.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: SITE_NAME,
} as const satisfies SocialImage;

/** A social image as the `openGraph.images` entry Next.js expects. */
export function openGraphImage(image: SocialImage) {
  return {
    url: absoluteUrl(image.path),
    ...(image.width && image.height ? { width: image.width, height: image.height } : {}),
    ...(image.type ? { type: image.type } : {}),
    alt: image.alt,
  };
}

/**
 * Site-wide defaults for the layout, so a page that declares no social
 * metadata of its own still shares the default card.
 */
export function defaultSocialMetadata(locale: string): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      locale: openGraphLocale(locale),
      siteName: SITE_NAME,
      images: [openGraphImage(DEFAULT_OG_IMAGE)],
    },
    twitter: {
      card: "summary_large_image",
      images: [absoluteUrl(DEFAULT_OG_IMAGE.path)],
    },
  };
}

export function localizedSocialMetadata({
  locale,
  path,
  title,
  description,
  image,
}: {
  locale: string;
  path?: string;
  title: string;
  description: string;
  /** The page's own card. Without one, the page shares the default card. */
  image?: SocialImage;
}): Pick<Metadata, "openGraph" | "twitter"> {
  const card = image ?? DEFAULT_OG_IMAGE;
  const imageUrl = absoluteUrl(card.path);
  return {
    openGraph: {
      type: "website",
      locale: openGraphLocale(locale),
      url: localizedUrl(locale, path),
      siteName: SITE_NAME,
      title,
      description,
      images: [openGraphImage(card)],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}
