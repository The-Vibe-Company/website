import { archiveFields, archiveLabel, markdownArchive, type Archive } from "./data-archive";
import type { Locale } from "@/i18n/routing";
import { captureOf, formatUnit, longDate, markdownRow, noDay } from "./data-format";
export { formatUnit };
import type { Metadata } from "next";
import paretoFr from "../../content/data/prix-intelligence-ia/fr.json";
import paretoEn from "../../content/data/prix-intelligence-ia/en.json";
import releasesFr from "../../content/data/sorties-modeles-ia/fr.json";
import releasesEn from "../../content/data/sorties-modeles-ia/en.json";
import openWeightFr from "../../content/data/modeles-open-weight/fr.json";
import openWeightEn from "../../content/data/modeles-open-weight/en.json";
import adoptionFr from "../../content/data/adoption-ia-entreprise/fr.json";
import adoptionEn from "../../content/data/adoption-ia-entreprise/en.json";
import sovereignFr from "../../content/data/ia-souveraine/fr.json";
import sovereignEn from "../../content/data/ia-souveraine/en.json";
import costFr from "../../content/data/cout-projet-ia/fr.json";
import costEn from "../../content/data/cout-projet-ia/en.json";
import benchFr from "../../content/data/benchmarks-modeles-ia/fr.json";
import benchEn from "../../content/data/benchmarks-modeles-ia/en.json";
import codingFr from "../../content/data/coding-agents/fr.json";
import codingEn from "../../content/data/coding-agents/en.json";
import fr from "../generated/prix-modeles-ia/fr.json";
import en from "../generated/prix-modeles-ia/en.json";
import { dayWords } from "./data-format";
import { fill } from "./data-prose";
import { META_MAX, releasesOf, wordsFor } from "./data-live";
import { iso } from "./data-viz";
import {
  DATA_HUBS,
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

type BaseChapter = (typeof fr)["chapters"][number];
// Concrete JSON rows can all have a replay in one chapter. Keep those
// fields optional on every member of the shared row union.
type WithOptionalArchive<T> = T extends unknown ? Omit<T, keyof Archive> & Archive : never;
export type ParetoStat = WithOptionalArchive<(typeof paretoFr)["chapters"][number]["stats"][number]>;
export type Stat = (WithOptionalArchive<BaseChapter["stats"][number]> | ParetoStat) & {
  /** Supplementary source for the label, when it differs from the figure's source. */
  labelCitationUrl?: string;
  /**
   * Day a past price applies from, null when its source does not publish it: the
   * rows of kind "api-history" only.
   */
  effectiveDate?: string | null;
  /** That day is the one the page was archived or read: the price may be older. */
  dateIsCapture?: boolean;
  /**
   * A projection or a date still to come, not something observed: it never sets the year of a
   * title. False on a row that speaks of a later year beside what was observed.
   */
  forecast?: boolean;
  /** Whether a release opens its weights, when its chapter does not tell. */
  openWeights?: boolean;
  /** Our article about the model, linked from its row in the explorer. */
  article?: { url: string; label: string };
};
export type Chapter = Pick<BaseChapter, "id" | "question" | "description"> & {
  stats: Stat[];
  /** The current prices a history leads to: the day each took effect or, for a capture, was read. */
  anchors?: {
    id: string;
    effectiveDate: string;
    dateIsCapture: boolean;
    /** Its row holds a promotional price, as of a beta: its list price stands here. */
    isPromotional?: boolean;
    listInput?: number;
    listOutput?: number;
  }[];
};
export type Dataset = Omit<typeof fr, "chapters"> & { chapters: Chapter[] };
export type Hub = typeof DATA_HUBS.fr;

export const DATA_LICENSE = "https://creativecommons.org/licenses/by/4.0/";

export type PublicDataset = Omit<Dataset, "internalLinks" | "titleYearSource">;
export function toPublicDataset({
  internalLinks: _private,
  titleYearSource: _source,
  ...data
}: Dataset): PublicDataset & { license: typeof DATA_LICENSE } {
  void _private;
  void _source;
  return { ...data, license: DATA_LICENSE };
}

const originals: Record<string, Record<Locale, Dataset>> = {
  "prix-modeles-ia": { fr, en },
  "benchmarks-modeles-ia": { fr: benchFr, en: benchEn },
  "coding-agents": { fr: codingFr, en: codingEn },
  "prix-intelligence-ia": { fr: paretoFr, en: paretoEn },
  "sorties-modeles-ia": { fr: releasesFr, en: releasesEn },
  "modeles-open-weight": { fr: openWeightFr, en: openWeightEn },
  "adoption-ia-entreprise": { fr: adoptionFr, en: adoptionEn },
  "ia-souveraine": { fr: sovereignFr, en: sovereignEn },
  "cout-projet-ia": { fr: costFr, en: costEn },
};

/** Preserve the measurement period in the label. The source year can be different. */
function studyCitation(row: Stat, url: string, fr: boolean) {
  const day = longDate(row.checkedAt, fr);
  const title = [
    row.forecast && (fr ? "Prévision" : "Forecast"),
    row.label,
    row.figure,
  ].filter(Boolean).join(" · ");
  const context = [
    row.country,
    row.sample,
    fr ? `relevé du ${day}` : `checked ${day}`,
  ].filter(Boolean).join(" · ");
  const source = [row.source, row.year].filter(Boolean).join(", ");
  return {
    citationText: `${title} (${source} · ${context}). ${row.url} via ${SITE_NAME}, ${url}`,
    citationMarkdown: `[${title}](${url}) ([${source}](${row.url}) · ${context})`,
  };
}

// Keep the wording of price histories and multi-source benchmarks. Both formats
// point to the exact row even when there is no public replay of its source.
function withCitations(data: Dataset): Dataset {
  const fr = data.locale === "fr";
  const page = absoluteUrl(data.slug);
  return {
    ...data,
    chapters: data.chapters.map((chapter) => ({
      ...chapter,
      stats: chapter.stats.map((row) => {
        const proof = archiveFields(row, row.kind);
        const url = `${page}#${row.id}`;
        const { citationText, citationMarkdown } = data.titleYearSource === "study"
          ? studyCitation(row, url, fr)
          : {
              citationText: row.citationText.endsWith(page) ? `${row.citationText}#${row.id}` : row.citationText,
              citationMarkdown: row.citationMarkdown.replace(`](${page})`, `](${url})`),
            };
        if (!proof.archive_url) return { ...row, citationText, citationMarkdown };
        const text = `${archiveLabel(proof, fr)} ${proof.archived_at} ${proof.archive_url}`;
        return {
          ...row,
          citationText: citationText.replace(` via ${SITE_NAME}`, () => ` · ${text} via ${SITE_NAME}`),
          citationMarkdown: citationMarkdown + markdownArchive(proof, fr),
        };
      }),
    })),
  };
}

/**
 * A file as it is published: where its titles, its texts, its FAQ, its method, a chapter, a note or the anchor of a link to it hold a word
 * in place of a count, a reading day or a last release, the rows give it. Pages, metadata,
 * JSON-LD and exports all read this one. `other` is the same page in the other language.
 */
export function told(
  file: Dataset,
  other = Object.values(originals).flatMap(Object.values<Dataset>).find(({ slug }) => slug === file.alternate)!,
): Dataset {
  const fr = file.locale === "fr";
  const rows = file.chapters.flatMap(({ stats }) => stats);
  const more = wordsFor(file, other);
  const say = (text: string) => fill(text, rows, fr, more);
  /** The names of the last releases, as many as the description has room for. */
  const described = [3, 2, 1].map((n) => {
    const names = releasesOf(file).slice(0, n).map(({ name }) => name);
    return say(file.seoDescription.replace("{newest}", names.join(", ") || "{newest}"));
  });
  return {
    ...file,
    title: say(file.title),
    seoTitle: say(file.seoTitle),
    seoDescription: described.find(({ length }) => length <= META_MAX) ?? described[2],
    intro: say(file.intro),
    verifiedBadge: say(file.verifiedBadge),
    methodology: { ...file.methodology, points: file.methodology.points.map(say) },
    faq: file.faq.map(({ q, a }) => ({ q: say(q), a: say(a) })),
    internalLinks: {
      ...file.internalLinks,
      toThisPage: file.internalLinks.toThisPage.map((link) => ({ ...link, anchor: say(link.anchor) })),
    },
    chapters: file.chapters.map((chapter) => ({
      ...chapter,
      question: fill(chapter.question, chapter.stats, fr, more),
      description: fill(chapter.description, chapter.stats, fr, more),
      stats: chapter.stats.map((row) => ({ ...row, note: say(row.note) })),
    })),
  };
}

export const DATASETS: typeof originals = Object.fromEntries(
  Object.entries(originals).map(([key, { fr, en }]) => [key, { fr: withCitations(told(fr)), en: withCitations(told(en)) }]),
);

export function dataFor(locale: string) {
  const lang = locale === "fr" ? "fr" : "en";
  const datasets = DATA_HUBS[lang].pages.map(({ id }) => DATASETS[id][lang]);
  return {
    hub: DATA_HUBS[lang],
    datasets,
    pricing: DATASETS["prix-modeles-ia"][lang],
  };
}

export function publicDataFor(locale: string) {
  const { hub, datasets } = dataFor(locale);
  return { hub, datasets: datasets.map(toPublicDataset) };
}

export function incomingDataLinks(locale: string, path: string) {
  return dataFor(locale).datasets.flatMap((dataset) =>
    dataset.internalLinks.toThisPage
      .filter((link) => link.url === path)
      .map(({ anchor }) => ({ url: dataset.slug, anchor })),
  );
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

/**
 * Day a page was last brought up to date: the last reading of one of its figures or
 * the last entry of its changelog, whichever is later. A hub is as fresh as the
 * freshest of its pages.
 */
export function freshness(page: Hub | PublicDataset): string {
  const days =
    "chapters" in page
      ? [
          ...page.chapters.flatMap(({ stats }) => stats.map((s) => s.checkedAt)),
          ...page.methodology.changelog.map(({ date }) => date),
        ]
      : dataFor(page.locale).datasets.map(freshness);
  return days.sort().at(-1)!;
}

/** The line that credits a page: its title, its publisher, its address, its day, its license. */
export function pageCitation(page: PublicDataset) {
  const fr = page.locale === "fr";
  const day = longDate(freshness(page), fr);
  return [
    fr ? `« ${page.title} »` : `“${page.title}”`,
    SITE_NAME,
    absoluteUrl(page.slug),
    fr ? `relevé du ${day}` : `checked ${day}`,
    "CC BY 4.0",
  ].join(", ");
}

/** Day each price applies from: a past one holds it, a history lists the current ones. */
export function priceDays(data: PublicDataset) {
  // With whether the page was archived or read on that day: the price may be older.
  return new Map(
    data.chapters
      .flatMap(({ anchors = [], stats }) => [...anchors, ...(stats as Stat[])])
      .flatMap(({ id, effectiveDate, dateIsCapture = false }) =>
        effectiveDate ? [[id, { effectiveDate, dateIsCapture }] as const] : [],
      ),
  );
}

/** List price of each current price flagged as promotional: its row holds the promotional one. */
export function listPrices(data: PublicDataset) {
  return new Map(
    data.chapters
      .flatMap(({ anchors = [] }) => anchors)
      .flatMap(({ id, isPromotional, listInput, listOutput }) => {
        if (!isPromotional) return [];
        if (!listInput || !listOutput) throw new Error(`No list price on ${id}`);
        return [[id, { valueInput: listInput, valueOutput: listOutput }] as const];
      }),
  );
}

export function datasetToCsv(data: PublicDataset) {
  const pareto = "blendedPrice" in data.chapters[0].stats[0];
  const days = priceDays(data);
  const rows = [
    "id,chapter_id,provider,model,kind,value_input,value_output,unit,figure,label,note,source,checked_at,url,archive_url,archived_at,archived_source" +
      (pareto
        ? ",blended_price,intelligence_index,hle_diamond,terminal_bench_41,arc_agi_2,pareto_frontier_weak,blended_formula"
        : "") +
      (days.size ? ",effective_date,date_is_capture" : ""),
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
          formatUnit(s.unit, data.locale === "fr" ? "fr" : "en"),
          s.figure,
          s.label,
          s.note,
          s.source,
          s.checkedAt,
          s.url,
          s.archive_url ?? "",
          s.archived_at ?? "",
          s.archived_source ?? false,
          ...("blendedPrice" in s
            ? [
                s.blendedPrice,
                s.intelligenceIndex,
                s.hleDiamond,
                s.terminalBench41,
                s.arcAgi2,
                s.paretoFrontierWeak,
                s.blendedFormula,
              ]
            : []),
          ...(days.size ? [days.get(s.id)?.effectiveDate, days.get(s.id)?.dateIsCapture] : []),
        ]
          .map((v) =>
            typeof v === "string"
              ? '"' + v.replaceAll('"', '""') + '"'
              : (v ?? "-"),
          )
          .join(","),
      );
    }
  return rows.join("\r\n") + "\r\n";
}

