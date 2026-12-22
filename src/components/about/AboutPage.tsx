import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { BrandSquare } from "@/components/BrandSquare";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { TopNav } from "@/components/TopNav";
import { Backers } from "@/components/home/Backers";
import { FinalCTA } from "@/components/home/FinalCTA";
import { Clientele } from "@/components/home/landing/Clientele";
import { TeamPortraits } from "@/components/team/TeamPortraits";
import { Link } from "@/i18n/navigation";
import {
  ABOUT_FACT_KEYS,
  ABOUT_FAQ_KEYS,
  ABOUT_LESSON_KEYS,
  ABOUT_ORIGIN_ARTICLE_LOCALE,
  ABOUT_ORIGIN_ARTICLE_PATH,
  ABOUT_STORY,
  ABOUT_TEAM,
} from "@/lib/about";
import {
  ABOUT_PATHS,
  localizedPath,
  localizedSocialMetadata,
  localizedUrl,
  splitPath,
  splitPathAlternates,
  TEAM_PATHS,
} from "@/lib/site";
import { breadcrumbList, faqPageSchema } from "@/lib/structured-data";
import { AboutBookingCta } from "./AboutBookingCta";
import { StarCurve } from "./StarCurve";

/**
 * The About page, served at /fr/a-propos and /en/about. Both routes render
 * this component; each declares the other through hreflang.
 *
 * It tells the one thing no other page does: where the company comes from
 * (Quivr, drawn as its real star curve), and what that changes for a client.
 * The offers, the work and the careers have their own pages. Every date is
 * public (GitHub, the announcement article) or confirmed by the founders.
 */

export async function aboutMetadata(locale: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "about" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  const path = splitPath(ABOUT_PATHS, locale);

  return {
    // Absolute, not the layout template: the brand is already in the title,
    // and "… (YC W24) | The Vibe Company" would say it twice.
    title: { absolute: title },
    description,
    alternates: splitPathAlternates(locale, ABOUT_PATHS),
    ...localizedSocialMetadata({ locale, path, title, description }),
  };
}

const SECTION = "mx-auto max-w-[90rem] px-6 md:px-10 lg:px-16";
const BAND = `${SECTION} py-20 md:py-24 lg:py-28`;
const H2 = "m-0 text-balance font-bold text-foreground text-[clamp(2.25rem,4.6vw,4.25rem)] leading-[0.96] tracking-[-0.045em]";
const MONO = "font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground";
const LINK =
  "inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-foreground underline decoration-1 underline-offset-4 transition-colors hover:text-soft-foreground";

