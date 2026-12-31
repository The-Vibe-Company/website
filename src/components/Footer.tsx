"use client";

import { ArrowUpRight } from "lucide-react";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { FOOTER_OFFERINGS } from "@/lib/footer-offerings";
import { PRIORITY_ARTICLES } from "@/lib/priority-articles";
import { DATA_HUBS, ABOUT_PATHS, CONTACT_PATHS, HEALTHCARE_AI_PATHS, PRIVACY_PATHS, splitPath, TEAM_PATHS, TOOLS_PATHS } from "@/lib/site";

interface NavLink {
  label: string;
  href: string;
  external?: boolean;
}


const ELSEWHERE_LINKS: NavLink[] = [
  {
    label: "GitHub",
    href: "https://github.com/The-Vibe-Company",
    external: true,
  },
];

const buildYear = new Date().getUTCFullYear();

// Google's official "Add to favorites" (Preferred Sources) button:
// https://developers.google.com/search/docs/appearance/favorites
const GOOGLE_FAVORITES_SCRIPT = "https://news.google.com/swg/js/v1/publisher.js";

// Size of the official dark button as measured in Chrome (40px tall, label
// length set by data-lang), reserved up front so the footer does not shift
// when the widget paints after the lazily loaded script. The wrapper also
// resets the meta row's uppercase and letter-spacing, which would otherwise
// inherit into the widget's shadow DOM and stretch the official label.
const GOOGLE_FAVORITES_MIN_WIDTH = {
  fr: "min-w-[250px]",
  en: "min-w-[218px]",
} as const;

type PreferredSourceApi = { init: () => void };
type PreferredSourceQueue = { push: (cb: (api: PreferredSourceApi) => void) => unknown };

function GoogleFavoritesButton({ locale, onView }: { locale: "fr" | "en"; onView: boolean }) {
  // `onView` holds Google's script back until the button is about to show.
  const slot = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(!onView);
  useEffect(() => {
    if (near) return;
    const seen = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "400px" },
    );
    seen.observe(slot.current!);
    return () => seen.disconnect();
  }, [near]);

  // publisher.js inflates the buttons present when it loads. The footer
  // remounts on client-side navigations, so ask the library (through its
  // documented PREFERRED_SOURCE queue) to inflate new ones too; init() skips
  // buttons it has already inflated.
  useEffect(() => {
    const w = window as unknown as { PREFERRED_SOURCE?: PreferredSourceQueue };
    w.PREFERRED_SOURCE = w.PREFERRED_SOURCE ?? (([] as unknown) as PreferredSourceQueue);
    w.PREFERRED_SOURCE.push((api) => api.init());
  }, [locale]);

  return (
    <div ref={slot} className={`flex h-10 items-center normal-case tracking-normal ${GOOGLE_FAVORITES_MIN_WIDTH[locale]}`}>
      <div key={locale} google-add-preferred-source-btn="" data-theme="dark" data-lang={locale} />
      {near && <Script id="google-favorites" src={GOOGLE_FAVORITES_SCRIPT} strategy="lazyOnload" />}
    </div>
  );
}

