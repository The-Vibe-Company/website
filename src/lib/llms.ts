import { DATA_LICENSE, publicDataFor, extensions, downloadUrl } from "@/lib/data-hub";
import fr from "../../messages/fr.json";
import en from "../../messages/en.json";
import { getCustomers } from "@/lib/customers";
import { getAllContent } from "@/lib/content-source";
import { getProjects } from "@/lib/projects";
import { QUIVR_SLUG } from "@/lib/quivr";
import { getNavContentTypes, getUrlSlugForDbType } from "@/lib/content-types";
import {
  absoluteUrl,
  INDEXABLE_SPLIT_PATH_ROUTES,
  INDEXABLE_STATIC_ROUTES,
  localizedUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  splitPath,
} from "@/lib/site";

function cleanMarkdownText(value: string): string {
  return value
    .replace(/\*\*/g, "")
    .replace(/[`*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeLinkText(value: string): string {
  return value.replace(/[[\]]/g, "\\$&");
}

function routeListItem(title: string, url: string, description?: string): string {
  const suffix = description ? `: ${cleanMarkdownText(description)}` : "";
  return `- [${escapeLinkText(title)}](${url})${suffix}`;
}

// Reuse the exact message fields consumed by each French page's metadata.
// English core entries retain their existing labels and descriptions.
const frenchCoreMetadata: Record<string, { title: string; description: string }> = {
  "/": { title: fr.meta.homeTitle, description: fr.meta.description },
  "/portfolio": { title: fr.portfolio.metaTitle, description: fr.portfolio.metaDescription },
  "/resources": { title: fr.resources.metaTitle, description: fr.resources.subtitle },
  "/a-propos": { title: fr.about.metaTitle, description: fr.about.metaDescription },
  "/equipe": { title: fr.team.metaTitle, description: fr.team.metaDescription },
  "/agence-ia-paris": { title: fr.agencyParis.metaTitle, description: fr.agencyParis.metaDescription },
  "/agents-ia-securite-produit": { title: fr.hardening.metaTitle, description: fr.hardening.metaDescription },
  "/agents-ia-production": { title: fr.agentsProduction.metaTitle, description: fr.agentsProduction.metaDescription },
  "/ia-sante-hds": { title: fr.healthcareAi.metaTitle, description: fr.healthcareAi.metaDescription },
  "/ia-medias": { title: fr.mediaAi.metaTitle, description: fr.mediaAi.metaDescription },
  "/developpement-application-ia-sur-mesure": { title: fr.customAiApp.metaTitle, description: fr.customAiApp.metaDescription },
  "/contact": { title: fr.contact.metaTitle, description: fr.contact.metaDescription },
  "/confidentialite": { title: fr.privacy.metaTitle, description: fr.privacy.metaDescription },
  "/tools": { title: fr.tools.metaTitle, description: fr.tools.metaDescription },
  "/tools/agent-ready": { title: fr.agentReady.metaTitle, description: fr.agentReady.metaDescription },
};

export function buildLlmsTxt(): string {
  const content = getAllContent();

  const localizedSections = (["fr", "en"] as const).map((locale) => {
    const corePages = [
      ...INDEXABLE_STATIC_ROUTES,
      ...INDEXABLE_SPLIT_PATH_ROUTES.map((route) => ({
        ...route,
        path: splitPath(route.paths, locale),
      })),
    ].map((route) => {
      const metadata = locale === "fr" ? frenchCoreMetadata[route.path] : route;
      return routeListItem(
        metadata.title,
        localizedUrl(locale, route.path),
        metadata.description,
      );
    });

    const { hub, datasets } = publicDataFor(locale);
    const dataHub = [
      "### Data Hub",
      locale === "fr"
        ? `Données sous licence [CC BY 4.0](${DATA_LICENSE}) avec attribution à The Vibe Company.`
        : `Data licensed under [CC BY 4.0](${DATA_LICENSE}) with attribution to The Vibe Company.`,
      routeListItem(hub.title, absoluteUrl(hub.slug), hub.seoDescription),
      ...datasets.map((page) => {
        const links = extensions.map((ext) =>
          `[${ext.toUpperCase()}](${absoluteUrl(downloadUrl(page, ext))})`
        );
        return [routeListItem(page.title, absoluteUrl(page.slug), page.seoDescription), ...links].join(" ");
      }),
    ].join("\n\n");

    const messages = locale === "fr" ? fr : en;
    // Same title and description as /[locale]/portfolio/[slug] generateMetadata:
    // Quivr uses its own search title, every other project "<name> · <back>".
    const projects = [
      `### ${locale === "fr" ? "Produits" : "Products"}`,
      ...getProjects(locale).map((project) =>
        routeListItem(
          project.slug === QUIVR_SLUG
            ? messages.quivr.metaTitle
            : `${project.name} · ${messages.portfolio.back}`,
          localizedUrl(locale, `/portfolio/${project.slug}`),
          project.slug === QUIVR_SLUG
            ? messages.quivr.metaDescription
            : project.metaDescription,
        ),
      ),
    ].join("\n\n");

    const caseStudies = [
      `### ${locale === "fr" ? "Cas clients" : "Case studies"}`,
      routeListItem(
        messages.caseStudiesPage.back,
        localizedUrl(locale, "/case-studies"),
        messages.caseStudiesPage.metaDescription,
      ),
      ...getCustomers(locale).map((customer) =>
        routeListItem(
          `${customer.client} · ${messages.caseStudiesPage.back}`,
          localizedUrl(locale, `/case-studies/${customer.slug}`),
          customer.metaDescription,
        ),
      ),
    ].join("\n\n");

    const contentSections = getNavContentTypes()
      .map((contentType) => {
        const items = content.filter(
          (item) => item.type === contentType.slug && item.language === locale,
        );

        if (items.length === 0) return null;

        const links = items.map((item) =>
          routeListItem(
            item.title,
            localizedUrl(
              locale,
              `/resources/${getUrlSlugForDbType(item.type)}/${item.slug}`,
            ),
            item.summary,
          ),
        );

        return [
          `### ${contentType.pluralLabel}`,
          contentType.description,
          "",
          ...links,
        ].join("\n");
      })
      .filter((section): section is string => Boolean(section));

    return [
      `## ${locale === "fr" ? "French" : "English"} canonical URLs`,
      "### Core Pages",
      ...corePages,
      dataHub,
      projects,
      caseStudies,
      ...contentSections,
    ].join("\n\n");
  });

  return [
    `# ${SITE_NAME}`,
    `> ${SITE_DESCRIPTION}`,
    "The Vibe Company is an AI-native agency focused on shipping products, internal tools, agent workflows, and practical public writing about building with AI.",
    `Use the canonical URLs below when citing the site. The XML sitemap is available at ${absoluteUrl("/sitemap.xml")}.`,
    ...localizedSections,
  ].join("\n\n");
}