export async function AboutPage({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "about" });
  const tFooter = await getTranslations({ locale, namespace: "footer" });
  const teamPath = splitPath(TEAM_PATHS, locale);
  const breadcrumb = breadcrumbList([
    { name: tFooter("home"), url: localizedUrl(locale) },
    { name: tFooter("about"), url: localizedUrl(locale, splitPath(ABOUT_PATHS, locale)) },
  ]);
  const faq = faqPageSchema(
    ABOUT_FAQ_KEYS.map((key) => ({
      question: t(`faq.items.${key}.q`),
      answer: t(`faq.items.${key}.a`),
    })),
  );

  return (
    <div data-variant="hybrid" className="flex min-h-screen flex-col bg-background text-foreground">
      <JsonLd data={breadcrumb} />
      <JsonLd data={faq} />
      <TopNav />
      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* 1. The claim, and the story that backs it: one ink scene. */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(60% 55% at 78% 62%, rgb(242 115 19 / 0.17), rgb(242 115 19 / 0.04) 55%, transparent 80%)" }}
          />
          <div className={`relative ${SECTION} pb-20 pt-12 md:pb-24 lg:pt-[72px]`}>
            <span className="block font-mono text-[12px] uppercase tracking-[0.2em] text-soft-foreground">
              <BrandSquare />
              {t("kicker")}
            </span>
            <h1 className="m-0 mt-7 max-w-[21ch] text-balance text-[clamp(2.7rem,6vw,6rem)] font-bold leading-[0.93] tracking-[-0.05em] text-foreground">
              {t("title")}
            </h1>
            <div className="mt-8 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
              <div>
                <p className="m-0 max-w-[38rem] text-[17px] leading-[1.6] text-soft-foreground md:text-[19px]">{t("lede")}</p>
                <AboutBookingCta lit showResponse={false} />
              </div>
              <Backers className="shrink-0 flex-wrap gap-x-10 lg:pb-2" />
            </div>

            <h2 className="m-0 mt-20 text-[clamp(1.6rem,2.4vw,2.25rem)] font-bold leading-[1.05] tracking-[-0.035em] text-foreground lg:mt-24">
              {t("story.title")}
            </h2>
            <div className="mt-8">
              <StarCurve moments={ABOUT_STORY.map(({ day }) => day)} alt={t("story.alt")} unit={t("story.unit")} />
            </div>
            <ol className="m-0 mt-10 grid list-none grid-cols-1 gap-x-8 gap-y-8 p-0 sm:grid-cols-2 lg:grid-cols-5">
              {ABOUT_STORY.map(({ key }, i) => (
                <li key={key} className="flex gap-4 lg:block">
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] bg-foreground font-mono text-[13px] font-semibold text-background"
                  >
                    {i + 1}
                  </span>
                  <span className="block lg:mt-4">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{t(`story.moments.${key}.date`)}</span>
                    <span className="mt-1.5 block text-[19px] font-bold leading-[1.15] tracking-[-0.025em] text-foreground">
                      {t(`story.moments.${key}.title`)}
                    </span>
                    <span className="mt-2 block text-[14.5px] leading-[1.5] text-muted-foreground">{t(`story.moments.${key}.text`)}</span>
                  </span>
                </li>
              ))}
            </ol>
            <Link href={ABOUT_ORIGIN_ARTICLE_PATH} locale={ABOUT_ORIGIN_ARTICLE_LOCALE} className={`mt-10 ${LINK}`}>
              {t("story.link")}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <div data-surface="paper">
          {/* 2. What it changes for a client. */}
          <section className="border-b border-border bg-background">
            <div className={BAND}>
              <h2 className={H2}>{t("lessons.title")}</h2>
              <ul className="m-0 mt-12 grid list-none grid-cols-1 border-t border-border-strong p-0 lg:mt-14 lg:grid-cols-3">
                {ABOUT_LESSON_KEYS.map((key) => (
                  <li
                    key={key}
                    className="border-b border-border py-8 lg:border-b-0 lg:border-l lg:px-9 lg:py-9 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
                  >
                    <h3 className="m-0 text-balance text-[clamp(1.5rem,2.1vw,2rem)] font-bold leading-[1.08] tracking-[-0.035em] text-foreground">
                      {t(`lessons.items.${key}.title`)}
                    </h3>
                    <p className="m-0 mt-4 text-[16px] leading-[1.6] text-muted-foreground">{t(`lessons.items.${key}.text`)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <Clientele />
        </div>

        {/* 3. The people, who have their own page. */}
        <section className="relative overflow-hidden">
          <div className={`relative ${BAND}`}>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <h2 className={H2}>{t("people.title")}</h2>
              <Link href={teamPath} className={`shrink-0 self-start lg:mb-2 lg:self-auto ${LINK}`}>
                {t("people.link")}
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <TeamPortraits base={localizedPath(locale, teamPath)} className="mt-10 lg:mt-12" />
          </div>
        </section>

        {/* 4. The practical part: questions first, then the company's card. */}
        <div data-surface="paper">
          <section className={`${BAND} grid grid-cols-1 gap-16 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-24`}>
            <div>
              <h2 className={H2}>{t("faq.title")}</h2>
              <div className="mt-10 border-t border-border-strong">
                {ABOUT_FAQ_KEYS.map((key, i) => (
                  <details key={key} open={i === 0} className="group border-b border-border">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[19px] font-semibold leading-[1.25] tracking-[-0.02em] text-foreground [&::-webkit-details-marker]:hidden md:text-[21px]">
                      {t(`faq.items.${key}.q`)}
                      <span aria-hidden="true" className="relative h-4 w-4 shrink-0">
                        <span className="absolute left-0 top-[7px] h-[2px] w-4 bg-brand" />
                        <span className="absolute left-[7px] top-0 h-4 w-[2px] bg-brand group-open:hidden" />
                      </span>
                    </summary>
                    <p className="m-0 max-w-[62ch] pb-7 text-[16px] leading-[1.6] text-muted-foreground">{t(`faq.items.${key}.a`)}</p>
                  </details>
                ))}
              </div>
            </div>

            <div>
              <h2 className={`m-0 font-normal ${MONO}`}>
                <BrandSquare />
                {t("facts.title")}
              </h2>
              <dl className="m-0 mt-6 border-t border-border">
                {ABOUT_FACT_KEYS.map((key) => (
                  <div key={key} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-4 border-b border-border py-3.5">
                    <dt className="text-[14px] leading-[1.5] text-muted-foreground">{t(`facts.rows.${key}`)}</dt>
                    <dd className="m-0 text-[15px] leading-[1.5] text-foreground">
                      {key === "founders"
                        ? ABOUT_TEAM.map((member, i) => (
                            <span key={member.key}>
                              {i > 0 ? ", " : null}
                              <a
                                href={member.linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-foreground underline decoration-1 underline-offset-4 hover:text-soft-foreground"
                              >
                                {member.name}
                              </a>
                            </span>
                          ))
                        : t(`facts.values.${key}`)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        </div>

        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
