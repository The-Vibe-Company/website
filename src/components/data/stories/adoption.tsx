import { comparisonYear, EU, type Slice, type Coordinate } from "@/lib/enterprise-series";
import { readSeries, sliceOf } from "@/lib/enterprise-series-store";
import { absoluteUrl } from "@/lib/site";
import { EnterpriseSeries } from "../EnterpriseSeries";
import { around, fromZero } from "@/lib/data-axis";
import { frame } from "@/lib/data-scale";
import type { Reader } from "@/lib/data-reader";
import { ChapterHead } from "../chapter";
import type { Place } from "../kit/Facades";
import type { Row, RowsView } from "../kit/Rows";
import { Facades, Rows, Scenario, Slopes, Units } from "../live";
import { Big, Fig, Head, N, Reads, type Section } from "../parts";

function comparison(r: Reader) {
  const series = readSeries();
  if (!series) throw Error("Missing enterprise adoption series");
  const year = comparisonYear(r.row("adopt-08").year, r.row("adopt-09").year, r.row("adopt-10").year);
  return sliceOf(series, { geo: "FR", year, tech: "ANY" });
}

function seriesValue(data: Slice, geo: string, size: Coordinate["size"]) {
  const row = data.rows.find((cell) => cell.geo === geo && cell.size === size);
  if (!row) throw Error("Missing adoption figure " + geo + " " + size);
  return row.value;
}

function EnterpriseComparison({ r }: { r: Reader }) {
  const { geos, years } = readSeries()!;
  const labels = new Intl.DisplayNames([r.data.locale], { type: "region" });
  const country = (id: string) => {
    if (id === EU) return r.t("UE à 27", "EU 27");
    if (id === "EA") return r.t("Zone euro", "Euro area");
    return labels.of(id === "EL" ? "GR" : id) ?? id;
  };
  const names = [...geos].map((id) => [id, country(id)] as const)
    .sort((a,b) => a[1].localeCompare(b[1], r.data.locale));
  return <EnterpriseSeries initial={comparison(r)} countries={Object.fromEntries(names)}
    years={years} fr={r.fr} page={absoluteUrl(r.data.slug)} />;
}

