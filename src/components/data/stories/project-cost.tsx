import { axis, fromZero, logAndLinear } from "@/lib/data-axis";
import { currencyOf } from "@/lib/data-format";
import type { Reader } from "@/lib/data-reader";
import { ChapterHead } from "../chapter";
import { spending } from "../figures";
import type { Area } from "../kit/Areas";
import type { Block } from "../kit/Blocks";
import { Clocks } from "../kit/Clocks";
import { Cut } from "../kit/Cut";
import type { Row, RowsView } from "../kit/Rows";
import { Areas, Blocks, Ranges, Rows, Scenario, Shares, Slopes, Units } from "../live";
import { Big, Fig, Head, N, Reads, type Section } from "../parts";

/** What a custom build costs, as the introduction gives it. */
const RANGE = "s'échelonnent de # à #-# €";

export function projectCost(r: Reader): Section[] {
  const { t } = r;
  const one = (id: string, field: "figure" | "label" | "note", template: string) =>
    r.read(id, field, template)[0];
  /** Worldwide spending, counted as its total is. */
  const billions = (v: number) => r.price(v, r.money("cout-01"), 0, 1);
  const pct = (v: number) => r.pct(v);

  const { total, lines, dataLine, platforms, rest } = spending(r);
  const block = (
    id: string,
    name: string,
    years: number[],
    row: string,
    { sub, tone, texts = years.map(billions) }: { sub?: string; tone?: "focus"; texts?: string[] } = {},
  ): Block => ({
    id,
    name,
    sub,
    tone,
    cells: years.map((v, i) => ({ v, text: texts[i] })),
    tip: {
      title: name,
      group: "Gartner",
      rows: [
        ["2026", texts[0]],
        ["2027", texts[1]],
      ],
      note: r.row(row).label,
    },
  });
  const blocks: Block[] = [
    ...lines.map((line) =>
      block(line.id, line.name, line.years, line.id, {
        sub: line.sub,
        tone: line.tone,
      }),
    ),
    block(
      "platforms",
      t("Plateformes ML et développement", "ML and development platforms"),
      [platforms[0] + platforms[1], rest],
      "cout-14",
      {
        texts: [
          t(
            `${r.n(platforms[0])} et ${billions(platforms[1])}`,
            `${billions(platforms[0])} and ${billions(platforms[1])}`,
          ),
          t("non détaillé", "not detailed"),
        ],
      },
    ),
    block("data", dataLine.name, dataLine.years, "cout-14"),
  ];
  const slopes = [...lines, dataLine].map((line) => ({
    id: line.id,
    name: line.short ?? line.name,
    tone:
      line.id === "cout-13"
        ? ("focus" as const)
        : line.id === "cout-12"
          ? ("twin" as const)
          : undefined,
    cells: line.years.map((v) => ({ v, text: billions(v) })),
    tip: {
      title: line.name,
      group: "Gartner",
      rows: [
        ["2026", billions(line.years[0])],
        ["2027", billions(line.years[1])],
      ] as [string, string][],
      note: r.row(line.id === "data" ? "cout-14" : line.id).label,
    },
  }));

  // What a project costs, from the public check-up to a full build.
  const [ceiling, net] = [r.value("cout-07"), r.value("cout-07", "valueOutput")];
  const grant = one("cout-07", "figure", "après subvention # %");
  const [low, high, higher] = r.readIntro(RANGE);
  const currency = currencyOf(r.row("cout-07").unit, RANGE);
  const flat = (v: number) => r.price(v, { currency }, 0);
  const builds = t(
    `${r.n(low)} à ${r.n(high)}-${flat(higher)}`,
    `${flat(low)} to ${flat(high)}-${r.n(higher)}`,
  );
  const budget = axis([net, ceiling, high, higher], flat, {
    min: net * 0.7,
    max: higher * 1.5,
    log: true,
  });

  const square = (
    id: string,
    v: number,
    text: string,
    name: string,
    sub: string,
    row: string,
    tone?: Area["tone"],
  ): Area => ({
    id,
    v,
    text,
    name,
    sub,
    tone,
    tip: {
      title: name,
      group: r.row(row).provider,
      rows: [[sub, text]],
      note: r.row(row).label,
    },
  });
  const [tokensBefore, tokensNow] = [r.value("cout-15"), r.value("cout-15", "valueOutput")];
  const before = t("novembre 2022", "November 2022");
  const now = t("octobre 2024", "October 2024");

  const fall = r.read("cout-15", "note", "ont chuté entre # et # fois par an");
  const mix = r.read("cout-16", "figure", "# % hybride, # % éditeurs, # % interne");
  const mixed = [
    t("hybride", "hybrid"),
    t("solutions d’éditeurs", "vendor solutions"),
    t("développement interne", "in-house build"),
  ].map((name, i) => ({
    id: name,
    name,
    v: mix[i],
    text: pct(mix[i]),
    tip: {
      title: name,
      group: "Deloitte",
      rows: [[t("Part des organisations", "Share of organizations"), pct(mix[i])]] as [
        string,
        string,
      ][],
      note: r.row("cout-16").note,
    },
  }));

  // The return: when it is expected, and by whom.
  const usual = r.read("cout-17", "note", "délai habituel de # à # mois");
  const [from, to] = [r.value("cout-17"), r.value("cout-17", "valueOutput")];
  const [seen, soon, soonYears, later, laterFrom, laterTo] = r.read(
    "cout-19",
    "figure",
    "# % aujourd'hui (# % sous # ans, # % en #-# ans)",
  );
  const years = (v: number) => t(`${v} ans`, `${v} years`);
  const time = {
    domain: { min: 0, max: laterTo * 12 },
    ticks: [
      { at: 0, text: t("lancement", "launch") },
      ...[usual[1], from * 12, soonYears * 12, to * 12, laterTo * 12].map((v, i) => ({
        at: (100 * v) / (laterTo * 12),
        text: i === 0 ? t(`${v} mois`, `${v} months`) : years(v / 12),
        minor: i !== 1 && i !== 4,
      })),
    ],
  };

  const bar = (
    id: string,
    name: string,
    v: number,
    {
      sub,
      text = pct(v),
      tone = "peer" as Row["tone"],
      measure = t("Part des organisations", "Share of organizations"),
    }: { sub?: string; text?: string; tone?: Row["tone"]; measure?: string } = {},
  ): Row => ({
    id: id + name,
    name,
    sub,
    v,
    text,
    tone,
    tip: {
      title: name,
      group: r.row(id).provider,
      rows: [[measure, text]],
      note: r.row(id).label,
    },
  });
  const view = (key: string, label: string, name: string, rows: Row[]): RowsView => ({
    key,
    label,
    axis: name,
    mark: "bar",
    rows,
    scales: [fromZero(rows.map((row) => row.v), pct, undefined, 8)],
  });
  const time83 = one("cout-21", "note", "# % des leaders ROI estiment");
  const costBySize = r.read(
    "cout-23",
    "note",
    "passe de # % (10-49 salariés) à # % (50-249 salariés) et # % (250 salariés",
  );
  const budgetFloor = one("cout-03", "figure", "consacrent >#");
  const leaders = one("cout-03", "label", "(top # %)");
  const months = one("cout-18", "label", "en moins de # mois");
  const horizon = one("cout-26", "figure", "par an sur # ans");
  const habits = [
    view("leaders", t("Ce que font les meilleurs", "What the best do"), t("Part des leaders du ROI", "Share of ROI leaders"), [
      bar(
        "cout-03",
        t(
          `Plus de ${pct(budgetFloor)} du budget tech dans l’IA`,
          `Over ${pct(budgetFloor)} of the tech budget on AI`,
        ),
        r.value("cout-03"),
        { tone: "focus" },
      ),
      bar("cout-21", t("Un cadre de ROI distinct pour les agents", "A separate ROI framework for agents"), r.value("cout-21")),
      bar("cout-21", t("Des agents pour libérer du temps", "Agents to free up time"), time83),
      bar("cout-20", t("Un gain en chiffre d’affaires", "A gain in revenue"), r.value("cout-20")),
      bar("cout-20", t("Un nouveau modèle d’affaires", "A new business model"), r.value("cout-20", "valueOutput")),
      bar("cout-21", t("La formation à l’IA obligatoire", "Mandatory AI training"), r.value("cout-21", "valueOutput")),
    ]),
    view("brakes", t("Ce qui freine", "What holds back"), t("Part des entreprises", "Share of companies"), [
      ...["50-249", "250+", "10-49"].map((size, i) =>
        bar(
          "cout-23",
          t("Coûts trop élevés", "Costs too high"),
          [costBySize[1], costBySize[2], costBySize[0]][i],
          {
            sub: t(`${size} salariés, sans IA`, `${size} employees, not using AI`),
            tone: i ? "peer" : "focus",
          },
        ),
      ).map((row) => ({ ...row, id: row.id + row.sub })),
      bar("cout-23", t("Coûts trop élevés", "Costs too high"), r.value("cout-23"), {
        sub: t("entreprises qui utilisent l’IA", "companies using AI"),
      }),
      bar("cout-24", t("Données et infrastructure", "Data and infrastructure"), r.value("cout-24"), {
        sub: t("organisations EMEA, Deloitte", "EMEA organizations, Deloitte"),
      }),
    ]),
  ];

  const hours = one("cout-25", "figure", "par tâche (# h sans IA");
  const faster = r.value("cout-25", "valueOutput");
  const [marketingFaster] = r.read("cout-28", "figure", "# % marketing");
  const [supportLow, supportHigh, dev, marketing] = r.read(
    "cout-30",
    "figure",
    "#-# % support, # % dev, # % marketing",
  );
  const saved = t("Temps gagné", "Time saved");
  const quicker = t("Salariés plus rapides", "Workers going faster");
  const measured = t("Gain mesuré", "Measured gain");
  const gains = [
    view("task", t("Temps gagné par tâche", "Time saved per task"), saved, [
      bar("cout-27", t("Assistance santé", "Healthcare assistance"), r.value("cout-27"), { tone: "focus", measure: saved }),
      bar("cout-25", t("Tâche moyenne", "Average task"), faster, { measure: saved }),
      bar("cout-27", t("Incidents matériels", "Hardware issues"), r.value("cout-27", "valueOutput"), { measure: saved }),
    ]),
    view("people", t("Salariés plus rapides", "Workers going faster"), quicker, [
      bar("cout-28", t("Incidents informatiques", "IT issue resolution"), r.value("cout-28"), { tone: "focus", measure: quicker }),
      bar("cout-28", t("Marketing et produit", "Marketing and product"), marketingFaster, { measure: quicker }),
      bar("cout-28", t("Livraison de code", "Code delivery"), r.value("cout-28", "valueOutput"), { measure: quicker }),
    ]),
    view("measured", t("Productivité mesurée", "Measured productivity"), measured, [
      bar("cout-30", "Marketing", marketing, { tone: "focus", measure: measured }),
      bar("cout-30", t("Développement logiciel", "Software development"), dev, { measure: measured }),
      bar("cout-30", t("Support client", "Customer support"), supportHigh, {
        text: t(`${supportLow} à ${pct(supportHigh)}`, `${supportLow} to ${pct(supportHigh)}`),
        measure: measured,
      }),
    ]),
  ];

  const usualDay = [r.value("cout-29"), r.value("cout-29", "valueOutput")];
  const skilledDay = r.read("cout-29", "label", "(#-# min en data science");
  const day = (id: string, name: string, [from, to]: number[]) => ({
    id,
    name,
    from,
    to,
    text: t(`${from} à ${to} min`, `${from} to ${to} min`),
  });
  const servers = r.read("cout-09", "label", "dont # Md$ à # Md$ pour les serveurs");

  return [
    {
      id: "studio",
      nav: t("Où va l’argent", "Where it goes"),
      body: (
        <>
          <Head
            stage
            id="studio"
            kicker={t("Pièce maîtresse", "Centerpiece")}
            title={t("Le modèle est le petit bloc orange", "The model is the small orange block")}
            lede={t(
              "Les dépenses mondiales en IA, poste par poste. L’infrastructure, les services et les logiciels occupent presque toute l’image.",
              "Worldwide AI spending, line by line. Infrastructure, services and software fill almost the whole picture.",
            )}
          />
          <Fig
            r={r}
            plate="A"
            rows={["cout-01", "cout-09", "cout-10", "cout-11", "cout-12", "cout-13", "cout-14"]}
            title={t("Un bloc par poste de dépense", "One block per spending line")}
            note={t(
              "Plateformes ML et développement en 2027 : montant non publié ici, surface laissée par les autres postes.",
              "ML and development platforms in 2027: amount not published here, area left by the other lines.",
            )}
          >
            <Blocks
              label={t("Dépenses mondiales en IA", "Worldwide AI spending")}
              periods={["2026", "2027"].map((year, i) => ({
                key: year,
                label: year,
                total: total[i],
                text: billions(total[i]),
              }))}
              items={blocks}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Le modèle", "The model"),
                t(
                  <>
                    <N>{billions(r.value("cout-13"))}</N> en 2026, soit environ{" "}
                    <N>{pct(one("cout-13", "label", "(environ # % du total IA)"))}</N> de la
                    dépense mondiale en IA.
                  </>,
                  <>
                    <N>{billions(r.value("cout-13"))}</N> in 2026, about{" "}
                    <N>{pct(one("cout-13", "label", "(environ # % du total IA)"))}</N> of
                    worldwide AI spending.
                  </>,
                ),
              ],
              [
                t("Les serveurs", "The servers"),
                t(
                  <>
                    De <N>{billions(servers[0])}</N> à <N>{billions(servers[1])}</N> en un an pour les
                    serveurs optimisés IA, dans l’infrastructure.
                  </>,
                  <>
                    From <N>{billions(servers[0])}</N> to <N>{billions(servers[1])}</N> in one year for
                    AI-optimized servers, within infrastructure.
                  </>,
                ),
              ],
              [
                t("Le total", "The total"),
                t(
                  <>
                    <N>+{pct(one("cout-01", "label", "(+# %)"))}</N> attendus entre 2026 et
                    2027.
                  </>,
                  <>
                    <N>+{pct(one("cout-01", "label", "(+# %)"))}</N> expected between 2026
                    and 2027.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "budgets-investissements-ia",
      nav: t("Votre budget", "Your budget"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="budgets-investissements-ia"
            kicker={t("Repères de prix", "Price references")}
          />
          <Fig
            r={r}
            plate="B"
            rows={["cout-07"]}
            quoted={[
              {
                label: t("Projets The Vibe Company", "The Vibe Company projects"),
                figure: builds,
                source: t("Introduction du jeu de données", "Introduction of the dataset"),
              },
            ]}
            title={t("Que permet votre budget ?", "What does your budget allow?")}
            lede={t(
              "Déplacez le curseur : du diagnostic public au projet sur mesure.",
              "Move the cursor: from the public check-up to the custom build.",
            )}
            note={t(
              "Projets The Vibe Company : fourchette donnée dans l’introduction du jeu de données.",
              "The Vibe Company projects: range given in the introduction of the dataset.",
            )}
          >
            <Ranges
              fr={r.fr}
              label={t("Budgets de projet", "Project budgets")}
              axis={budget}
              cursor={{
                label: t("Votre budget", "Your budget"),
                unit: currency,
                start: 60_000,
                step: 100,
              }}
              items={[
                {
                  id: "diag",
                  name: "Diag Data IA",
                  sub: t("Bpifrance, hors taxes", "Bpifrance, excluding VAT"),
                  spans: [
                    {
                      from: net,
                      to: ceiling,
                      text: t(`${r.n(net)} à ${flat(ceiling)}`, `${flat(net)} to ${flat(ceiling)}`),
                    },
                  ],
                  states: [
                    t("sous le reste à charge", "below the net cost"),
                    t("couvert, avec la subvention", "covered, with the grant"),
                    t("couvert", "covered"),
                  ],
                },
                {
                  id: "tvc",
                  name: t("Projet sur mesure", "Custom build"),
                  sub: "The Vibe Company",
                  tone: "focus",
                  spans: [{ from: low, to: higher, text: builds }],
                  states: [
                    t("sous le premier palier", "below the entry point"),
                    t("dans la fourchette", "within range"),
                    t("au-delà de la fourchette", "beyond the range"),
                  ],
                },
              ]}
            />
          </Fig>
          <div className="dh-pair">
            <Fig
              r={r}
              plate="C"
              rows={["cout-07"]}
              title={t("Un diagnostic, en partie payé", "A check-up, partly paid for")}
              lede={t(
                "Le Diag Data IA, pour les PME et ETI françaises éligibles.",
                "The Diag Data IA scheme, for eligible French SMEs and mid-caps.",
              )}
            >
              <Cut
                whole={{ text: flat(ceiling), label: t("plafond, hors taxes", "ceiling, excluding VAT") }}
                off={{
                  share: grant,
                  text: pct(grant),
                  label: t("payés par France 2030", "paid by France 2030"),
                }}
                left={{ text: flat(net), label: t("à votre charge", "left for you to pay") }}
              />
            </Fig>
            <Fig
              r={r}
              plate="D"
              rows={["cout-05"]}
              title={t("Le capital-risque suit les serveurs", "Venture capital follows the servers")}
              lede={t(
                "Investi dans les infrastructures IA, pays de l’OCDE.",
                "Invested in AI infrastructure, OECD countries.",
              )}
            >
              <Areas
                label={t("Capital-risque", "Venture capital")}
                items={[
                  square("vc-2025", r.value("cout-05"), billions(r.value("cout-05")), "2025", t("capital-risque", "venture capital"), "cout-05", "focus"),
                  square("vc-2024", r.value("cout-05", "valueOutput"), billions(r.value("cout-05", "valueOutput")), "2024", t("capital-risque", "venture capital"), "cout-05"),
                ]}
              />
            </Fig>
          </div>
          <Reads
            items={[
              [
                t("Grandes organisations", "Large organizations"),
                t(
                  <>
                    <N>{pct(r.value("cout-02"))}</N> ont augmenté leur budget IA en un an.{" "}
                    <N>{pct(r.value("cout-02", "valueOutput"))}</N> prévoient de continuer.
                  </>,
                  <>
                    <N>{pct(r.value("cout-02"))}</N> raised their AI budget within a year.{" "}
                    <N>{pct(r.value("cout-02", "valueOutput"))}</N> plan to keep going.
                  </>,
                ),
              ],
              [
                t("TPE et PME françaises", "French small businesses"),
                t(
                  <>
                    <N>{pct(r.value("cout-06"))}</N> paient pour une solution d’IA, et{" "}
                    <N>{pct(r.value("cout-06", "valueOutput"))}</N> parmi les seules PME.
                  </>,
                  <>
                    <N>{pct(r.value("cout-06"))}</N> pay for an AI solution, and{" "}
                    <N>{pct(r.value("cout-06", "valueOutput"))}</N> among SMEs alone.
                  </>,
                ),
              ],
              [
                t("Investisseurs", "Investors"),
                t(
                  <>
                    <N>+{pct(r.value("cout-04"))}</N> en 2025 pour l’investissement privé
                    mondial dans l’IA.
                  </>,
                  <>
                    <N>+{pct(r.value("cout-04"))}</N> in 2025 for global private investment
                    in AI.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "repartition-postes-cout",
      nav: t("Les postes de coût", "Cost lines"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="repartition-postes-cout"
            kicker={t("Ventilation", "Breakdown")}
          />
          <Fig
            r={r}
            plate="E"
            rows={["cout-09", "cout-10", "cout-11", "cout-12", "cout-13", "cout-14"]}
            title={t("Tout monte, les agents plus vite", "Everything rises, agents fastest")}
            lede={t(
              "En échelle log, une pente plus raide signale une croissance plus forte.",
              "On a log scale, a steeper slope means stronger growth.",
            )}
          >
            <Slopes
              fr={r.fr}
              label={t("Dépenses par poste", "Spending by line")}
              columns={["2026", "2027"]}
              scales={logAndLinear(slopes.flatMap((s) => s.cells.map((c) => c.v)), billions)}
              lines={slopes}
            />
          </Fig>
          <div className="dh-pair" data-split="narrow">
            <Fig
              r={r}
              plate="F"
              rows={["cout-15"]}
              title={t("Le même million de tokens", "The same million tokens")}
              lede={t(
                "À performance équivalente à GPT-3.5. Cherchez le carré orange.",
                "At GPT-3.5-equivalent performance. Look for the orange square.",
              )}
            >
              <Areas
                label={t("Prix d’un million de tokens", "Price of a million tokens")}
                items={[
                  square("t-2022", tokensBefore, r.price(tokensBefore, r.money("cout-15"), 0), before, t("par million de tokens", "per million tokens"), "cout-15"),
                  square("t-2024", tokensNow, r.price(tokensNow, r.money("cout-15")), now, t("par million de tokens", "per million tokens"), "cout-15", "focus"),
                ]}
              />
            </Fig>
            <Fig
              r={r}
              plate="G"
              rows={["cout-15"]}
              title={t("Et pour votre volume ?", "And for your volume?")}
              lede={t(
                "La facture d’un même usage, aux deux dates.",
                "The bill for the same usage, on both dates.",
              )}
              note={t(
                "Simulation : volume choisi, multiplié par le prix publié.",
                "Simulation: chosen volume, times the published price.",
              )}
            >
              <Scenario
                fr={r.fr}
                unit={r.money("cout-15")}
                after={t("par mois", "per month")}
                focus="t-2024"
                dial={{
                  label: t("Millions de tokens par mois", "Million tokens per month"),
                  unit: "M",
                  min: 1,
                  max: 10_000,
                  start: 500,
                  log: true,
                }}
                items={[
                  { id: "t-2022", name: before, rate: tokensBefore },
                  { id: "t-2024", name: now, rate: tokensNow },
                ]}
                note={t(
                  <>
                    Un prix divisé par plus de{" "}
                    <N>{r.n(one("cout-15", "figure", "Divisé par >#"))}</N> entre les deux
                    dates.
                  </>,
                  <>
                    A price more than{" "}
                    <N>{r.n(one("cout-15", "figure", "Divisé par >#"))}</N> times lower
                    between the two dates.
                  </>,
                )}
              />
              <p className="dh-pull">
                {t(
                  <>
                    Selon la tâche, <N>{r.n(fall[0])}</N> à <N>{r.n(fall[1])}</N> fois moins
                    cher chaque année.
                  </>,
                  <>
                    Depending on the task, <N>{r.n(fall[0])}</N> to <N>{r.n(fall[1])}</N>{" "}
                    times cheaper every year.
                  </>,
                )}
              </p>
            </Fig>
          </div>
          <Fig
            r={r}
            plate="H"
            rows={["cout-16"]}
            title={t("Construire, acheter, ou les deux", "Build, buy, or both")}
            lede={t(
              "Comment les organisations investissent dans l’IA.",
              "How organizations invest in AI.",
            )}
          >
            <Shares
              label={t("Modèles d’investissement", "Investment models")}
              parts={mixed}
              rest={{ of: 100, name: t("non précisé", "not specified") }}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "delais-deploiement-roi",
      nav: t("Le retour", "The return"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="delais-deploiement-roi"
            kicker={t("Retour sur investissement", "Return on investment")}
          />
          <Fig
            r={r}
            plate="I"
            rows={["cout-17", "cout-19"]}
            title={t("Où en est votre projet ?", "Where does your project stand?")}
            lede={t(
              "Avancez dans le temps depuis le lancement, et voyez quel retour est déjà attendu.",
              "Move through time from launch, and see which return is due by then.",
            )}
          >
            <Ranges
              fr={r.fr}
              label={t("Délais de retour sur investissement", "Payback periods")}
              axis={time}
              cursor={{
                label: t("Mois depuis le lancement", "Months since launch"),
                unit: "month",
                start: 18,
                step: 1,
              }}
              items={[
                {
                  id: "it",
                  name: t("Projet technologique classique", "Standard technology project"),
                  spans: [
                    {
                      from: usual[0],
                      to: usual[1],
                      text: t(`${usual[0]} à ${usual[1]} mois`, `${usual[0]} to ${usual[1]} months`),
                    },
                  ],
                  states: [
                    t("trop tôt", "too early"),
                    t("dans le délai attendu", "within the expected window"),
                    t("délai habituel dépassé", "past the usual window"),
                  ],
                },
                {
                  id: "ai",
                  name: t("Cas d’usage IA type", "Typical AI use case"),
                  tone: "focus",
                  spans: [
                    {
                      from: from * 12,
                      to: to * 12,
                      text: t(`${from} à ${to} ans`, `${from} to ${to} years`),
                    },
                  ],
                  states: [
                    t("trop tôt", "too early"),
                    t("dans le délai attendu", "within the expected window"),
                    t("délai habituel dépassé", "past the usual window"),
                  ],
                },
                {
                  id: "agents",
                  name: t("IA agentique", "Agentic AI"),
                  sub: t(`${pct(seen)} voient déjà un retour`, `${pct(seen)} already see a return`),
                  tone: "twin",
                  spans: [
                    {
                      from: 0,
                      to: soonYears * 12,
                      text: t(
                        `${pct(soon)} l’attendent sous ${soonYears} ans`,
                        `${pct(soon)} expect it within ${soonYears} years`,
                      ),
                    },
                    {
                      from: laterFrom * 12,
                      to: laterTo * 12,
                      text: t(
                        `${pct(later)} entre ${laterFrom} et ${laterTo} ans`,
                        `${pct(later)} in ${laterFrom} to ${laterTo} years`,
                      ),
                    },
                  ],
                  states: ["", t("les avis se partagent", "opinions differ"), ""],
                },
              ]}
            />
          </Fig>
          <Fig
            r={r}
            plate="J"
            rows={["cout-18", "cout-19"]}
            title={t("Un retour en moins d’un an, c’est rare", "A return within a year is rare")}
            lede={t(
              "Un carré : une organisation sur cent, zone EMEA.",
              "One square: one organization in a hundred, EMEA.",
            )}
          >
            <Units
              cols={10}
              sets={[
                {
                  id: "all",
                  v: r.value("cout-18"),
                  label: t(
                    `rentables en moins de ${months} mois`,
                    `paid back within ${months} months`,
                  ),
                },
                {
                  id: "best",
                  v: r.value("cout-18", "valueOutput"),
                  label: t("sur leurs meilleurs projets", "on their best projects"),
                },
                {
                  id: "agents",
                  v: seen,
                  label: t(
                    "voient déjà un retour sur leurs agents",
                    "already see a return on their agents",
                  ),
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
          <Fig
            r={r}
            plate="K"
            rows={["cout-03", "cout-20", "cout-21", "cout-23", "cout-24"]}
            title={t("Les bons élèves, et les freins", "The leaders, and the brakes")}
            lede={t(
              <>
                Les leaders du ROI : les <N>{pct(leaders)}</N> d’organisations les plus
                performantes chez Deloitte.
              </>,
              <>
                ROI leaders: the top <N>{pct(leaders)}</N> of organizations in the Deloitte
                survey.
              </>,
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Pratiques et freins", "Practices and brakes")}
              tabs={t("Lecture", "Reading")}
              views={habits}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Payer change la donne", "Paying makes a difference"),
                t(
                  <>
                    <N>{pct(r.value("cout-22"))}</N> des TPE-PME qui utilisent l’IA y voient un
                    effet positif. Chez celles qui paient leur solution :{" "}
                    <N>{pct(r.value("cout-22", "valueOutput"))}</N>.
                  </>,
                  <>
                    <N>{pct(r.value("cout-22"))}</N> of French small businesses using AI see a
                    positive effect. Among those paying for it:{" "}
                    <N>{pct(r.value("cout-22", "valueOutput"))}</N>.
                  </>,
                ),
              ],
              [
                t("Qui pilote", "Who leads"),
                t(
                  <>
                    <N>{pct(r.value("cout-24", "valueOutput"))}</N> des organisations confient
                    le pilotage de l’IA à leur PDG.
                  </>,
                  <>
                    <N>{pct(r.value("cout-24", "valueOutput"))}</N> of organizations have their
                    CEO as the primary AI sponsor.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "valeur-economique-productivite",
      nav: t("La valeur", "The value"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="valeur-economique-productivite"
            kicker={t("Productivité", "Productivity")}
          />
          <div className="dh-pair">
            <Fig
              r={r}
              plate="L"
              rows={["cout-25"]}
              title={t(
                <>
                  Une tâche à <N>{r.price(r.value("cout-25"), r.money("cout-25"), 0)}</N>
                </>,
                <>
                  A <N>{r.price(r.value("cout-25"), r.money("cout-25"), 0)}</N> task
                </>,
              )}
              lede={t(
                "Le coût humain d’une tâche moyenne, et ce que l’IA en retire.",
                "The human cost of an average task, and what AI takes off it.",
              )}
            >
              <Cut
                whole={{
                  text: `${r.n(hours, 1)} h`,
                  label: t("sans IA", "without AI"),
                }}
                off={{
                  share: faster,
                  text: `-${pct(faster)}`,
                  label: t("de temps, environ", "of the time, about"),
                }}
                left={{ label: t("avec IA", "with AI") }}
              />
            </Fig>
            <Fig
              r={r}
              plate="M"
              rows={["cout-29"]}
              title={t("Des minutes, chaque jour", "Minutes, every day")}
              lede={t(
                "Le temps que les utilisateurs disent gagner par jour actif. Un tour, une heure.",
                "The time users say they save per active day. One turn, one hour.",
              )}
            >
              <Clocks
                items={[
                  day("usual", t("en moyenne", "on average"), usualDay),
                  day(
                    "skilled",
                    t(
                      "en data science, ingénierie et communication",
                      "in data science, engineering and communications",
                    ),
                    skilledDay,
                  ),
                ]}
              />
            </Fig>
          </div>
          <Fig
            r={r}
            plate="N"
            rows={["cout-25", "cout-27", "cout-28", "cout-30"]}
            title={t("Trois façons de mesurer le gain", "Three ways to measure the gain")}
            lede={t(
              "Le temps estimé par tâche, ce que déclarent les salariés, ce que mesurent les études.",
              "Time estimated per task, what workers report, what studies measure.",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Gains par métier", "Gains by role")}
              tabs={t("Mesure", "Measure")}
              views={gains}
            />
          </Fig>
          <Reads
            items={[
              [
                t("À l’échelle d’un pays", "At the scale of a country"),
                t(
                  <>
                    <N>+{pct(r.value("cout-26"))}</N> par an : ce que les modèles actuels
                    pourraient ajouter à la productivité américaine sur {horizon} ans.
                  </>,
                  <>
                    <N>+{pct(r.value("cout-26"))}</N> a year: what today’s models could add to
                    US labor productivity over {horizon} years.
                  </>,
                ),
              ],
              [
                t("De nouveaux gestes", "New skills"),
                t(
                  <>
                    <N>{pct(one("cout-29", "figure", "(# % réalisent"))}</N> des utilisateurs
                    réalisent des tâches auparavant hors de portée.
                  </>,
                  <>
                    <N>{pct(one("cout-29", "figure", "(# % réalisent"))}</N> of users complete
                    tasks that were out of reach before.
                  </>,
                ),
              ],
              [
                t("La limite", "The limit"),
                t(
                  "Les gains faiblissent sur les tâches qui demandent un raisonnement profond, note Stanford HAI.",
                  "Gains shrink on tasks that call for deep reasoning, Stanford HAI notes.",
                ),
              ],
            ]}
          />
        </>
      ),
    },
  ];
}
