import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BrandSquare } from "@/components/BrandSquare";
import { getProjects } from "@/lib/projects";
import { Showcase, type ShowcaseKind, type ShowcaseSlide, type ShowcaseVisual } from "./Showcase";

/**
 * "What we've built": the kinds of product we make, each shown by a real
 * project (Showcase.tsx). Pictures are real captures only; a project we
 * can't show (AFP, Zapa, Theodo) is stood in for by its client's logo. Our
 * own products close the list as the SaaS we build and run ourselves.
 */

const KINDS = ["mobile", "business", "ai", "skills", "saas"] as const;

type SlideDef = {
  key: string;
  type: (typeof KINDS)[number];
  logo: string;
  href: string;
  visual: ShowcaseVisual;
};

const CLIENT_SLIDES: SlideDef[] = [
  {
    key: "monkaApp",
    type: "mobile",
    logo: "/images/clients/monka.webp",
    href: "/case-studies/monka",
    visual: { kind: "phone", src: "/images/clients/monka/monka-mobile.png", width: 1320, height: 2868, framed: true },
  },
  {
    key: "ensemble",
    type: "mobile",
    logo: "/images/clients/coup-de-pates.svg",
    href: "/coup-de-pates-ensemble",
    visual: { kind: "phone", src: "/images/coup-de-pates-ensemble/app-mobile.webp", width: 445, height: 899, framed: false },
  },
  {
    key: "lifeline",
    type: "business",
    logo: "/images/clients/monka.webp",
    href: "/case-studies/monka",
    visual: { kind: "window", src: "/images/clients/monka/lifeline.png", width: 3016, height: 1650 },
  },
  {
    key: "catalogue",
    type: "ai",
    logo: "/images/clients/coup-de-pates.svg",
    href: "/case-studies/coup-de-pates",
    visual: { kind: "window", src: "/images/clients/coup-de-pates/relecture-catalogue.webp", width: 1600, height: 1003 },
  },
  {
    key: "afp",
    type: "ai",
    logo: "/images/clients/afp.svg",
    href: "/case-studies/afp",
    visual: { kind: "logo", logo: "/images/clients/afp.svg" },
  },
  {
    // Same AI-drafted support replies as LocService; no Zapa case page yet.
    key: "zapa",
    type: "ai",
    logo: "/images/clients/zapa.svg",
    href: "/case-studies",
    visual: { kind: "logo", logo: "/images/clients/zapa.svg" },
  },
  {
    key: "theodo",
    type: "skills",
    logo: "/images/clients/theodo.svg",
    href: "/case-studies/theodo",
    visual: { kind: "logo", logo: "/images/clients/theodo.svg" },
  },
];

/** Our own products, with the screens their project pages already use. */
const PRODUCT_SLIDES: ReadonlyArray<{ slug: string; width: number; height: number }> = [
  { slug: "quivr", width: 1200, height: 630 },
  { slug: "skillpack", width: 1280, height: 772 },
  { slug: "aeom", width: 1600, height: 1000 },
];

export function Built() {
  const t = useTranslations("landing.built");
  const locale = useLocale() === "en" ? "en" : "fr";
  const projects = getProjects(locale);

  const kinds: ShowcaseKind[] = KINDS.map((key) => ({
    key,
    title: t(`kinds.${key}.title`),
  }));

  const slides: ShowcaseSlide[] = [
    ...CLIENT_SLIDES.map(({ key, type, logo, href, visual }) => ({
      type,
      name: t(`slides.${key}.name`),
      title: t(`slides.${key}.title`),
      caption: t(`slides.${key}.caption`),
      logo,
      tone: true,
      href,
      visual,
    })),
    ...PRODUCT_SLIDES.flatMap(({ slug, width, height }) => {
      const p = projects.find((project) => project.slug === slug);
      if (!p) return [];
      // Quivr's page draws its app in code; its social card is the capture.
      const src = p.cover ?? `/projects/quivr-og-${locale}.jpg`;
      return [
        {
          type: "saas",
          name: p.name,
          title: t(`products.${slug}.title`),
          caption: t("productCaption", { tag: p.tag }),
          logo: p.logo,
          tone: false,
          href: `/portfolio/${p.slug}`,
          visual: { kind: "window" as const, src, width, height },
        },
      ];
    }),
  ];

  return (
    <section id="realisations" aria-labelledby="realisations-title" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-[90rem] px-6 py-20 md:px-10 lg:px-16 lg:py-24">
        <span className="font-mono text-[12px] uppercase tracking-[0.2em] text-muted-foreground">
          <BrandSquare />
          {t("kicker")}
        </span>
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <h2
            id="realisations-title"
            className="m-0 text-[clamp(2.5rem,4.8vw,4.5rem)] font-bold leading-[0.95] tracking-[-0.045em] text-foreground"
          >
            {t("title")}
          </h2>
          <Link
            href="/case-studies"
            className="self-start font-mono text-[11px] uppercase tracking-[0.2em] text-soft-foreground underline decoration-1 underline-offset-4 transition-colors hover:text-foreground lg:mb-2 lg:self-auto"
          >
            {t("seeAll")} →
          </Link>
        </div>

        <div className="mt-9">
          <Showcase
            kinds={kinds}
            slides={slides}
            labels={{ read: t("read"), prev: t("prev"), next: t("next"), carousel: t("carousel") }}
          />
        </div>
      </div>
    </section>
  );
}
