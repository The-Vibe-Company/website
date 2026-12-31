import { useTranslations } from "next-intl";
import { BOOKING_URL, CONTACT_EMAIL, bookingLocation } from "@/lib/booking";
import { BrandSquare } from "@/components/BrandSquare";
import { CaptureLink } from "@/components/CaptureLink";

/**
 * The band every page ends on: one large question on the ink, in an orange
 * light rising from the floor, and the way to answer it (a call or an email).
 *
 * A server component: the copy is read on the server (so a landing's own
 * namespace never travels to the client), and only the two tracked links are
 * hydrated.
 */
export function FinalCTA({
  action,
  rail = "wide",
  namespace = "finalCta",
}: {
  action?: { text: string; label: string; url: string };
  /** The page's own content width, so the copy lines up with it. */
  rail?: "wide" | "narrow";
  /** A landing can bring its own closing line; same keys as `finalCta`,
   *  plus an optional `text` set under the title. */
  namespace?: string;
}) {
  const t = useTranslations(namespace);

  return (
    <section id="contact" className="relative overflow-hidden border-t border-border bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(70% 90% at 72% 115%, rgb(242 115 19 / 0.34), rgb(242 115 19 / 0.08) 55%, transparent 82%)" }}
      />
      <div
        className={`relative mx-auto grid grid-cols-1 gap-12 px-6 py-24 md:px-10 md:py-28 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16 lg:px-16 lg:py-36 ${
          rail === "narrow" ? "max-w-[80rem]" : "max-w-[90rem]"
        }`}
      >
        <div>
          <span className="font-mono text-[12px] uppercase tracking-[0.2em] text-soft-foreground">
            <BrandSquare />
            {t("kicker")}
          </span>
          <h2 className="m-0 mt-6 text-[clamp(3.1rem,8vw,8.25rem)] font-bold leading-[0.88] tracking-[-0.055em] text-foreground">
            {t("titleLine1")}
            <br />
            {t("titleLine2")}
          </h2>
          {action || t.has("text") ? (
            <p className="m-0 mt-7 max-w-[34rem] text-[17px] leading-[1.6] text-soft-foreground md:text-[19px]">{action?.text ?? t("text")}</p>
          ) : null}
        </div>
        <div className="flex flex-col items-start gap-6 lg:items-end lg:pb-2">
          <CaptureLink
            href={action?.url ?? BOOKING_URL}
            {...bookingLocation("cta_final")}
            event="contact_cta_clicked"
            properties={{ location: "final_cta" }}
            className="group inline-flex h-[60px] items-center gap-3 rounded-[2px] bg-foreground px-7 text-[17px] font-medium text-background shadow-[0_18px_70px_-14px_rgba(242,115,19,0.75)] transition-colors hover:bg-soft-foreground"
          >
            {action?.label ?? t("bookCall")}
            <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </CaptureLink>
          {action ? null : (
            <CaptureLink
              href={`mailto:${CONTACT_EMAIL}`}
              event="get_in_touch_clicked"
              properties={{ location: "final_cta" }}
              aria-label={`${t("emailLabel")} ${CONTACT_EMAIL}`}
              className="font-mono text-[13px] tracking-[0.03em] text-foreground underline decoration-1 underline-offset-4 transition-colors hover:text-brand"
            >
              {CONTACT_EMAIL}
            </CaptureLink>
          )}
        </div>
      </div>
    </section>
  );
}
