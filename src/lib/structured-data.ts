import {
  AUTHORS,
  authorAbsoluteUrl,
  authorImageUrl,
  authorRole,
  resolveArticleAuthor,
  type Author,
} from "@/lib/authors";
import { CLIENTS } from "@/components/home/Clients";
import { getCustomers } from "@/lib/customers";
import { absoluteUrl, OFFICE_ADDRESS, SITE_LOGO, SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * Schema.org JSON-LD for the site. The Organization and WebSite nodes are
 * emitted on every page by the locale layout; pages add their own
 * BreadcrumbList, Article, FAQPage and CollectionPage/ItemList nodes.
 *
 * Structured data only restates what the pages already say. Free text that
 * comes from page copy (article summaries, company-page FAQ answers) goes
 * through `isPublishable` first: client names, pricing, certifications and
 * grant programmes stay out of the markup, even where the visible page
 * mentions them. Article FAQs are published editorial answers (client examples
 * link to public case studies, amounts are official scheme rates), so they go
 * through the narrower `isPublishableInArticleFaq`: only certifications and
 * the grant programme are kept out.
 */

type JsonLdNode = Record<string, unknown>;

const SCHEMA_CONTEXT = "https://schema.org";

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/**
 * An article author as a Person node, in the page's language. Stan's node is
 * also the Organization's first founder, so it keeps the same `@id`.
 */
export function authorPersonNode(author: Author, locale: string): JsonLdNode {
  const url = authorAbsoluteUrl(author, locale);
  const image = authorImageUrl(author);
  return {
    "@type": "Person",
    "@id": `${SITE_URL}/#${author.id}`,
    name: author.name,
    jobTitle: authorRole(author, locale),
    ...(url ? { url } : {}),
    ...(image ? { image } : {}),
    ...(author.worksForCompany
      ? { worksFor: { "@type": "Organization", name: SITE_NAME } }
      : {}),
    ...(author.sameAs.length > 0 ? { sameAs: author.sameAs } : {}),
  };
}

const ANTOINE_DEWEZ: JsonLdNode = {
  "@type": "Person",
  "@id": `${SITE_URL}/#antoine-dewez`,
  name: "Antoine Dewez",
  sameAs: [
    "https://www.linkedin.com/in/antoine-dewez-367774157",
    "https://x.com/AntoineZewed",
  ],
};

const LOGO: JsonLdNode = {
  "@type": "ImageObject",
  url: absoluteUrl(SITE_LOGO.path),
  width: SITE_LOGO.width,
  height: SITE_LOGO.height,
};

/** The publisher as it is referenced from other nodes. */
const PUBLISHER: JsonLdNode = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: LOGO,
};

const ORGANIZATION_DESCRIPTION = {
  fr: "Agence IA native à Paris : agents IA, intégration de LLM et automatisation, du cadrage à la mise en production.",
  en: "AI-native agency in Paris: AI agents, LLM integration and automation, from scoping to production.",
};

/**
 * The company as an AI agency: an Organization that is also a
 * ProfessionalService. It only states facts we can source: the office
 * address, but no phone, opening hours, commercial terms, ratings or
 * certifications.
 */
export function organizationNode(locale: string): JsonLdNode {
  return {
    ...PUBLISHER,
    "@type": ["Organization", "ProfessionalService"],
    description: locale === "fr" ? ORGANIZATION_DESCRIPTION.fr : ORGANIZATION_DESCRIPTION.en,
    image: LOGO.url,
    founder: [authorPersonNode(AUTHORS["stan-girard"], locale), ANTOINE_DEWEZ],
    foundingDate: "2026",
    address: {
      "@type": "PostalAddress",
      streetAddress: OFFICE_ADDRESS.streetAddress,
      postalCode: OFFICE_ADDRESS.postalCode,
      addressLocality: OFFICE_ADDRESS.addressLocality,
      addressCountry: OFFICE_ADDRESS.addressCountry,
    },
    knowsLanguage: ["fr", "en"],
    areaServed: [{ "@type": "Country", name: "France" }],
    knowsAbout: [
      "Artificial intelligence",
      "AI agents",
      "Large language models",
      "Generative AI",
      "AI automation",
      "Model Context Protocol",
    ],
    sameAs: [
      "https://www.ycombinator.com/companies/the-vibe-company",
      "https://github.com/The-Vibe-Company",
      // Quivr pivoted into The Vibe Company.
      "https://github.com/QuivrHQ",
      "https://www.linkedin.com/company/getquivr",
    ],
  };
}

export function websiteNode(): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: ["fr", "en"],
    publisher: { "@id": ORGANIZATION_ID },
  };
}

/** The site-wide graph, on every page, in the page's language. */
export function siteGraph(locale: string): JsonLdNode {
  return {
    "@context": SCHEMA_CONTEXT,
    "@graph": [organizationNode(locale), websiteNode()],
  };
}