function FooterLink({ link }: { link: NavLink }) {
  const className =
    "inline-flex items-center gap-1.5 py-1.5 text-sm text-background/85 transition-opacity hover:opacity-70 md:py-0";
  if (link.external) {
    return (
      <a
        href={link.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {link.label}
        {/* A drawn icon rather than the ↗ glyph, which rendered thin, pale
            and off the baseline. */}
        <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" className="text-background/50" />
      </a>
    );
  }
  return (
    <Link href={link.href} className={className}>
      {link.label}
    </Link>
  );
}

export function Footer({
  showPriorityArticles = false,
  favoritesOnView = false,
}: {
  showPriorityArticles?: boolean;
  /** Load Google's favorites script when the button nears the screen, not with the page. */
  favoritesOnView?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("footer");
  const tNav = useTranslations("nav");

  // Same sections as the top nav, so both cover every key page. "Case studies"
  // reuses the nav label (no extra footer translation key).
  // "About" and "Privacy" have a translated URL segment (/en/about,
  // /fr/a-propos), so their href is picked per language.
  const siteLinks: NavLink[] = [
    { label: t("home"), href: "/" },
    { label: t("about"), href: splitPath(ABOUT_PATHS, locale) },
    { label: t("team"), href: splitPath(TEAM_PATHS, locale) },
    { label: t("contact"), href: splitPath(CONTACT_PATHS, locale) },
    { label: t("portfolio"), href: "/portfolio" },
    { label: tNav("caseStudies"), href: "/case-studies" },
    { label: t("resources"), href: "/resources" },
    { label: t("tools"), href: splitPath(TOOLS_PATHS, locale) },
    ...(showPriorityArticles
      ? PRIORITY_ARTICLES[locale === "fr" ? "fr" : "en"].map(({ key, slug }) => ({
          label: t(`priorityArticles.${key}`),
          href: `/resources/articles/${slug}`,
        }))
      : []),
  ];

  const fr = locale === "fr";
  const dataLinks: NavLink[] = [
    { label: "Data Hub", href: "/data" },
    ...DATA_HUBS[fr ? "fr" : "en"].pages.map(({ title, url }) => ({
      label: title,
      href: url.slice(3),
    })),
  ];

  // The three homepage offers (their cards carry these anchors) and the one
  // sector we name as an expertise.
  const offerLinks: NavLink[] = [
    { label: t("offers.development"), href: "/#developpement" },
    { label: t("offers.maintenance"), href: "/#maintenance" },
    { label: t("offers.training"), href: "/#formation" },
    { label: t("offers.health"), href: splitPath(HEALTHCARE_AI_PATHS, locale) },
  ];

  // The specialist landings, kept for search engines; healthcare is already
  // linked from the offers column.
  const expertiseLinks: NavLink[] = FOOTER_OFFERINGS.filter(({ key }) => key !== "healthcareAi").map(({ key, paths }) => ({
    label: t(`offerings.${key}`),
    href: splitPath(paths, locale),
  }));

  return (
    <footer data-surface="inverse" className="border-t border-border bg-foreground text-background">
      <div className="mx-auto max-w-[90rem] px-6 pb-6 pt-12 md:px-10 lg:px-16 md:pt-20">
        {/* On a phone the link lists sit two by two under the wordmark:
            stacked, the footer alone ran past a full screen. */}
        <div className="mb-12 grid grid-cols-2 gap-x-6 gap-y-10 md:mb-16 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1.3fr] lg:gap-8">
          <div className="col-span-2 flex flex-col lg:col-span-1">
            <h2 className="m-0 mb-4 text-5xl font-bold leading-[0.9] tracking-[-0.04em] md:text-[56px]">
              The Vibe Co.
            </h2>
            <p className="m-0 mb-4 max-w-[280px] text-sm text-background/60">
              {t("tagline")}
            </p>
            <a
              href="mailto:founders@thevibecompany.co"
              className="font-mono text-xs text-background underline underline-offset-4 hover:opacity-70"
            >
              founders@thevibecompany.co
            </a>
          </div>

          <div>
            <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-background/60">
              {t("siteHeading")}
            </div>
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0 md:gap-2">
              {siteLinks.map((link) => (
                <li key={link.href}>
                  <FooterLink link={link} />
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-background/60">
              {t("offeringsHeading")}
            </div>
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0 md:gap-2">
              {offerLinks.map((link) => (
                <li key={link.href}>
                  <FooterLink link={link} />
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-background/60">
              {t("expertiseHeading")}
            </div>
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0 md:gap-2">
              {expertiseLinks.map((link) => (
                <li key={link.href}>
                  <FooterLink link={link} />
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 lg:col-span-1">
            <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-background/60">
              Data
            </div>
            <ul className="m-0 mb-8 grid grid-cols-2 lg:grid-cols-1 list-none gap-x-6 gap-y-1 p-0 md:gap-2">
              {dataLinks.map((link) => (
                <li key={link.href}>
                  <FooterLink link={link} />
                </li>
              ))}
            </ul>
            <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-background/60">
              {t("elsewhereHeading")}
            </div>
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0 md:gap-2">
              {ELSEWHERE_LINKS.map((link) => (
                <li key={link.label}>
                  <FooterLink link={link} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-background/15 pt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-background/50">
          <span>© {buildYear} THE VIBE COMPANY</span>
          <Link
            href={splitPath(PRIVACY_PATHS, locale)}
            className="underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
          >
            {t("privacy")}
          </Link>
          <span>YC W24 · {t("madeInFrance")}</span>
          <span>{t("builtWithAi")} · {t("openToProjects")}</span>
          <GoogleFavoritesButton locale={locale === "fr" ? "fr" : "en"} onView={favoritesOnView} />
        </div>
      </div>
    </footer>
  );
}
