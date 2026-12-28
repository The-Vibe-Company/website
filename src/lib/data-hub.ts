import type { Locale } from "@/i18n/routing";
import { formatUnit, markdownRow } from "./data-format";
export { formatUnit };
import type { Metadata } from "next";
import hubFr from "../../content/data/hub.fr.json";
import hubEn from "../../content/data/hub.en.json";
import fr from "../../content/data/prix-modeles-ia/fr.json";
import en from "../../content/data/prix-modeles-ia/en.json";
import {
  absoluteUrl,
  localizedSocialMetadata,
  localizedUrl,
  SITE_NAME,
} from "./site";
import {
  articleSchema,
  breadcrumbList,
  collectionPageSchema,
  faqPageSchema,
  isPublishableInArticleFaq,
} from "./structured-data";

export type Dataset = typeof fr;
export type Chapter = Dataset["chapters"][number];
export type Stat = Chapter["stats"][number];
export type Hub = typeof hubFr;

export type PublicDataset = Omit<Dataset, "internalLinks">;
export function toPublicDataset({
  internalLinks: _private,
  ...data
}: Dataset): PublicDataset {
  void _private;
  return data;
}

export const DATASETS: Record<string, Record<Locale, Dataset>> = {
  "prix-modeles-ia": { fr, en },
};

export function dataFor(locale: string) {
  const lang = locale === "fr" ? "fr" : "en";
  const datasets = Object.values(DATASETS).map((pair) => pair[lang]);
  return {
    hub: lang === "fr" ? hubFr : hubEn,
    datasets,
    pricing: DATASETS["prix-modeles-ia"][lang],
  };
}

export const formats = {
  json: "application/json",
  csv: "text/csv",
  md: "text/markdown",
};
export type Format = keyof typeof formats;
export const extensions = Object.keys(formats) as Format[];
export function fileName(data: PublicDataset, ext: Format) {
  return data.slug.split("/").pop() + "." + ext;
}
export function downloadUrl(data: PublicDataset, ext: Format = "json") {
  return `/api/data/${data.locale}/${fileName(data, ext)}`;
}

export function datasetToCsv(data: PublicDataset) {
  const rows = [
    "id,chapter_id,provider,model,kind,value_input,value_output,unit,figure,label,note,source,checked_at,url",
  ];
  for (const chapter of data.chapters)
    for (const s of chapter.stats) {
      rows.push(
        [
          s.id,
          chapter.id,
          s.provider,
          s.model,
          s.kind,
          s.valueInput,
          s.valueOutput,
          s.unit,
          s.figure,
          s.label,
          s.note,
          s.source,
          s.checkedAt,
          s.url,
        ]
          .map((v) =>
            typeof v === "string"
              ? '"' + v.replaceAll('"', '""') + '"'
              : (v ?? ""),
          )
          .join(","),
      );
    }
  return rows.join("\r\n") + "\r\n";
}