/**
 * A page of the site, attached to the WebSite and about the Organization, so
 * it extends the site graph instead of declaring a second company.
 */
export function webPageNode({
  url,
  name,
  description,
  language,
}: {
  url: string;
  name: string;
  description: string;
  language: string;
}): JsonLdNode {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "WebPage",
    "@id": url,
    url,
    name,
    ...(isPublishable(description) ? { description } : {}),
    inLanguage: language,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORGANIZATION_ID },
  };
}

/**
 * A listing page: the hub's own WebPage (CollectionPage) with its ordered
 * ItemList of entries, kept in sync with what the reader sees. The names
 * stay verbatim (same policy as Article.headline); the description is only
 * added when it clears `isPublishable`.
 */
export function collectionPageSchema({
  url,
  name,
  description,
  language,
  items,
}: {
  url: string;
  name: string;
  description?: string;
  language: string;
  items: { name: string; url: string }[];
}): JsonLdNode {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "CollectionPage",
    "@id": url,
    url,
    name,
    ...(description && isPublishable(description) ? { description } : {}),
    inLanguage: language,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORGANIZATION_ID },
    mainEntity: {
      "@type": "ItemList",
      itemListOrder: "https://schema.org/ItemListOrderDescending",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: item.url,
        name: item.name,
      })),
    },
  };
}

/**
 * A service the company provides, in a city or, without one, in France. No
 * offer, price or rating; the description only when it is publishable.
 */
export function serviceNode({
  url,
  name,
  serviceType,
  city,
  description,
}: {
  url: string;
  name: string;
  serviceType: string;
  city?: string;
  description?: string;
}): JsonLdNode {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "Service",
    name,
    serviceType,
    ...(description && isPublishable(description) ? { description } : {}),
    provider: { "@id": ORGANIZATION_ID },
    areaServed: city ? { "@type": "City", name: city } : { "@type": "Country", name: "France" },
    url,
  };
}

export type Crumb = { name: string; url: string };

/** The trail from the home page to the current page, all absolute URLs. */
export function breadcrumbList(crumbs: Crumb[]): JsonLdNode {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
}

export function articleSchema({
  url,
  title,
  summary,
  publishedAt,
  dateModified,
  language,
  imageUrl,
  series,
  author,
}: {
  url: string;
  title: string;
  summary?: string;
  publishedAt: string;
  dateModified?: string;
  language: string;
  imageUrl?: string;
  /** Victor's Story articles are Victor's; every other article is Stan's. */
  series?: string;
  /** The article's explicit `author` id, which wins over the series rule. */
  author?: string;
}): JsonLdNode {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "Article",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    headline: title,
    ...(summary && isPublishable(summary) ? { description: summary } : {}),
    datePublished: publishedAt,
    dateModified: dateModified ?? publishedAt,
    ...(imageUrl ? { image: [imageUrl] } : {}),
    inLanguage: language,
    author: authorPersonNode(resolveArticleAuthor({ author, series }), language),
    publisher: PUBLISHER,
  };
}

export type FaqItem = { question: string; answer: string };

/**
 * FAQPage markup for a FAQ that is visible on the page, word for word. Entries
 * that fail `isPublishable` are left out; with none left, there is no markup.
 */
