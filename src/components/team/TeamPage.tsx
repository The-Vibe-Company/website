import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { BrandSquare } from "@/components/BrandSquare";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { TopNav } from "@/components/TopNav";
import { FinalCTA } from "@/components/home/FinalCTA";
import {
  localizedSocialMetadata,
  localizedUrl,
  splitPath,
  splitPathAlternates,
  TEAM_PATHS,
} from "@/lib/site";
import { breadcrumbList } from "@/lib/structured-data";
import { TEAM_MEMBERS, teamPortrait } from "@/lib/team";
import { TeamMap } from "./TeamMap";
import { TeamPortraits } from "./TeamPortraits";

/**
 * The team page, at /fr/equipe and /en/team: the portraits side by side on
 * the ink, the careers as lines meeting at The Vibe Company, then one card
 * per person on paper, taken from the CVs we send with our tenders.
 */

export async function teamMetadata(locale: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "team" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title: { absolute: title },
    description,
    alternates: splitPathAlternates(locale, TEAM_PATHS),
    ...localizedSocialMetadata({ locale, path: splitPath(TEAM_PATHS, locale), title, description }),
  };
}

type Step = { company: string; role: string; years: string };

const RAIL = "mx-auto max-w-[90rem] px-6 md:px-10 lg:px-16";
const MONO = "font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground";

function Steps({ steps, lit }: { steps: Step[]; lit?: boolean }) {
  return (
    <ol className="m-0 mt-5 list-none border-l border-border-strong p-0">
      {steps.map((step, i) => (
        <li key={`${step.company}-${step.role}`} className="relative pb-6 pl-7 last:pb-0">
          <span
            aria-hidden="true"
            className={`absolute -left-[5px] top-[0.45em] h-[9px] w-[9px] ${lit && i === 0 ? "bg-brand" : "bg-border-strong"}`}
          />
          <span className="flex flex-wrap items-baseline justify-between gap-x-6">
            <span className="text-[18px] font-semibold leading-[1.3] tracking-[-0.015em] text-foreground">{step.company}</span>
            {step.years ? <span className="font-mono text-[12px] tracking-[0.06em] text-muted-foreground">{step.years}</span> : null}
          </span>
          <span className="mt-0.5 block text-[15px] leading-[1.5] text-muted-foreground">{step.role}</span>
        </li>
      ))}
    </ol>
  );
}

export async function TeamPage({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "team" });
  const tFooter = await getTranslations({ locale, namespace: "footer" });
  const breadcrumb = breadcrumbList([
    { name: tFooter("home"), url: localizedUrl(locale) },
    { name: tFooter("team"), url: localizedUrl(locale, splitPath(TEAM_PATHS, locale)) },
  ]);

  return (
    <div data-variant="hybrid" className="flex min-h-screen flex-col bg-background text-foreground">
      <JsonLd data={breadcrumb} />
      <TopNav />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%]"
            style={{ background: "radial-gradient(60% 80% at 50% 100%, rgb(242 115 19 / 0.22), rgb(242 115 19 / 0.05) 55%, transparent 85%)" }}
          />
          <div className={`relative ${RAIL} pt-12 lg:pt-[72px]`}>
            <span className="block font-mono text-[12px] uppercase tracking-[0.2em] text-soft-foreground">
              <BrandSquare />
              {t("kicker")}
            </span>
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-end lg:gap-16">
              <h1 className="m-0 max-w-[13ch] text-[clamp(2.9rem,6vw,6rem)] font-bold leading-[0.92] tracking-[-0.05em] text-foreground">
                {t("title")}
              </h1>
              <p className="m-0 text-[17px] leading-[1.6] text-soft-foreground lg:pb-3">{t("lede")}</p>
            </div>

            <TeamPortraits className="mt-10 border-b-0 lg:mt-12" priority />
          </div>
        </section>

        {/* Too fine to read on a phone; the cards below say the same. */}
        <section aria-labelledby="chemins" className="hidden border-t border-border lg:block">
          <div className={`${RAIL} py-24`}>
            <h2 id="chemins" className="m-0 text-[clamp(2.25rem,4.4vw,4rem)] font-bold leading-[0.96] tracking-[-0.045em] text-foreground">
              {t("map.title")}
            </h2>
            <div className="mt-14">
              <TeamMap t={(key) => t(`map.${key}`)} />
            </div>
          </div>
        </section>

        <div data-surface="paper">
          {TEAM_MEMBERS.map((member) => {
            const skills = t.raw(`members.${member.key}.skills`) as string[];
            const experience = t.raw(`members.${member.key}.experience`) as Step[];
            const education = t.raw(`members.${member.key}.education`) as Step[];
            return (
              <article
                key={member.key}
                id={member.key}
                aria-labelledby={`${member.key}-name`}
                className="scroll-mt-20 border-b border-border bg-background"
              >
                <div className={`${RAIL} grid grid-cols-1 gap-12 py-16 md:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-24`}>
                  <div>
                    <div className="flex items-center gap-5 md:gap-7">
                      <Image
                        src={teamPortrait(member.key)}
                        alt=""
                        width={144}
                        height={144}
                        className="h-24 w-24 shrink-0 rounded-full object-cover md:h-36 md:w-36"
                      />
                      <div>
                        <h2
                          id={`${member.key}-name`}
                          className="m-0 text-[clamp(1.9rem,3.6vw,3.25rem)] font-bold leading-[0.98] tracking-[-0.045em] text-foreground"
                        >
                          {member.name}
                        </h2>
                        <p className="m-0 mt-2.5 text-[15px] leading-[1.4] text-muted-foreground md:text-[17px]">{t(`members.${member.key}.role`)}</p>
                      </div>
                    </div>

                    <h3 className={`m-0 mt-10 font-normal ${MONO}`}>
                      <BrandSquare />
                      {t("onYourProject")}
                    </h3>
                    <p className="m-0 mt-4 max-w-[32em] text-[clamp(1.2rem,1.7vw,1.5rem)] font-medium leading-[1.4] tracking-[-0.015em] text-foreground">
                      {t(`members.${member.key}.project`)}
                    </p>
                    <ul aria-label={t("skills")} className="m-0 mt-7 flex list-none flex-wrap gap-2 p-0">
                      {skills.map((skill) => (
                        <li key={skill} className="border border-border bg-card px-3 py-1.5 text-[13.5px] leading-[1.4] text-soft-foreground">
                          {skill}
                        </li>
                      ))}
                    </ul>
                    {member.linkedin ? (
                      <a
                        href={member.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-8 inline-flex font-mono text-[11px] uppercase tracking-[0.2em] text-foreground underline decoration-1 underline-offset-4 transition-colors hover:text-soft-foreground"
                      >
                        LinkedIn&nbsp;<span aria-hidden="true">↗</span>
                      </a>
                    ) : null}
                  </div>

                  <div>
                    <h3 className={`m-0 font-normal ${MONO}`}>{t("experience")}</h3>
                    <Steps steps={experience} lit />
                    <h3 className={`m-0 mt-10 font-normal ${MONO}`}>{t("education")}</h3>
                    <Steps steps={education} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
