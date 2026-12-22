import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BrandSquare } from "@/components/BrandSquare";
import { RevealItem } from "../RevealItem";
import { OfferSchema } from "./OfferSchema";
import { AGENCY_PARIS_PATHS, HEALTHCARE_AI_PATHS, splitPath } from "@/lib/site";
import { cn } from "@/lib/design-system";

/**
 * The three offers, in the order the work happens: we build the product, we
 * keep it running, and we train the teams that use it. The first two stand
 * under the warm lamp; training sits a step quieter, on a plain card. A small
 * line drawing (OfferSchema.tsx) shows how each one works. Each
 * card carries an id so the footer's "Offers" links land on it.
 */
const OFFERS = [
  { key: "build", id: "developpement", lit: true },
  { key: "maintain", id: "maintenance", lit: true },
  { key: "train", id: "formation", lit: false },
] as const;

export function Offers() {
  const t = useTranslations("landing.offers");
  const tParis = useTranslations("agencyParis");
  const locale = useLocale();

  return (
    <section id="offres" aria-labelledby="offres-title" className="bg-background">
      <div className="mx-auto max-w-[90rem] px-6 py-24 md:px-10 lg:px-16 lg:py-32">
        <span className="font-mono text-[12px] uppercase tracking-[0.2em] text-muted-foreground">
          <BrandSquare />
          {t("kicker")}
        </span>
        <h2
          id="offres-title"
          className="m-0 mt-6 text-[clamp(2.75rem,6.4vw,6rem)] font-bold leading-[0.92] tracking-[-0.045em] text-foreground"
        >
          {t("titleLine1")}
          <br />
          {t("titleLine2")}
        </h2>

        <ol className="m-0 mt-14 grid list-none grid-cols-1 gap-4 p-0 lg:grid-cols-3">
          {OFFERS.map(({ key, id, lit }, i) => {
            const bullets = t.raw(`items.${key}.bullets`) as string[];
            return (
              <RevealItem
                key={key}
                id={id}
                delay={i * 0.08}
                // Side by side, the cards share the row tracks (header, drawing,
                // title, intro, list), so a longer intro never pushes one card's
                // rule and list below its neighbours'.
                className={cn(
                  "relative flex scroll-mt-28 flex-col overflow-hidden border border-border p-7 md:p-9 lg:row-span-5 lg:grid lg:grid-rows-subgrid lg:gap-y-0",
                  lit ? "lamp-card" : "bg-card",
                )}
              >
                <div className="relative flex items-baseline justify-between gap-4">
                  <span className="text-[56px] font-bold leading-none tracking-[-0.05em] text-foreground">0{i + 1}</span>
                  <span className="text-right font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    {t(`items.${key}.tag`)}
                  </span>
                </div>
                <OfferSchema offer={key} label={(part) => t(`items.${key}.schema.${part}`)} className="relative mt-8" />
                <h3 className="relative m-0 mt-8 text-[clamp(1.6rem,2.2vw,2.1rem)] font-bold leading-[1.05] tracking-[-0.03em] text-foreground">
                  {t(`items.${key}.title`)}
                </h3>
                <p className="relative m-0 mt-4 text-[16px] leading-[1.6] text-soft-foreground">{t(`items.${key}.desc`)}</p>
                <ul className="relative m-0 mt-7 flex list-none flex-col gap-2.5 border-t border-border p-0 pt-6">
                  {bullets.map((b) => (
                    <li key={b} className="flex gap-3 text-[14px] leading-[1.5] text-muted-foreground">
                      <span aria-hidden="true" className="mt-[0.55em] h-1.5 w-1.5 shrink-0 bg-brand" />
                      {b}
                    </li>
                  ))}
                </ul>
              </RevealItem>
            );
          })}
        </ol>

        {/* The one sector we name as an expertise. Security is not a sector:
            it is part of every offer above. */}
        <div className="mt-6 flex flex-col gap-3 border border-border px-7 py-6 md:flex-row md:items-center md:gap-8 md:px-9">
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            {t("domainLabel")}
          </span>
          <p className="m-0 flex-1 text-[16px] leading-[1.5] text-foreground">{t("domain")}</p>
          <Link
            href={splitPath(HEALTHCARE_AI_PATHS, locale)}
            className="shrink-0 font-mono text-[11px] uppercase tracking-[0.2em] text-soft-foreground underline decoration-1 underline-offset-4 transition-colors hover:text-foreground"
          >
            {t("domainLink")} →
          </Link>
        </div>

        {/* Tells search engines which page carries the "agency in Paris" query. */}
        <Link
          href={splitPath(AGENCY_PARIS_PATHS, locale)}
          className="mt-10 inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-soft-foreground underline decoration-1 underline-offset-4 transition-colors hover:text-foreground"
        >
          {tParis("homeLink")} →
        </Link>
      </div>
    </section>
  );
}
