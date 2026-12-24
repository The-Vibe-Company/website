import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { BrandSquare } from "@/components/BrandSquare";
import { Link } from "@/i18n/navigation";
import { splitPath, TEAM_PATHS } from "@/lib/site";
import { TEAM_MEMBERS, teamAvatar } from "@/lib/team";

/**
 * How a project runs, between the offers and the work: a plain title, one
 * line saying the same team stays on it, then the steps as one short line
 * (an optional audit first, drawn with an empty square), then the faces
 * of that team, leading to their page. An ink band in the orange light, like the client quote.
 */

const STEPS = ["audit", "scope", "mockups", "build", "launch", "maintain", "train"] as const;

export function Journey() {
  const t = useTranslations("landing.journey");
  const locale = useLocale();

  return (
    <section aria-labelledby="parcours-title" className="relative overflow-hidden border-y border-border bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(55% 75% at 22% 60%, rgb(242 115 19 / 0.14), rgb(242 115 19 / 0.04) 55%, transparent 80%)",
        }}
      />
      <div className="relative mx-auto max-w-[90rem] px-6 py-20 md:px-10 lg:px-16 lg:py-28">
        <span className="font-mono text-[12px] uppercase tracking-[0.2em] text-muted-foreground">
          <BrandSquare />
          {t("kicker")}
        </span>
        <h2
          id="parcours-title"
          className="m-0 mt-6 text-balance text-[clamp(2.25rem,4.6vw,4.25rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-foreground"
        >
          {t("title")}
        </h2>
        <p className="m-0 mt-5 text-[17px] leading-[1.6] text-soft-foreground md:text-[19px]">{t("lede")}</p>

        <ol
          aria-label={t("stepsLabel")}
          className="m-0 mt-14 grid list-none grid-cols-2 gap-y-8 border-t border-border-strong p-0 sm:grid-cols-4 lg:grid-cols-7"
        >
          {STEPS.map((step, i) => {
            const optional = step === "audit";
            return (
              <li key={step} className="relative pr-4 pt-6">
                <span
                  aria-hidden="true"
                  className={`absolute -top-[5px] left-0 h-2.5 w-2.5 ${optional ? "border border-brand bg-background" : "bg-brand"}`}
                />
                <span className="block font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  {optional ? t("optional") : `0${i}`}
                </span>
                <span
                  className={`mt-2 block text-[19px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[21px] ${optional ? "text-soft-foreground" : "text-foreground"}`}
                >
                  {t(`steps.${step}`)}
                </span>
              </li>
            );
          })}
        </ol>

        <Link
          href={splitPath(TEAM_PATHS, locale)}
          className="group mt-14 inline-flex items-center gap-5 text-foreground no-underline"
        >
          <span aria-hidden="true" className="flex -space-x-3">
            {TEAM_MEMBERS.map((member) => (
              <Image
                key={member.key}
                src={teamAvatar(member.key)}
                alt=""
                width={56}
                height={56}
                className="h-12 w-12 rounded-full border-2 border-background object-cover md:h-14 md:w-14"
              />
            ))}
          </span>
          <span className="text-[17px] font-semibold tracking-[-0.01em] underline decoration-1 underline-offset-[6px] transition-colors group-hover:text-brand">
            {t("teamLink")}&nbsp;<span aria-hidden="true">→</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
