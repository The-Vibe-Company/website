import type { Metadata } from "next";
import hubFr from "../../content/data/hub.fr.json";
import hubEn from "../../content/data/hub.en.json";
import fr from "../../content/data/prix-modeles-ia/fr.json";
import en from "../../content/data/prix-modeles-ia/en.json";
import { absoluteUrl, localizedSocialMetadata, localizedUrl, SITE_NAME } from "./site";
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

export function dataFor(locale: string) {
  const hub = locale === "fr" ? hubFr : hubEn;
  const pricing = locale === "fr" ? fr : en;
  return { hub, pricing };
}

export function highlights(data: Dataset) {
  const stats = new Map(data.chapters.flatMap<Stat>((c) => c.stats).map((s) => [s.id, s]));
  return data.top6.map((id) => {
    const stat = stats.get(id);
    if (!stat) throw new Error(`Missing highlight: ${id}`);
    return stat;
  });
}

export function downloadUrl(data: Dataset) {
  return `/api/data/${data.locale}`;
}

export function dataAlternates({ locale, slug, alternate }: Hub | Dataset) {
  const canonical = absoluteUrl(slug);
  const other = absoluteUrl(alternate);
  const fr = locale === "fr" ? canonical : other;
  return { canonical, languages: { fr, en: locale === "en" ? canonical : other, "x-default": fr } };
}

export function dataMetadata(page: Hub | Dataset): Metadata {
  const { locale, seoTitle: title, seoDescription: description } = page;
  return {
    title: { absolute: title },
    description,
    alternates: dataAlternates(page),
    ...localizedSocialMetadata({ locale, path: page.slug.slice(locale.length + 1), title, description }),
  };
}

export function dataSchemas(page: Hub | Dataset) {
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
        items: page.pages.flatMap((p) => (p.url ? [{ name: p.title, url: absoluteUrl(p.url) }] : [])),
      }),
    ];
  return [
    crumbs,
    {
      "@context": "https://schema.org",
      "@type": "Dataset",
      name,
      description,
      url,
      inLanguage: locale,
      creator: { "@type": "Organization", name: SITE_NAME },
      dateModified: page.version,
      distribution: {
        "@type": "DataDownload",
        contentUrl: absoluteUrl(downloadUrl(page)),
        encodingFormat: "application/json",
      },
      isBasedOn: page.methodology.sources,
    },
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
