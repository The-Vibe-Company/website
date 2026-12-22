import { ABOUT_PATHS, splitPath, type SplitPaths } from "@/lib/site";

/**
 * The site's sections, in the bar and in the mobile menu alike: the work
 * first, then our products, the resources and who we are. "About" has a
 * translated URL segment (/fr/a-propos, /en/about), so its href is picked
 * per language.
 */
const NAV_ITEMS: ReadonlyArray<{ key: "caseStudies" | "portfolio" | "resources" | "about"; href: string | SplitPaths }> = [
  { key: "caseStudies", href: "/case-studies" },
  { key: "portfolio", href: "/portfolio" },
  { key: "resources", href: "/resources" },
  { key: "about", href: ABOUT_PATHS },
];

export function navItemsFor(locale: string) {
  return NAV_ITEMS.map(({ key, href }) => ({ key, href: typeof href === "string" ? href : splitPath(href, locale) }));
}