export function adoption(r: Reader): Section[] {
  const { t } = r;
  const pct = (v: number) => r.pct(v, 0, 1);
  const tenth = (v: number) => r.pct(v, 1);
  const one = (id: string, field: "figure" | "label" | "note", template: string) =>
    r.read(id, field, template)[0];

  const [finland, belgium] = r.read(
    "adopt-04",
    "note",
    "Finlande (# %) et de la Belgique (# %)",
  );
  const [bulgaria, polandHungary] = r.read(
    "adopt-05",
    "note",
    "Bulgarie (# %), la Pologne et la Hongrie (# % chacune)",
  );
  const country = (
    id: string,
    name: string,
    v: number,
    note = r.row(id).label,
    key = id,
  ): Place => ({ id: key, name, v, text: tenth(v), note });
  const share = t(
    "Entreprises de 10 salariés ou plus utilisant l’IA en 2026, d’après Eurostat.",
    "Companies with 10 or more employees using AI in 2026, per Eurostat.",
  );
  const places = [
    country("adopt-04", r.row("adopt-04").model, r.value("adopt-04")),
    country("adopt-04", t("Finlande", "Finland"), finland, share, "fi"),
    country("adopt-04", t("Belgique", "Belgium"), belgium, share, "be"),
    country("adopt-03", r.row("adopt-03").model, r.value("adopt-03")),
    country("adopt-01", t("Union européenne", "European Union"), r.value("adopt-01")),
    country("adopt-02", "France", r.value("adopt-02")),
    country("adopt-05", t("Pologne et Hongrie", "Poland and Hungary"), polandHungary, share, "pl"),
    country("adopt-05", t("Bulgarie", "Bulgaria"), bulgaria, share, "bg"),
    country("adopt-05", r.row("adopt-05").model, r.value("adopt-05")),
  ];

  const [eu2025, eu2024] = r.read("adopt-01", "note", "à # % en 2025 et # % en 2024");
  const [firms] = r.read("adopt-07", "note", "En 2025, # % des entreprises françaises");

  // Size classes, France against the Union.
  const initial = comparison(r);
  const euMid = seriesValue(initial, EU, "50-249");
  const euSmall = seriesValue(initial, EU, "10-49");
  const frMid = seriesValue(initial, "FR", "50-249");
  const classes = ["10-49", "50-249", "250+"];
  const bySize = [
    { id: "adopt-10", name: "France", tone: "focus" as const, values: [r.value("adopt-10"), frMid, r.value("adopt-09")] },
    { id: "adopt-08", name: t("Union européenne", "European Union"), tone: "twin" as const, values: [euSmall, euMid, r.value("adopt-08")] },
  ];

  const bar = (
    id: string,
    name: string,
    v: number,
    { text = pct(v), key = name, tone = "peer" as Row["tone"], sub = undefined as string | undefined } = {},
  ): Row => ({
    id: key,
    name,
    sub,
    v,
    text,
    tone,
    tip: {
      title: name,
      rows: [[t("Part des entreprises", "Share of companies"), text]],
      note: r.row(id).label,
    },
  });
  const [science, estate] = r.read(
    "adopt-13",
    "note",
    "scientifiques et techniques (# %) et l'immobilier (# %)",
  );
  const [hotels, retail] = r.read(
    "adopt-14",
    "note",
    "hébergement-restauration (# %) et du commerce (# %)",
  );
  const [industryLow, industryHigh] = r.read("adopt-14", "note", "se situe entre # % et # %");
  const sectors = [
    bar("adopt-13", t("Information et communication", "Information and communication"), r.value("adopt-13"), { tone: "focus" }),
    bar("adopt-13", t("Activités scientifiques et techniques", "Scientific and technical activities"), science),
    bar("adopt-13", t("Immobilier", "Real estate"), estate),
    bar("adopt-14", t("Industrie manufacturière", "Manufacturing"), industryHigh, {
      text: t(`${r.n(industryLow)} à ${pct(industryHigh)}`, `${r.n(industryLow)} to ${pct(industryHigh)}`),
    }),
    bar("adopt-14", t("Commerce", "Retail and wholesale"), retail),
    bar("adopt-14", t("Hébergement et restauration", "Hotels and restaurants"), hotels),
    bar("adopt-14", "Construction", r.value("adopt-14", "valueOutput")),
    bar("adopt-14", t("Transports et entreposage", "Transport and storage"), r.value("adopt-14")),
  ];

  const speech = one("adopt-16", "note", "la reconnaissance vocale atteint # %");
  const [generation] = r.read("adopt-20", "note", "reste en tête (# %,");
  const documents = one("adopt-20", "note", "l'analyse de documents (# %,");
  const uses = (key: string, label: string, rows: Row[]): RowsView => ({
    key,
    label,
    axis: t("Part des entreprises", "Share of companies"),
    mark: "bar",
    rows,
    scales: [fromZero(rows.map((row) => row.v), pct, undefined, 7)],
  });
  const useViews = [
    uses("eu", t("Entreprises de l’UE", "EU companies"), [
      bar("adopt-15", t("Analyse de texte", "Text analysis"), r.value("adopt-15"), { tone: "focus" }),
      bar("adopt-16", t("Images, vidéo et audio générés", "Generated images, video and audio"), r.value("adopt-16")),
      bar("adopt-16", t("Texte, parole ou code générés", "Generated text, speech or code"), r.value("adopt-16", "valueOutput")),
      bar("adopt-16", t("Reconnaissance vocale", "Speech recognition"), speech),
    ]),
    uses("sme", t("TPE et PME françaises", "French small businesses"), [
      bar("adopt-20", t("Génération de texte, voix, images", "Text, voice and image generation"), generation, { tone: "focus" }),
      bar("adopt-20", t("Chatbots et assistants", "Chatbots and assistants"), r.value("adopt-20")),
      bar("adopt-20", t("Analyse de documents", "Document analysis"), documents),
      bar("adopt-20", t("Automatisation de tâches", "Task automation"), r.value("adopt-20", "valueOutput")),
    ]),
  ];

  // Barriers, among users and non-users, then by size.
  const [useful, , usefulLarge] = r.read(
    "adopt-21",
    "note",
    "# % chez les 10-49 salariés, # % chez les 50-249 salariés et # % chez les 250",
  );
  const expertUsers = one("adopt-22", "note", "l'IA, # % déclarent aussi être freinées");
  const privacyLarge = one("adopt-23", "note", "Ce frein atteint # % chez les grandes");
  const legalLarge = one("adopt-24", "note", "# % chez les grandes entreprises non-utilisatrices");
  const kit = one("adopt-24", "note", "citée par # % des non-utilisatrices");
  const dataLarge = one("adopt-25", "note", "nécessaires montent à # %");
  const barrier = (
    id: string,
    name: string,
    labels: [string, string],
    v: number | undefined,
    w: number | undefined,
  ): Row => ({
    id: name,
    name,
    v: (v ?? w)!,
    text: pct((v ?? w)!),
    ...(v !== undefined && w !== undefined && { w, wText: pct(w) }),
    tone: v === undefined ? "peer" : "focus",
    tip: {
      title: name,
      rows: [
        ...(w !== undefined ? ([[labels[0], pct(w)]] as [string, string][]) : []),
        ...(v !== undefined ? ([[labels[1], pct(v)]] as [string, string][]) : []),
      ],
      note: r.row(id).label,
    },
  });
  const USING = t("Utilisent l’IA", "Use AI");
  const NOT = t("Ne l’utilisent pas", "Do not use it");
  const ALL = t("Toutes tailles", "All sizes");
  const LARGE = t("250 salariés ou plus", "250 employees or more");
  const names = {
    useful: t("Pas d’utilité perçue", "No perceived use"),
    expert: t("Manque d’expertise", "Lack of expertise"),
    privacy: t("Données et vie privée", "Data protection and privacy"),
    legal: t("Flou juridique", "Unclear legal ground"),
    kit: t("Équipements incompatibles", "Incompatible equipment"),
    cost: t("Coûts trop élevés", "Costs too high"),
    data: t("Données manquantes", "Data hard to obtain"),
  };
  const byUse = [
    barrier("adopt-21", names.useful, [USING, NOT], r.value("adopt-21"), undefined),
    barrier("adopt-22", names.expert, [USING, NOT], r.value("adopt-22"), expertUsers),
    barrier("adopt-23", names.privacy, [USING, NOT], r.value("adopt-23", "valueOutput"), r.value("adopt-23")),
    barrier("adopt-24", names.legal, [USING, NOT], r.value("adopt-24", "valueOutput"), r.value("adopt-24")),
    barrier("adopt-24", names.kit, [USING, NOT], kit, undefined),
    barrier("adopt-25", names.cost, [USING, NOT], undefined, r.value("adopt-25")),
    barrier("adopt-25", names.data, [USING, NOT], r.value("adopt-25", "valueOutput"), undefined),
  ];
  const byScale = [
    barrier("adopt-22", names.expert, [ALL, LARGE], r.value("adopt-22", "valueOutput"), r.value("adopt-22")),
    barrier("adopt-21", names.useful, [ALL, LARGE], usefulLarge, r.value("adopt-21")),
    barrier("adopt-23", names.privacy, [ALL, LARGE], privacyLarge, r.value("adopt-23", "valueOutput")),
    barrier("adopt-24", names.legal, [ALL, LARGE], legalLarge, r.value("adopt-24", "valueOutput")),
    barrier("adopt-25", names.data, [ALL, LARGE], dataLarge, r.value("adopt-25", "valueOutput")),
  ];
  const barriers = (
    key: string,
    label: string,
    rows: Row[],
    legend: [string, string],
  ): RowsView => ({
    key,
    label,
    axis: t("Part des entreprises", "Share of companies"),
    mark: "dot",
    rows,
    scales: [around(rows.flatMap((row) => [row.v, row.w ?? row.v]), pct, 8)],
    legend: [
      { tone: "peer", label: legend[0] },
      { tone: "focus", label: legend[1] },
    ],
  });

  const [supportLow, supportHigh, dev, marketing] = r.read(
    "adopt-26",
    "figure",
    "#-# % support, # % dev, # % marketing",
  );
  const gain = (name: string, v: number, text = pct(v), tone: Row["tone"] = "peer"): Row => ({
    id: name,
    name,
    v,
    text,
    tone,
    tip: {
      title: name,
      rows: [[t("Gain mesuré", "Measured gain"), text]],
      note: r.row("adopt-26").note,
    },
  });
  const [low, high] = [r.value("adopt-27"), r.value("adopt-27", "valueOutput")];
  const [skilledLow, skilledHigh] = r.read("adopt-27", "note", "déclarent # à # minutes gagnées");
  const saved = (id: string, name: string, minutes: number) => ({
    id,
    name,
    sub: t(`${minutes} minutes par jour actif`, `${minutes} minutes per active day`),
    rate: minutes / 60,
  });
  const [regular] = r.read("adopt-12", "figure", "(# % en usage régulier)");
  const factor = (v: number) => "x" + r.n(v);

  return [
    {
      id: "studio",
      nav: t("Cent fenêtres", "A hundred windows"),
      body: (
        <>
          <Head
            stage
            id="studio"
            kicker={t("Pièce maîtresse", "Centerpiece")}
            title={t("Qui a allumé l’IA ?", "Who has switched AI on?")}
            lede={t(
              "Un bâtiment par territoire, une fenêtre par entreprise sur cent. Allumée, l’entreprise utilise l’IA. Choisissez deux territoires et comptez.",
              "One building per territory, one window per company out of a hundred. Lit, the company uses AI. Pick two territories and count.",
            )}
          />
          <Fig
            r={r}
            plate="A"
            rows={["adopt-01", "adopt-02", "adopt-03", "adopt-04", "adopt-05"]}
            title={t(
              "Deux territoires, côte à côte",
              "Two territories, side by side",
            )}
            note={t(
              "Entreprises de 10 salariés ou plus, en 2026.",
              "Companies with 10 or more employees, in 2026.",
            )}
          >
            <Facades
              fr={r.fr}
              label={t("Territoires", "Territories")}
              places={places}
              start={["adopt-02", "adopt-04"]}
              scale={around(places.map((p) => p.v), tenth, 9)}
              unit={t("entreprises utilisant l’IA", "companies using AI")}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Tout en haut", "At the top"),
                t(
                  <>
                    Le Danemark et les Pays-Bas partagent la première place, à{" "}
                    <N>{tenth(r.value("adopt-04"))}</N>.
                  </>,
                  <>
                    Denmark and the Netherlands share first place, at{" "}
                    <N>{tenth(r.value("adopt-04"))}</N>.
                  </>,
                ),
              ],
              [
                "France",
                t(
                  <>
                    <N>{tenth(r.value("adopt-02"))}</N>, juste sous la moyenne de
                    l’Union (<N>{tenth(r.value("adopt-01"))}</N>) et derrière
                    l’Allemagne (<N>{tenth(r.value("adopt-03"))}</N>).
                  </>,
                  <>
                    <N>{tenth(r.value("adopt-02"))}</N>, just under the Union average
                    (<N>{tenth(r.value("adopt-01"))}</N>) and behind Germany (
                    <N>{tenth(r.value("adopt-03"))}</N>).
                  </>,
                ),
              ],
              [
                t("Tout en bas", "At the bottom"),
                t(
                  <>
                    La Roumanie ferme la marche à <N>{tenth(r.value("adopt-05"))}</N>,
                    derrière la Bulgarie (<N>{tenth(bulgaria)}</N>).
                  </>,
                  <>
                    Romania comes last at <N>{tenth(r.value("adopt-05"))}</N>, behind
                    Bulgaria (<N>{tenth(bulgaria)}</N>).
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "adoption-europe-france",
      nav: t("L’accélération", "The surge"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="adoption-europe-france"
            kicker={t("France, Europe, OCDE", "France, Europe, OECD")}
          />
          <Fig
            r={r}
            plate="B"
            rows={["adopt-01"]}
            title={t("Trois relevés, une pente", "Three readings, one slope")}
            lede={t(
              "Part des entreprises de l’Union européenne qui utilisent l’IA.",
              "Share of companies in the European Union that use AI.",
            )}
          >
            <Slopes
              fr={r.fr}
              label={t("Adoption dans l’Union, par année", "Adoption in the Union, by year")}
              columns={["2024", "2025", "2026"]}
              scales={[{ domain: { min: 0, max: r.value("adopt-01") * 1.08 } }]}
              lines={[
                {
                  id: "adopt-01",
                  name: t("Union européenne", "European Union"),
                  tone: "focus",
                  cells: [eu2024, eu2025, r.value("adopt-01")].map((v) => ({
                    v,
                    text: tenth(v),
                  })),
                  tip: {
                    title: r.row("adopt-01").model,
                    rows: [
                      ["2024", tenth(eu2024)],
                      ["2025", tenth(eu2025)],
                      ["2026", tenth(r.value("adopt-01"))],
                    ],
                  },
                },
              ]}
            />
          </Fig>
          <Fig
            r={r}
            plate="C"
            rows={["adopt-07"]}
            title={t("Peu d’entreprises, beaucoup de poids", "Few companies, a lot of weight")}
            lede={t(
              "En France, en 2025, celles qui utilisent l’IA pèsent bien plus que leur nombre.",
              "In France, in 2025, those using AI weigh far more than their number.",
            )}
          >
            <Units
              cols={10}
              sets={[
                { id: "firms", v: firms, label: t("des entreprises", "of companies") },
                {
                  id: "revenue",
                  v: r.value("adopt-07"),
                  label: t("du chiffre d’affaires", "of revenue"),
                },
                {
                  id: "jobs",
                  v: r.value("adopt-07", "valueOutput"),
                  label: t("de l’emploi", "of jobs"),
                },
              ].map(({ id, v, label }) => ({
                id,
                value: v,
                total: 100,
                figure: <Big r={r} v={v} unit="%" />,
                label,
                text: `${pct(v)} ${label}`,
              }))}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "taille-secteurs",
      nav: t("Taille et secteur", "Size and sector"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="taille-secteurs"
            kicker={t("Qui adopte", "Who adopts")}
          />
          <Fig
            r={r}
            plate="D"
            rows={["adopt-08", "adopt-09", "adopt-10"]}
            title={t(
              "Plus l’entreprise est grande, plus elle s’équipe",
              "The larger the company, the more it takes up AI",
            )}
            lede={t(
              "La France est un peu derrière l’Union chez les petites, un peu devant chez les grandes.",
              "France is slightly behind the Union among small companies, slightly ahead among large ones.",
            )}
            note={t("Classes de taille en nombre de salariés.", "Size classes in number of employees.")}
          >
            <Slopes
              fr={r.fr}
              label={t("Adoption selon la taille", "Adoption by size")}
              columns={classes}
              scales={[
                { domain: frame(bySize.flatMap((s) => s.values), false, 0.12) },
              ]}
              lines={bySize.map(({ id, name, tone, values }) => ({
                id,
                name,
                tone,
                cells: values.map((v) => ({ v, text: tenth(v) })),
                tip: {
                  title: name,
                  rows: values.map((v, i) => [
                    t(`${classes[i]} salariés`, `${classes[i]} employees`),
                    tenth(v),
                  ]),
                },
              }))}
            />
          </Fig>
          <EnterpriseComparison r={r} />
          <Fig
            r={r}
            plate="E"
            rows={["adopt-13", "adopt-14"]}
            title={t("D’un secteur à l’autre", "From one sector to the next")}
            note={t("France, 2025.", "France, 2025.")}
          >
            <Rows
              fr={r.fr}
              label={t("Adoption par secteur en France", "Adoption by sector in France")}
              views={[
                {
                  key: "sectors",
                  label: t("Secteurs", "Sectors"),
                  axis: t("Part des entreprises", "Share of companies"),
                  mark: "bar",
                  rows: sectors,
                  scales: [fromZero(sectors.map((s) => s.v), pct, undefined, 7)],
                },
              ]}
            />
          </Fig>
          <Reads
            items={[
              [
                "France Num",
                t(
                  <>
                    <N>{pct(r.value("adopt-11"))}</N> des TPE et PME utilisent des
                    solutions d’IA, <N>{pct(r.value("adopt-11", "valueOutput"))}</N>{" "}
                    chez les seules PME.
                  </>,
                  <>
                    <N>{pct(r.value("adopt-11"))}</N> of French small businesses use AI
                    tools, <N>{pct(r.value("adopt-11", "valueOutput"))}</N> among SMEs
                    alone.
                  </>,
                ),
              ],
              [
                "Bpifrance Le Lab",
                t(
                  <>
                    <N>{pct(r.value("adopt-12"))}</N> des TPE et PME se servent d’IA
                    génératives. L’usage régulier s’arrête à <N>{pct(regular)}</N>.
                  </>,
                  <>
                    <N>{pct(r.value("adopt-12"))}</N> of small businesses use
                    generative AI. Regular use stops at <N>{pct(regular)}</N>.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "usages-agents-production",
      nav: t("Usages et agents", "Uses and agents"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="usages-agents-production"
            kicker={t("En production", "In production")}
          />
          <Fig
            r={r}
            plate="F"
            rows={["adopt-18"]}
            title={t("Le paradoxe des agents", "The agent paradox")}
            lede={t(
              "Beaucoup d’organisations disent utiliser des agents. Très peu en voient déjà le retour.",
              "Many organizations say they use agents. Very few see the return yet.",
            )}
            note={t(
              "Un carré : une organisation sur cent, zone EMEA.",
              "One square: one organization in a hundred, EMEA.",
            )}
          >
            <Units
              cols={20}
              sets={[
                {
                  id: "use",
                  value: r.value("adopt-18"),
                  total: 100,
                  tone: "twin",
                  figure: <Big r={r} v={r.value("adopt-18")} unit="%" />,
                  label: t("déclarent utiliser l’IA agentique", "say they use agentic AI"),
                  text: t(
                    `${pct(r.value("adopt-18"))} déclarent utiliser l’IA agentique`,
                    `${pct(r.value("adopt-18"))} say they use agentic AI`,
                  ),
                },
                {
                  id: "roi",
                  value: r.value("adopt-18", "valueOutput"),
                  total: 100,
                  figure: <Big r={r} v={r.value("adopt-18", "valueOutput")} unit="%" />,
                  label: t(
                    "constatent un retour sur investissement significatif",
                    "see a significant return on investment",
                  ),
                  text: t(
                    `${pct(r.value("adopt-18", "valueOutput"))} constatent un retour significatif`,
                    `${pct(r.value("adopt-18", "valueOutput"))} see a significant return`,
                  ),
                },
              ]}
            />
          </Fig>
          <Fig
            r={r}
            plate="G"
            rows={["adopt-15", "adopt-16", "adopt-20"]}
            title={t("Ce que l’IA fait vraiment", "What AI actually does")}
          >
            <Rows
              fr={r.fr}
              label={t("Usages de l’IA", "Uses of AI")}
              tabs={t("Entreprises", "Companies")}
              views={useViews}
            />
          </Fig>
          <Reads
            items={[
              [
                "Stanford HAI",
                t(
                  <>
                    <N>{pct(r.value("adopt-17"))}</N> des organisations interrogées dans
                    le monde utilisent l’IA, <N>{pct(r.value("adopt-17", "valueOutput"))}</N>{" "}
                    l’IA générative dans au moins une fonction.
                  </>,
                  <>
                    <N>{pct(r.value("adopt-17"))}</N> of organizations surveyed
                    worldwide use AI, <N>{pct(r.value("adopt-17", "valueOutput"))}</N> use
                    generative AI in at least one function.
                  </>,
                ),
              ],
              [
                "OpenAI",
                t(
                  <>
                    <N>{factor(r.value("adopt-19"))}</N> en un an : la consommation
                    moyenne de tokens de raisonnement par organisation, sur l’API.
                  </>,
                  <>
                    <N>{factor(r.value("adopt-19"))}</N> in a year: the average use of
                    reasoning tokens per organization, on the API.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "freins-adoption",
      nav: t("Les freins", "Barriers"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="freins-adoption"
            kicker={t("Ce qui retient", "What holds them back")}
          />
          <Fig
            r={r}
            plate="H"
            rows={r.rows("freins-adoption").map((s) => s.id)}
            title={t(
              "Les petites ne voient pas l’utilité, les grandes manquent d’experts",
              "Small firms see no use, large ones lack experts",
            )}
            lede={t(
              <>
                Chez les non-utilisatrices de grande taille, l’expertise manque à{" "}
                <N>{pct(r.value("adopt-22", "valueOutput"))}</N>. L’absence d’utilité
                passe de <N>{pct(useful)}</N> chez les petites à{" "}
                <N>{pct(usefulLarge)}</N>.
              </>,
              <>
                Among large non-users, <N>{pct(r.value("adopt-22", "valueOutput"))}</N>{" "}
                lack expertise. No perceived use goes from <N>{pct(useful)}</N> among
                small firms to <N>{pct(usefulLarge)}</N>.
              </>,
            )}
            note={t(
              "La vue par taille porte sur les entreprises qui n’utilisent pas l’IA.",
              "The view by size covers companies that do not use AI.",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Freins à l’adoption", "Barriers to adoption")}
              tabs={t("Comparer", "Compare")}
              views={[
                barriers("size", t("Selon la taille", "By size"), byScale, [ALL, LARGE]),
                barriers("use", t("Selon l’usage", "By use"), byUse, [USING, NOT]),
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "productivite-ecarts",
      nav: t("Le temps gagné", "Time saved"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="productivite-ecarts"
            kicker={t("Productivité", "Productivity")}
          />
          <Fig
            r={r}
            plate="I"
            rows={["adopt-26"]}
            title={t("Le gain dépend du métier", "The gain depends on the job")}
          >
            <Rows
              fr={r.fr}
              label={t("Gains de productivité par métier", "Productivity gains by job")}
              views={[
                {
                  key: "gains",
                  label: t("Gains", "Gains"),
                  axis: t("Gain mesuré", "Measured gain"),
                  mark: "bar",
                  rows: [
                    gain("Marketing", marketing, pct(marketing), "focus"),
                    gain(t("Développement logiciel", "Software development"), dev),
                    gain(
                      t("Support client", "Customer support"),
                      supportHigh,
                      t(
                        `${r.n(supportLow)} à ${pct(supportHigh)}`,
                        `${r.n(supportLow)} to ${pct(supportHigh)}`,
                      ),
                    ),
                  ],
                  scales: [fromZero([supportHigh, dev, marketing], pct)],
                },
              ]}
            />
          </Fig>
          <Fig
            r={r}
            plate="J"
            rows={["adopt-27"]}
            title={t(
              "Et dans votre équipe ?",
              "And in your team?",
            )}
            lede={t(
              "Minutes gagnées déclarées par les utilisateurs de ChatGPT Enterprise, multipliées par la taille de votre équipe.",
              "Minutes saved as reported by ChatGPT Enterprise users, multiplied by the size of your team.",
            )}
            note={t(
              "Heures simulées : minutes déclarées x nombre de personnes.",
              "Simulated hours: reported minutes x number of people.",
            )}
          >
            <Scenario
              fr={r.fr}
              unit="h"
              after={t("/ jour actif", "/ active day")}
              focus="high"
              dial={{
                label: t("Personnes qui utilisent l’IA", "People using AI"),
                unit: t("personnes", "people"),
                min: 5,
                max: 500,
                start: 50,
                log: true,
              }}
              items={[
                saved("low", t("Fourchette basse", "Low end"), low),
                saved("high", t("Fourchette haute", "High end"), high),
                saved(
                  "skilled-low",
                  t("Data, ingénierie, communication : bas", "Data, engineering, communication: low"),
                  skilledLow,
                ),
                saved(
                  "skilled-high",
                  t("Data, ingénierie, communication : haut", "Data, engineering, communication: high"),
                  skilledHigh,
                ),
              ]}
              note={t(
                "Un gain déclaré n’est pas un gain mesuré. Le résultat dépend de votre curseur.",
                "A reported gain is not a measured one. The result depends on your dial.",
              )}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Sur une tâche", "On one task"),
                t(
                  <>
                    Anthropic estime la réduction de durée à{" "}
                    <N>{pct(r.value("adopt-28"))}</N>, sans compter la vérification
                    humaine.
                  </>,
                  <>
                    Anthropic puts the cut in duration at{" "}
                    <N>{pct(r.value("adopt-28"))}</N>, human checking not included.
                  </>,
                ),
              ],
              [
                t("Entre entreprises", "Between companies"),
                t(
                  <>
                    Les plus avancées utilisent l’IA <N>{r.n(r.value("adopt-29"))}</N>{" "}
                    fois plus par poste que la médiane. Leurs salariés les plus actifs,{" "}
                    <N>{r.n(r.value("adopt-29", "valueOutput"))}</N> fois plus.
                  </>,
                  <>
                    The most advanced use AI <N>{r.n(r.value("adopt-29"))}</N> times more
                    per seat than the median. Their most active staff,{" "}
                    <N>{r.n(r.value("adopt-29", "valueOutput"))}</N> times more.
                  </>,
                ),
              ],
              [
                t("D’ici 2030", "By 2030"),
                t(
                  <>
                    Sans soutien ciblé, l’OCDE voit les grandes entreprises{" "}
                    <N>{pct(r.value("adopt-30"))}</N> au-dessus de la moyenne.
                  </>,
                  <>
                    Without targeted support, the OECD sees large companies{" "}
                    <N>{pct(r.value("adopt-30"))}</N> above the average.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
  ];
}
