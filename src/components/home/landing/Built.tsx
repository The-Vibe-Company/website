import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BrandSquare } from "@/components/BrandSquare";
import { getProjects } from "@/lib/projects";
import { WorkPanels, type WorkKind, type WorkProject, type WorkVisual } from "./WorkPanels";

/**
 * "What we've built": the kinds of product we make, each with its real
 * projects (WorkPanels.tsx), told in one sentence a stranger understands.
 * Apps, software and our own products are real captures; the AI work, which
 * has no screen to show, is drawn in blocks like the offers and signed with
 * its client's logo (ProjectBlocks.tsx). Pictures never mix in a panel. Our
 * own products come last, as the SaaS we build and run ourselves.
 */

const KINDS = ["mobile", "business", "ai", "skills", "saas"] as const;

type ProjectDef = {
  key: string;
  type: (typeof KINDS)[number];
  href: string;
  visual: WorkVisual;
};

const CLIENT_PROJECTS: ProjectDef[] = [
  {
    key: "monkaApp",
    type: "mobile",
    href: "/case-studies/monka",
    visual: { kind: "phone", src: "/images/clients/monka/monka-mobile.png", width: 1320, height: 2868, framed: true },
  },
  {
    key: "ensemble",
    type: "mobile",
    href: "/coup-de-pates-ensemble",
    visual: { kind: "phone", src: "/images/coup-de-pates-ensemble/app-mobile.webp", width: 445, height: 899, framed: false },
  },
  {
    key: "lifeline",
    type: "business",
    href: "/case-studies/monka",
    visual: { kind: "window", src: "/images/clients/monka/lifeline.png", width: 3016, height: 1650 },
  },
  {
    key: "catalogue",
    type: "ai",
    href: "/case-studies/coup-de-pates",
    visual: { kind: "blocks", project: "catalogue", logo: "/images/clients/coup-de-pates.svg" },
  },
  {
    key: "afp",
    type: "ai",
    href: "/case-studies/afp",
    visual: { kind: "blocks", project: "afp", logo: "/images/clients/afp.svg" },
  },
  {
    // Same AI-drafted support replies as LocService; no Zapa case page yet.
    key: "zapa",
    type: "ai",
    href: "/case-studies",
    visual: { kind: "blocks", project: "zapa", logo: "/images/clients/zapa.svg" },
  },
  {
    key: "theodo",
    type: "skills",
    href: "/case-studies/theodo",
    visual: { kind: "blocks", project: "theodo", logo: "/images/clients/theodo.svg" },
  },
];

/** Our own products, with the screens their project pages already use. */
const PRODUCTS: ReadonlyArray<{ slug: string; width: number; height: number }> = [
  { slug: "quivr", width: 1200, height: 630 },
  { slug: "skillpack", width: 1280, height: 772 },
  { slug: "aeom", width: 1600, height: 1000 },
];

export function Built() {
  const t = useTranslations("landing.built");
  const locale = useLocale() === "en" ? "en" : "fr";
  const projects = getProjects(locale);

  const products: WorkProject[] = PRODUCTS.flatMap(({ slug, width, height }) => {
    const p = projects.find((project) => project.slug === slug);
    if (!p) return [];
    // Quivr's page draws its app in code; its social card is the capture.
    const src = p.cover ?? `/projects/quivr-og-${locale}.jpg`;
    return [
      {
        key: slug,
        name: p.name,
        title: t(`products.${slug}.title`),
        caption: t("productCaption"),
        href: `/portfolio/${p.slug}`,
        visual: { kind: "window" as const, src, width, height },
      },
    ];
  });

  const kinds: WorkKind[] = KINDS.map((kind) => ({
    key: kind,
    title: t(`kinds.${kind}.title`),
    projects:
      kind === "saas"
        ? products
        : CLIENT_PROJECTS.filter((p) => p.type === kind).map(({ key, href, visual }) => ({
            key,
            name: t(`slides.${key}.name`),
            title: t(`slides.${key}.title`),
            caption: t(`slides.${key}.caption`),
            href,
            visual,
          })),
  }));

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
          <WorkPanels kinds={kinds} />
        </div>
      </div>
    </section>
  );
}
