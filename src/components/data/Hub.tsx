import { SeriesPanel } from "./SeriesPanel";
import type { ReactNode } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { BrandSquare } from "@/components/BrandSquare";
import {
  datasetToMarkdown,
  downloadUrl,
  extensions,
  freshness,
  publicDataFor,
} from "@/lib/data-hub";
import { excerpt } from "@/lib/data-excerpt";
import { currencyOf, type Currency } from "@/lib/data-format";
import { reader } from "@/lib/data-reader";
import { absoluteUrl } from "@/lib/site";
import { Cite } from "./Cite";
import { KPIS } from "./figures";
import { Catalogue } from "./hub/Catalogue";
import { Console } from "./hub/Console";
import { Dial } from "./hub/Dial";
import { Preview } from "./hub/previews";
import { Search } from "./hub/Search";
import { HubState } from "./hub/state";
import { Big, Day, Head, Kpis, Value } from "./parts";
import { Cue, Shell } from "./Shell";
import { spectrum } from "./spectra";
import "./hub/hub.css";

/** Readings of the hero: a dataset, and which of its key figures. */
const HIGHLIGHTS: [id: string, kpi: number][] = [
  ["benchmarks-modeles-ia", 0],
  ["cout-projet-ia", 2],
  ["adoption-ia-entreprise", 0],
  ["ia-souveraine", 0],
];

