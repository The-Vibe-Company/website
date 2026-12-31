import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BrandSquare } from "@/components/BrandSquare";
import { CONTACT_EMAIL } from "@/lib/booking";

/**
 * For public buyers who reach the site after reading one of our tenders: what
 * we answer, and the guarantees their specifications ask for. No buyer is
 * named until it has agreed to be. No call button: during a procedure a buyer
 * cannot book one, so the band offers the work and an email instead.
 */
const GUARANTEES = ["accessibility", "privacy", "reversibility", "maintenance"] as const;

export function PublicSector() {
  const t = useTranslations("landing.public");

  return (
    <section aria-labelledby="public-title" className="border-t border-border bg-background">
      <div className="mx-auto grid max-w-[90rem] grid-cols-1 gap-12 px-6 py-24 md:px-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20 lg:px-16 lg:py-32">
        <div>
          <span className="font-mono text-[12px] uppercase tracking-[0.2em] text-muted-foreground">
            <BrandSquare />
            {t("kicker")}
          </span>
          <h2
            id="public-title"
            className="m-0 mt-6 text-balance text-[clamp(2rem,3.4vw,3.25rem)] font-bold leading-[1.02] tracking-[-0.035em] text-foreground"
          >
            {t("titleLine1")}
            <br />
            <span className="text-soft-foreground">{t("titleLine2")}</span>
          </h2>
          <p className="m-0 mt-6 max-w-[36rem] text-[17px] leading-[1.6] text-muted-foreground">{t("intro")}</p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/case-studies"
              className="inline-flex h-[48px] items-center gap-3 rounded-[2px] bg-foreground px-6 text-[15px] font-medium text-background no-underline transition-colors hover:bg-soft-foreground"
            >
              {t("cta")}
              <span aria-hidden="true">→</span>
            </Link>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-[15px] font-medium text-foreground underline decoration-1 underline-offset-[7px] transition-colors hover:text-brand"
            >
              {t("write")}
            </a>
          </div>
        </div>

        <dl className="m-0 grid grid-cols-1 self-start border-t border-border sm:grid-cols-2">
          {GUARANTEES.map((key) => (
            <div key={key} className="border-b border-border py-6 sm:odd:pr-8 sm:even:border-l sm:even:pl-8">
              <dt className="flex items-center font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                <BrandSquare />
                {t(`guarantees.${key}.label`)}
              </dt>
              <dd className="m-0 mt-3 text-[19px] font-semibold leading-[1.3] tracking-[-0.015em] text-foreground">
                {t(`guarantees.${key}.value`)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
