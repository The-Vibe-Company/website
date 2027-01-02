import { SeriesPanel } from "./SeriesPanel";
import { Plus } from "lucide-react";
import { FinalCTA } from "@/components/home/FinalCTA";
import { dataFor, incomingDataLinks, toPublicDataset } from "@/lib/data-hub";
import { explorerProps } from "@/lib/data-explorer";
import { reader, type Reader } from "@/lib/data-reader";
import { Comb, CombSource } from "./chapter";
import { Hero } from "./hero/Hero";
import { Explorer } from "./live";
import { Method } from "./Method";
import { Rail } from "./Rail";
import { Band, Head, type Section } from "./parts";
import { Shell } from "./Shell";
import { STORIES } from "./stories";
import "./pages.css";

function Faq({ r }: { r: Reader }) {
  return (
    <div className="dh-faq">
      <h2 id="faq-title">FAQ</h2>
      <div>
        {r.data.faq.map(({ q, a }) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={20} aria-hidden />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

function Related({ r, slug }: { r: Reader; slug: string }) {
  const { t, data } = r;
  const { hub, datasets } = dataFor(data.locale);
  const source = datasets.find((d) => d.slug === slug)!;
  const links = [
    ...new Map(
      [
        ...source.internalLinks.fromThisPage,
        ...incomingDataLinks(data.locale, slug),
      ].map((link) => [link.url, link]),
    ).values(),
  ];
  const at = datasets.indexOf(source);
  // Start from the next dataset, so following the first link tours them all.
  const others = datasets
    .map((_, i) => datasets[(at + 1 + i) % datasets.length])
    .slice(0, -1);
  return (
    <>
      <Head
        id="related"
        kicker={t("À lire aussi", "Further reading")}
        title={t("Les autres spectres", "The other spectra")}
        lede={
          <>
            {links.map(({ url, anchor }, i) => (
              <span key={url}>
                {i > 0 && ", "}
                <a className="dh-link" href={url}>
                  {anchor}
                </a>
              </span>
            ))}
          </>
        }
      />
      <ul className="dh-others">
        {others.map((d) => {
          const page = hub.pages.find((p) => p.url === d.slug)!;
          return (
            <li key={d.slug}>
              <a href={d.slug}>
                <span>{page.title}</span>
                <Comb data={toPublicDataset(d)} lit={(line) => line.top} />
                <small>
                  {d.statsCount} {t("chiffres sourcés", "sourced figures")}
                </small>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function DataPage({ locale, slug }: { locale: string; slug: string }) {
  const { hub, datasets } = dataFor(locale);
  const data = toPublicDataset(datasets.find((d) => d.slug === slug)!);
  const r = reader(data);
  const { t } = r;
  const key = hub.pages.find((p) => p.url === slug)!.id;
  const sections = STORIES[key](r).map((s) => ({ ...s, id: r.anchor(s.id) }));
  const names = Object.fromEntries(sections.map((s) => [s.id, s.nav]));
  const bands: Section[] = [
    ...sections,
    {
      id: "observations",
      nav: t("Comparer et citer", "Compare and cite"),
      body: <SeriesPanel locale={locale} dataset={key} />,
    },
    {
      id: "explorer",
      nav: t("Tous les chiffres", "All the figures"),
      body: (
        <Head
          id="explorer"
          kicker={t("Explorateur de données", "Data explorer")}
          title={t("Tous les chiffres, un par un", "Every figure, one by one")}
          lede={t(
            "Cherchez, filtrez, triez sur plusieurs colonnes, comparez deux ou trois lignes. Chaque chiffre renvoie à sa source.",
            "Search, filter, sort on several columns, compare two or three rows. Every figure links to its source.",
          )}
        />
      ),
      wide: (
        <div
          className="dh-wide"
          style={{ "--rows": data.statsCount } as React.CSSProperties}
        >
          <Explorer {...explorerProps(data, names, [...r.sent.values()])} />
        </div>
      ),
    },
    {
      id: "method",
      nav: t("Méthode et exports", "Method and exports"),
      body: <Method r={r} />,
    },
    {
      id: "faq",
      nav: "FAQ",
      body: <Faq r={r} />,
    },
    {
      id: "related",
      nav: t("À lire aussi", "Further reading"),
      body: <Related r={r} slug={slug} />,
    },
  ];
  return (
    <Shell page={data}>
      <Hero r={r} id={key} />
      <CombSource data={data} />
      <div className="dh-body">
        <Rail
          label={t("Chapitres de la page", "Chapters of the page")}
          items={bands.map(({ id, nav }) => ({ id, nav }))}
        />
        {/* Ink, paper, ink: one screen of each, from the first band to the last. */}
        {bands.map((section, i) => (
          <Band key={section.id} section={section} paper={i % 2 === 1} />
        ))}
      </div>
      <FinalCTA action={data.cta} />
    </Shell>
  );
}