export function datasetToMarkdown(data: PublicDataset) {
  const locale = data.locale === "fr" ? "fr" : "en";
  const canonical = absoluteUrl(data.slug);
  const meta = {
    title: data.title,
    canonical_url: canonical,
    locale,
    verified_at: data.version,
    stats_count: data.statsCount,
    sources_count: data.sourcesCount,
    currency: [
      ...new Set(
        data.chapters.flatMap((c) =>
          c.stats.map((s) => s.unit.match(/^[A-Z]{3}\b/)?.[0]).filter(Boolean),
        ),
      ),
    ].join(", "),
    license: data.jsonLd.datasetLicense,
  };
  const lines = [
    "---",
    ...Object.entries(meta).map(
      ([key, value]) => key + ": " + JSON.stringify(value),
    ),
    "---",
    "",
    data.seoDescription,
    "",
    (locale === "fr" ? "Citer" : "Cite") +
      " [The Vibe Company](" +
      canonical +
      ").",
    "",
  ];
  for (const chapter of data.chapters) {
    lines.push(
      "## " + chapter.question,
      "",
      "| Provider | Model | Type | Input | Output | Unit | Figure | Verified | Source |",
      "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    );
    for (const s of chapter.stats)
      lines.push(
        markdownRow([
          s.provider,
          s.model,
          s.kind,
          s.valueInput,
          s.valueOutput,
          formatUnit(s.unit, locale),
          s.figure,
          s.checkedAt,
          `[${s.source}](${s.url})`,
        ]),
      );
    lines.push("");
  }
  return [
    ...lines,
    locale === "fr" ? "## Sources primaires" : "## Primary sources",
    "",
    ...data.methodology.sources.map((url) => "- " + url),
    "",
  ].join("\n");
}

export function dataResponse(dataset: Dataset, ext: Format) {
  const data = toPublicDataset(dataset);
  const body =
    ext === "json"
      ? JSON.stringify(data)
      : ext === "csv"
        ? datasetToCsv(data)
        : datasetToMarkdown(data);
  return new Response(body, {
    headers: {
      "Content-Type": formats[ext] + "; charset=utf-8",
      "Content-Disposition": `inline; filename="tvc-${data.slug.split("/").pop()}-${data.locale}.${ext}"`,
      "Cache-Control":
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
      "X-Robots-Tag": "noindex, follow",
    },
  });
}
export function highlights(data: PublicDataset) {
  const stats = new Map(
    data.chapters.flatMap<Stat>((c) => c.stats).map((s) => [s.id, s]),
  );
  return data.top6.map((id) => {
    const stat = stats.get(id);
    if (!stat) throw new Error(`Missing highlight: ${id}`);
    return stat;
  });
}

export function dataAlternates({ locale, slug, alternate }: Hub | Dataset) {
  const canonical = absoluteUrl(slug);
  const other = absoluteUrl(alternate);
  const fr = locale === "fr" ? canonical : other;
  return {
    canonical,
    languages: { fr, en: locale === "en" ? canonical : other, "x-default": fr },
  };
}

export function dataMetadata(page: Hub | Dataset): Metadata {
  const { locale, seoTitle: title, seoDescription: description } = page;
  return {
    title: { absolute: title },
    description,
    alternates: {
      ...dataAlternates(page),
      types: Object.fromEntries(
        extensions.map((ext) => [
          formats[ext],
          absoluteUrl(
            downloadUrl(
              "chapters" in page ? page : dataFor(locale).datasets[0],
              ext,
            ),
          ),
        ]),
      ),
    },
    ...localizedSocialMetadata({
      locale,
      path: page.slug.slice(locale.length + 1),
      title,
      description,
    }),
  };
}

export function dataSchemas(page: Hub | PublicDataset) {
  const { locale, title: name, seoDescription: description } = page;
  const url = absoluteUrl(page.slug);
  const detail = "chapters" in page;
  const crumbs = breadcrumbList([
    { name: locale === "fr" ? "Accueil" : "Home", url: localizedUrl(locale) },
    { name: "Data", url: detail ? absoluteUrl(page.hub) : url },
    ...(detail ? [{ name, url }] : []),
  ]);
  if (!detail)
    return [
      crumbs,
      collectionPageSchema({
        url,
        name,
        description,
        language: locale,
        items: dataFor(locale).datasets.map((p) => ({
          name: p.title,
          url: absoluteUrl(p.slug),
        })),
      }),
      ...dataFor(locale).datasets.map(datasetSchema),
    ];
  return [
    crumbs,
    datasetSchema(page),
    faqPageSchema(
      page.faq.map(({ q, a }) => ({ question: q, answer: a })),
      isPublishableInArticleFaq,
    ),
    articleSchema({
      url,
      title: name,
      summary: description,
      language: locale,
      publishedAt: page.methodology.changelog.map((c) => c.date).sort()[0],
      dateModified: page.version,
    }),
  ];
}

function datasetSchema(page: PublicDataset) {
  const { locale, title: name, seoDescription: description } = page;
  const url = absoluteUrl(page.slug);
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name,
    description,
    url,
    inLanguage: locale,
    creator: { "@type": "Organization", name: SITE_NAME },
    dateModified: page.version,
    distribution: extensions.map((ext) => ({
      "@type": "DataDownload",
      contentUrl: absoluteUrl(downloadUrl(page, ext)),
      encodingFormat: formats[ext],
    })),
    variableMeasured: [
      "Input API price (USD per 1M tokens)",
      "Output API price (USD per 1M tokens)",
      "Monthly subscription price (USD)",
    ],
    measurementTechnique: page.methodology.points.join(" "),
    temporalCoverage: page.version.slice(0, 7),
    isAccessibleForFree: true,
    isBasedOn: page.methodology.sources,
  };
}
