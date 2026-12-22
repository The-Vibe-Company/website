import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BrandSquare } from "@/components/BrandSquare";
import { RevealItem } from "../RevealItem";
import { OfferBlocks } from "./OfferBlocks";
import { AGENCY_PARIS_PATHS, HEALTHCARE_AI_PATHS, splitPath } from "@/lib/site";

/**
 * The three offers, in the order the work happens: we build the product, we
 * keep it running, and we train the teams that use it. One picture each, a
 * construction in blocks (OfferBlocks.tsx), a name and two lines. Each card
 * carries an id so the footer's "Offers" links land on it.
 */
const OFFERS = [
  { key: "build", id: "developpement" },
  { key: "maintain", id: "maintenance" },
  { key: "train", id: "formation" },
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

        <ol className="m-0 mt-12 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3">
          {OFFERS.map(({ key, id }, i) => (
            <RevealItem key={key} id={id} delay={i * 0.08} className="flex scroll-mt-28 flex-col border border-border bg-card">
              <div className="bg-border/60 px-4 md:px-0">
                <OfferBlocks offer={key} />
              </div>
              <div className="p-7 lg:p-9">
                <h3 className="m-0 text-[clamp(1.6rem,2.3vw,2.1rem)] font-bold leading-[1.05] tracking-[-0.035em] text-foreground">
                  {t(`items.${key}.title`)}
                </h3>
                <p className="m-0 mt-4 text-[16px] leading-[1.6] text-soft-foreground">{t(`items.${key}.desc`)}</p>
              </div>
            </RevealItem>
          ))}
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