export function faqPageSchema(
  items: FaqItem[],
  publishable: (text: string) => boolean = isPublishable,
): JsonLdNode | null {
  const kept = items.filter(
    (item) => publishable(item.question) && publishable(item.answer),
  );
  if (kept.length === 0) return null;

  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "FAQPage",
    mainEntity: kept.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

/**
 * FAQPage markup for an article's `## FAQ` section: every visible question,
 * word for word, except entries that name a certification or the grant
 * programme (see `isPublishableInArticleFaq`).
 */
export function articleFaqPageSchema(markdown: string): JsonLdNode | null {
  return faqPageSchema(extractMarkdownFaq(markdown), isPublishableInArticleFaq);
}

/** Restated in no markup at all: certifications and the grant programme. */
const CERTIFICATION_PATTERNS: RegExp[] = [/\bSOC\s?2\b/i, /\bISO\b/, /\bMediaGen\b/i];

/** Whether an article FAQ question or answer can be restated in structured data. */
export function isPublishableInArticleFaq(text: string): boolean {
  return !CERTIFICATION_PATTERNS.some((pattern) => pattern.test(text));
}

/** Case-study FAQs may name the client and MediaGen (subject of the page). Still block certifications. */
export function isPublishableInCaseStudyFaq(text: string): boolean {
  return ![/\bSOC\s?2\b/i, /\bISO\b/i].some((p) => p.test(text));
}

const FAQ_HEADING = /^##\s+(faq|questions fréquentes|frequently asked questions)\s*$/i;

/**
 * The FAQ section of an article, as the reader sees it. Two shapes exist in
 * `content/articles`: a `### Question` heading followed by answer paragraphs,
 * or a `**Question**` line with the answer on the lines below.
 */
export function extractMarkdownFaq(markdown: string): FaqItem[] {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => FAQ_HEADING.test(line.trim()));
  if (start === -1) return [];

  const items: { question: string; answer: string[] }[] = [];
  let closedByHeading = false;
  for (const raw of lines.slice(start + 1)) {
    const line = raw.trim();
    if (/^#{1,2}\s/.test(line)) {
      closedByHeading = true;
      break;
    }

    const heading = line.match(/^###\s+(.+)$/);
    const bold = line.match(/^\*\*(.+)\*\*$/);
    if (heading || bold) {
      items.push({ question: (heading ?? bold)![1], answer: [] });
    } else if (items.length > 0) {
      items[items.length - 1].answer.push(raw);
    }
  }

  // When the FAQ runs to the end of the article, nothing marks where the last
  // answer ends: the closing paragraphs and the call to action follow it under
  // the same `##` heading. The last answer is then its first block only, up to
  // a blank line or a thematic break. A FAQ closed by a heading, and answers
  // followed by another question, keep every paragraph.
  const last = items[items.length - 1];
  if (last && !closedByHeading) last.answer = firstBlock(last.answer);

  return items
    .map((item) => ({
      question: markdownToText(item.question),
      answer: item.answer
        .join("\n")
        .split(/\n\s*\n/)
        .map((paragraph) => fencedCodeText(paragraph) ?? markdownToText(paragraph))
        .filter(Boolean)
        .join("\n"),
    }))
    .filter((item) => item.question && item.answer);
}

/** The first run of non-blank lines, leading blank lines skipped, stopping at a thematic break. */
function firstBlock(lines: string[]): string[] {
  const block: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^([-*_])(\s*\1){2,}$/.test(trimmed)) break;
    if (!trimmed) {
      if (block.length > 0) break;
      continue;
    }
    block.push(line);
  }
  return block;
}

/** The text of a fenced code block, its fences and language dropped; null for any other paragraph. */
function fencedCodeText(paragraph: string): string | null {
  const code = paragraph.trim().match(/^```\w*\s*\n([\s\S]*?)\n```$/);
  return code ? code[1] : null;
}

/** Inline Markdown to the text it renders: links, emphasis and code marks dropped. */
function markdownToText(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(\S(?:.*?\S)?)\*/g, "$1")
    .replace(/(^|[^\w])_(\S(?:.*?\S)?)_(?![\w])/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s*\n\s*/g, " ")
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const CLIENT_NAMES = [
  ...new Set([
    ...CLIENTS.map((client) => client.name),
    ...getCustomers("en").map((customer) => customer.client),
  ]),
];

const RESTRICTED_PATTERNS: RegExp[] = [
  ...CERTIFICATION_PATTERNS,
  /[€$£]/,
  /\b(prix|tarifs?|tarification|forfaits?|euros?|dollars?|pric(e|es|ed|ing))\b/i,
  ...CLIENT_NAMES.map((name) => new RegExp(`\\b${escapeRegExp(name)}\\b`, "i")),
];

/** Whether page copy can be restated in structured data. */
export function isPublishable(text: string): boolean {
  return !RESTRICTED_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * SoftwareApplication markup for a portfolio product fiche. Only restates
 * facts already on the page — no aggregateRating, no offers, no invented
 * download counts.
 */
export function softwareApplicationSchema({
  name,
  description,
  url,
  applicationCategory,
  applicationSubCategory,
  imageUrl,
  sameAs,
  operatingSystem,
}: {
  name: string;
  description?: string;
  url: string;
  applicationCategory: string;
  applicationSubCategory?: string;
  imageUrl?: string;
  sameAs?: string[];
  operatingSystem?: string;
}): JsonLdNode {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "SoftwareApplication",
    name,
    ...(description && isPublishable(description) ? { description } : {}),
    url,
    applicationCategory,
    ...(applicationSubCategory ? { applicationSubCategory } : {}),
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(sameAs && sameAs.length > 0 ? { sameAs } : {}),
    ...(operatingSystem ? { operatingSystem } : {}),
    author: { "@id": ORGANIZATION_ID },
    provider: { "@id": ORGANIZATION_ID },
  };
}

/**
 * WebApplication markup for a free tool hosted on the site. The offer only
 * states what the page says (free to use, price 0); no rating, no review.
 */
export function webApplicationSchema({
  name,
  description,
  url,
  language,
  applicationCategory,
}: {
  name: string;
  description: string;
  url: string;
  language: string;
  applicationCategory: string;
}): JsonLdNode {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "WebApplication",
    name,
    description,
    url,
    inLanguage: language,
    applicationCategory,
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    provider: { "@id": ORGANIZATION_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}