export function datasetToMarkdown(data: PublicDataset) {
  const locale = data.locale === "fr" ? "fr" : "en";
  const canonical = absoluteUrl(data.slug);
  const source = (row: Stat) =>
    `[${row.source}](${row.url})${markdownArchive(row, locale === "fr")} · [${SITE_NAME}](${canonical}#${row.id})`;
  const meta = {
    title: data.title,
    canonical_url: canonical,
    locale,
    verified_at: freshness(data),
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
    dataLicense: DATA_LICENSE,
  };
  const pricing = data.chapters.some((c) =>
    c.stats.some((s) => s.kind === "api"),
  );
  const days = priceDays(data);
  const lines = [
    "---",
    ...Object.entries(meta)
      .filter(([, value]) => value !== "")
      .map(([key, value]) => key + ": " + JSON.stringify(value)),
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
    if ("blendedPrice" in chapter.stats[0]) {
      lines.push(
        "## " + chapter.question,
        "",
        "| Provider | Model | Input | Output | Blended USD / 1M tokens | Intelligence Index | HLE-Diamond (%) | Terminal-Bench 4.1 (%) | ARC-AGI-2 (%) | Pareto | Source |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
      );
      for (const s of chapter.stats) {
        if ("blendedPrice" in s)
          lines.push(
            markdownRow([
              s.provider,
              s.model,
              s.valueInput,
              s.valueOutput,
              s.blendedPrice,
              s.intelligenceIndex,
              s.hleDiamond,
              s.terminalBench41,
              s.arcAgi2,
              String(s.paretoFrontierWeak),
              source(s),
            ]),
          );
      }
      lines.push("");
      continue;
    }
    const past = chapter.stats.some((s) => s.effectiveDate !== undefined);
    const current = !past && chapter.stats.some((s) => days.has(s.id));
    lines.push(
      "## " + chapter.question,
      "",
      pricing
        ? `| Provider | Model | Type |${past || current ? " Effective |" : ""} Input | Output | Unit | Figure | Verified | Source |`
        : "| Provider | Model | Type | Value | Metric | Unit | Figure | Verified | Source |",
      (past || current ? "| --- " : "") + "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    );
    for (const s of chapter.stats)
      lines.push(
        markdownRow([
          s.provider,
          s.model,
          s.kind,
          ...(past
            ? [
                s.dateIsCapture
                  ? captureOf(s.effectiveDate!, locale === "fr")
                  : (s.effectiveDate ?? noDay(locale === "fr")),
              ]
            : []),
          ...(current ? [dayWords({ ...s, ...days.get(s.id) }, locale === "fr") || null] : []),
          s.valueInput,
          pricing ? s.valueOutput : s.label,
          formatUnit(s.unit, locale),
          s.figure,
          s.checkedAt,
          source(s),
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

export function dataResponse(
  dataset: Dataset,
  ext: Format,
  catalogue?: Dataset[],
) {
  const data = toPublicDataset(dataset);
  // Keep the original pricing fields for clients of the locale endpoint.
  const payload = catalogue
    ? { ...data, datasets: catalogue.map(toPublicDataset) }
    : data;
  const body =
    ext === "json"
      ? JSON.stringify(payload)
      : ext === "csv"
        ? datasetToCsv(data)
        : datasetToMarkdown(data);
  const hub = DATA_HUBS[data.locale as Locale];
  const id = hub.pages.find(p => p.url === data.slug)?.id;
  const observations = "/api/data-series/observations?locale=" + data.locale +
    (id && !catalogue ? "&dataset=" + id : "");
  return new Response(body, {
    headers: {
      Link: '<' + absoluteUrl(observations) + '>; rel="related"; type="application/json"',
      "Content-Type": formats[ext] + "; charset=utf-8",
      "Content-Disposition": `inline; filename="tvc-${data.slug.split("/").pop()}-${data.locale}.${ext}"`,
      "Cache-Control":
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Expose-Headers": "Link",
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

export function dataAlternates({
  locale,
  slug,
  alternate,
}: Hub | PublicDataset) {
  const canonical = absoluteUrl(slug);
  const other = absoluteUrl(alternate);
  const fr = locale === "fr" ? canonical : other;
  return {
    canonical,
    languages: { fr, en: locale === "en" ? canonical : other, "x-default": fr },
  };
}

/** Social cards that open on another row than the first highlight, by French id. */
const CARD_ROWS: Record<string, (data: PublicDataset) => string> = {
  "coding-agents": () => "coding-01",
  // The last release of the calendar, worked out from its rows: a newer one takes the card.
  "sorties-modeles-ia": (data) => releasesOf(data)[0].id,
};

/** The row a dataset's social card shows: scripts/generate-data-og.tsx draws it. */
export function cardStat(data: PublicDataset): Stat {
  const key = Object.keys(DATASETS).find((id) =>
    Object.values(DATASETS[id]).some((d) => d.slug === data.slug),
  )!;
  const id = CARD_ROWS[key]?.(data);
  if (!id) return highlights(data)[0];
  const stat = data.chapters.flatMap<Stat>((c) => c.stats).find((s) => s.id === id);
  if (!stat) throw new Error(`Missing card row: ${id}`);
  return stat;
}

/** What the hub's social card says in large: every figure of its datasets, counted. */
export function hubFigure(locale: string) {
  const count = publicDataFor(locale).datasets.reduce(
    (sum, { statsCount }) => sum + statsCount, 0,
  );
  return `${count} ${locale === "fr" ? "données vérifiées" : "verified data points"}`;
}

function dataImage(page: Hub | PublicDataset) {
  const path = `/og${page.slug}.jpg`;
  if ("chapters" in page) {
    const { label, figure } = cardStat(page);
    return { path, alt: `${label} · ${figure}` };
  }
  return { path, alt: `${page.title} · ${hubFigure(page.locale)}` };
}

export function dataMetadata(page: Hub | PublicDataset): Metadata {
  const { locale, seoTitle: title, seoDescription: description } = page;
  const image = dataImage(page);
  const social = localizedSocialMetadata({
    locale,
    path: page.slug.slice(locale.length + 1),
    title,
    description,
    image: { ...image, width: 1200, height: 630, type: "image/jpeg" },
  });
  return {
    title: { absolute: title },
    description,
    alternates: {
      ...dataAlternates(page),
      types: "chapters" in page
        ? Object.fromEntries(
            extensions.map((ext) => [formats[ext], absoluteUrl(downloadUrl(page, ext))]),
          )
        : { [formats.json]: absoluteUrl(`/api/data/${locale}`) },
    },
    ...social,
    twitter: {
      ...social.twitter,
      images: [{ url: absoluteUrl(image.path), alt: image.alt }],
    },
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
      {
        ...collectionPageSchema({
          url,
          name,
          description,
          language: locale,
          items: publicDataFor(locale).datasets.map((p) => ({
            name: p.title,
            url: absoluteUrl(p.slug),
          })),
        }),
        image: absoluteUrl(dataImage(page).path),
      },
      ...publicDataFor(locale).datasets.map(datasetSchema),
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
      imageUrl: absoluteUrl(dataImage(page).path),
      publishedAt: page.methodology.changelog.map((c) => c.date).sort()[0],
      dateModified: freshness(page),
    }),
  ];
}

/** Only prices and releases have an explicit time axis. A survey's edition
 * year, a forecast or the changelog date cannot describe the observation period. */
function temporalCoverage(page: PublicDataset) {
  let first = "", last = "";
  for (const { stats } of page.chapters) {
    for (const row of stats) {
      if (row.forecast) continue;
      const day = row.kind === "release" ? iso(row)
        : row.kind === "api-history" ? row.effectiveDate
        : row.kind === "api" ? row.checkedAt : null;
      if (!day) continue;
      if (!first || day < first) first = day;
      if (day > last) last = day;
    }
  }
  return first === last ? first : `${first}/${last}`;
}

function datasetSchema(page: PublicDataset) {
  const { locale, title: name, seoDescription: description } = page;
  const url = absoluteUrl(page.slug);
  const coverage = temporalCoverage(page);
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    license: DATA_LICENSE,
    image: absoluteUrl(dataImage(page).path),
    name,
    description,
    url,
    inLanguage: locale,
    creator: { "@type": "Organization", name: SITE_NAME },
    dateModified: freshness(page),
    distribution: extensions.map((ext) => ({
      "@type": "DataDownload",
      contentUrl: absoluteUrl(downloadUrl(page, ext)),
      encodingFormat: formats[ext],
    })),
    variableMeasured: page.chapters.map((chapter) => chapter.question),
    measurementTechnique: page.methodology.points.join(" "),
    ...(coverage && { temporalCoverage: coverage }),
    isAccessibleForFree: true,
    isBasedOn: page.methodology.sources,
  };
}