export function DataHub({ locale }: { locale: string }) {
  const { hub, datasets } = publicDataFor(locale);
  const fr = hub.locale === "fr";
  const t = <T,>(french: T, english: T) => (fr ? french : english);
  const topics = [
    { id: "models", label: t("Modèles & agents IA", "AI models & agents") },
    {
      id: "enterprise",
      label: t("IA en entreprise & B2B", "Enterprise & B2B AI"),
    },
  ];
  const entries = hub.pages.map((entry) => {
    const data = datasets.find((d) => d.slug === entry.url)!;
    const r = reader(data);
    return { entry, data, r, kpis: KPIS[entry.id](r), day: freshness(data) };
  });
  const of = (id: string) => entries.find(({ entry }) => entry.id === id)!;
  const rays = entries.flatMap(({ data, r }, set) =>
    spectrum(data).lines.map(({ id, name, group, figure, h, top }) => ({
      id,
      set,
      figure,
      label: r.row(id).label,
      about: `${name} ${group}`,
      h,
      top,
    })),
  );
  const sources = new Set(datasets.flatMap((d) => d.methodology.sources)).size;
  const checked = freshness(hub);
  const counters = [
    [t("Données vérifiées", "Verified data points"), rays.length],
    [t("Sources primaires", "Primary sources"), sources],
    [
      t("Dernière vérification", "Last checked"),
      <Day key="date" iso={checked} fr={fr} />,
    ],
  ];

  // Two figures in the same unit, from two datasets, read side by side.
  const [bench, open, agents, adoption, cost] = [
    "benchmarks-modeles-ia",
    "modeles-open-weight",
    "coding-agents",
    "adoption-ia-entreprise",
    "cout-projet-ia",
  ].map((id) => of(id).r);
  const [, monthly] = agents.read(
    "coding-01",
    "figure",
    "# $ par mois en annuel, # $ en mensuel",
  );
  const pairs: {
    title: string;
    unit?: string;
    currency?: Currency;
    sides: { r: typeof bench; row: string; v: number; label: ReactNode }[];
  }[] = [
    {
      title: t("Fermé ou ouvert", "Closed or open"),
      sides: [
        {
          r: bench,
          row: "bench-01",
          v: bench.value("bench-01"),
          label: t(
            `points pour ${bench.row("bench-01").model}, premier de l’indice général`,
            `points for ${bench.row("bench-01").model}, first on the general index`,
          ),
        },
        {
          r: open,
          row: "ow-20",
          v: open.value("ow-20"),
          label: t(
            `points pour ${open.row("ow-20").model}, premier des modèles à poids ouverts`,
            `points for ${open.row("ow-20").model}, first among open-weight models`,
          ),
        },
      ],
    },
    {
      title: t("Un mois ou une tâche", "A month or a task"),
      currency: currencyOf(cost.row("cout-25").unit, agents.row("coding-01").unit),
      sides: [
        {
          r: cost,
          row: "cout-25",
          v: cost.value("cout-25"),
          label: t(
            "de travail humain dans une seule tâche moyenne traitée sur Claude.ai",
            "of human work in a single average task handled on Claude.ai",
          ),
        },
        {
          r: agents,
          row: "coding-01",
          v: monthly,
          label: t(
            "pour un mois d’abonnement à Claude Pro",
            "for a month of Claude Pro",
          ),
        },
      ],
    },
    {
      title: t("Adopter ou rentabiliser", "Adopting or profiting"),
      unit: "%",
      sides: [
        {
          r: adoption,
          row: "adopt-18",
          v: adoption.value("adopt-18"),
          label: t(
            "des organisations interrogées par Deloitte utilisent l’IA agentique",
            "of organizations surveyed by Deloitte use agentic AI",
          ),
        },
        {
          r: cost,
          row: "cout-19",
          v: cost.value("cout-19"),
          label: t(
            "de ces utilisatrices constatent déjà un retour significatif",
            "of those users already see a significant return",
          ),
        },
      ],
    },
  ];

  return (
    <Shell page={hub}>
      <HubState
        fr={fr}
        rays={rays}
        topics={topics}
        sets={entries.map(({ entry, data }) => ({
          title: entry.title,
          url: entry.url,
          topic: entry.topic,
          count: data.statsCount,
          text: [
            entry.description,
            ...data.chapters.map((chapter) => chapter.question),
          ].join(" "),
        }))}
      >
        <header className="dh-hero dh-hub dh-paper">
          <div
            aria-hidden
            className="dh-lamp"
            style={{ width: 1300, height: 1300, right: -260, top: -200 }}
          />
          <Cue fr={fr} href="#datasets" />
          <div className="dh-in">
            <div className="dh-hub-top">
              <div>
                <p className="dh-kick">
                  <BrandSquare />
                  The Vibe Company / Data{t(" · Vérifié le ", " · Verified ")}
                  <Day iso={checked} fr={fr} />
                </p>
                <h1>{hub.title}</h1>
                <p className="dh-hero-lede">{hub.seoDescription}</p>
                <Search />
              </div>
              <Dial />
            </div>
            <Kpis
              items={HIGHLIGHTS.map(([id, i]) => {
                const { entry, r, kpis } = of(id);
                const { source, checkedAt } = r.row(kpis[i].id);
                return {
                  ...kpis[i],
                  href: `${entry.url}#${kpis[i].id}`,
                  source,
                  date: checkedAt,
                };
              })}
            />
            <dl className="dh-counters">
              {counters.map(([label, value]) => (
                <div key={String(label)}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <a className="dh-link" href="#observations">{t("Explorer les séries vérifiées", "Explore verified series")}</a>
            <details className="dh-data">
              <summary>
                {t("Lire le cadran en tableau", "Read the dial as a table")}
                <Plus size={16} aria-hidden />
              </summary>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("Secteur du cadran", "Sector of the dial")}</th>
                    <th scope="col">{t("Chiffres vérifiés", "Verified figures")}</th>
                    <th scope="col">{t("Vérifiés le", "Verified on")}</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map(({ entry, data, day }) => (
                    <tr key={entry.id}>
                      <th scope="row">
                        <a href={entry.url}>{entry.title}</a>
                      </th>
                      <td>{data.statsCount}</td>
                      <td>
                        <Day iso={day} fr={fr} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                {t(
                  "Une raie par chiffre vérifié, en orange les chiffres clés. Chaque page donne ses lignes en tableau.",
                  "One line per verified figure, key figures in orange. Each page lists its own rows in a table.",
                )}
              </p>
            </details>
          </div>
        </header>

        <div className="dh-band" data-surface="paper" id="datasets">
          <div aria-hidden className="dh-ruler" />
          <div className="dh-in">
            <Catalogue
              title={
                <p className="dh-pull">
                  {t(
                    "Une question, un jeu de données, des graphes à manipuler.",
                    "One question, one dataset, charts to play with.",
                  )}
                </p>
              }
              groups={topics.map(({ id, label }) => ({
                id,
                label,
                cards: entries.flatMap(({ entry, data, r, kpis, day }, set) =>
                  entry.topic === id
                    ? [
                        {
                          set,
                          node: (
                            <article className="dh-card lamp-card" data-variant="hybrid">
                              <p className="dh-card-top">
                                <span>{entry.url.split("/").pop()}.json</span>
                                <time dateTime={day}>{day}</time>
                              </p>
                              <Preview id={entry.id} r={r} />
                              <h3>
                                <a href={entry.url}>{entry.title}</a>
                              </h3>
                              <p className="dh-card-about">{entry.description}</p>
                              <p className="dh-card-kpi">
                                <b>
                                  <Value of={kpis[0].value} />
                                </b>
                                <span>{kpis[0].label}</span>
                              </p>
                              <p className="dh-card-links">
                                <span>
                                  {data.statsCount}{" "}
                                  {t("chiffres sourcés", "sourced figures")}
                                  <ArrowUpRight size={16} aria-hidden />
                                </span>
                                {extensions.map((ext) => (
                                  <a
                                    key={ext}
                                    href={downloadUrl(data, ext)}
                                    aria-label={`${entry.title}, ${ext.toUpperCase()}`}
                                  >
                                    {ext.toUpperCase()}
                                  </a>
                                ))}
                              </p>
                            </article>
                          ),
                        },
                      ]
                    : [],
                ),
              }))}
            />
          </div>
        </div>
      </HubState>

      <section id="observations" className="dh-band" aria-labelledby="observations-title">
        <div aria-hidden className="dh-ruler" />
        <div className="dh-in"><SeriesPanel locale={locale} /></div>
      </section>

      <section className="dh-band" aria-labelledby="pairs-title">
        <div aria-hidden className="dh-ruler" />
        <div className="dh-in">
          <Head
            id="pairs"
            stage
            kicker={t("Lectures croisées", "Cross-readings")}
            title={t("Deux chiffres, une histoire", "Two figures, one story")}
            lede={t(
              "Chaque paire réunit deux jeux de données, dans la même unité.",
              "Each pair brings two datasets together, in the same unit.",
            )}
          />
          <ol className="dh-pairs">
            {pairs.map(({ title, unit, currency, sides }) => {
              const most = Math.max(...sides.map((side) => side.v));
              return (
                <li key={title}>
                  <h3>{title}</h3>
                  {sides.map(({ r, row, v, label }, i) => (
                    <p key={row} data-tone={i ? "twin" : "focus"}>
                      <b>
                        <Big r={r} v={v} unit={unit} currency={currency} />
                      </b>
                      <i
                        aria-hidden
                        style={{ "--v": (100 * v) / most } as React.CSSProperties}
                      />
                      <a href={`${r.data.slug}#${row}`}>{label}</a>
                    </p>
                  ))}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section
        className="dh-band"
        data-surface="paper"
        aria-labelledby="export-title"
      >
        <div aria-hidden className="dh-ruler" />
        <div className="dh-in">
          <Head
            id="export"
            kicker={t("Exports et API", "Exports and API")}
            title={t("Repartez avec les données", "Take the data with you")}
            lede={t(
              "Chaque jeu de données existe en JSON, en CSV et en Markdown, à la même adresse après chaque mise à jour.",
              "Every dataset comes in JSON, CSV and Markdown, at the same address after every update.",
            )}
          />
          <div className="dh-take">
            <Console
              fr={fr}
              origin={absoluteUrl("/").replace(/\/$/, "")}
              sets={entries.map(({ entry, data }) => ({
                title: entry.title,
                files: {
                  json: downloadUrl(data, "json"),
                  csv: downloadUrl(data, "csv"),
                  md: downloadUrl(data, "md"),
                },
              }))}
              sample={excerpt(datasetToMarkdown(entries[0].data), "md")}
            />
            <div>
              <h3 className="dh-kick">
                {t("Accès développeurs et LLM", "Developer and LLM access")}
              </h3>
              <ul className="dh-doors">
                <li>
                  <a href={`/api/data/${hub.locale}`}>/api/data/{hub.locale}</a>
                  <span>
                    {t(
                      "Tous les jeux de données, en une seule réponse JSON",
                      "Every dataset, in a single JSON response",
                    )}
                  </span>
                </li>
                <li>
                  <a href="/llms.txt">/llms.txt</a>
                  <span>
                    {t("Le plan du site pour les LLM", "The site map for LLMs")}
                  </span>
                </li>
              </ul>
              <Cite
                fr={fr}
                line={`The Vibe Company, ${hub.title}, ${absoluteUrl(hub.slug)}, CC BY 4.0`}
              />
            </div>
          </div>
        </div>
      </section>
    </Shell>
  );
}
