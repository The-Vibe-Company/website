import { axis, fromZero } from "@/lib/data-axis";
import { inWords } from "@/lib/data-format";
import { frame } from "@/lib/data-scale";
import type { Reader } from "@/lib/data-reader";
import type { Stat } from "@/lib/data-hub";
import { ChapterHead } from "../chapter";
import type { Lane } from "../kit/Lanes";
import type { Row } from "../kit/Rows";
import { Rows, Scenario, Slopes, Units } from "../live";
import { Big, Fig, Head, N, Off, Reads, type Section } from "../parts";
import { planCharts, planTip } from "./plans";

export function codingAgents(r: Reader): Section[] {
  const { t } = r;
  const pct = (v: number) => r.pct(v);
  const first = (id: string, field: "figure" | "label" | "note", template: string) =>
    r.read(id, field, template)[0];

  // Terminal-Bench 4.1: a score and its margin, both as published.
  const bench = ["coding-23", "coding-24", "coding-25", "coding-26"].map(
    (id): Row => {
      const [score, margin] = r.read(id, "figure", "# % ± # %");
      const [model, agent] = r.row(id).model.split(" + ");
      return {
        id,
        name: agent,
        sub: model,
        v: score,
        lo: score - margin,
        hi: score + margin,
        text: r.row(id).figure,
        tip: {
          title: r.row(id).model,
          rows: [
            [t("Tâches résolues", "Tasks resolved"), r.pct(score, 1)],
            [t("Marge publiée", "Published margin"), "± " + r.pct(margin, 1)],
          ],
          note: r.row(id).note,
        },
      };
    },
  );

  // Individual plans, one lane per publisher, each price in the currency of its row.
  const [, proMonthly] = r.read("coding-01", "figure", "# $ par mois en annuel, # $ en mensuel");
  const proTiers = r.read(
    "coding-05",
    "figure",
    "# €, # € ou # € TTC par mois",
    "$#, $#, or $# per month",
  );
  const xTiers = r.read("coding-36", "figure", "# $, # $, # $ ou # $ HT par mois");
  const [, googlePro, googleUltra] = r.read("coding-38", "figure", "# $, # $ ou dès # $ par mois");
  const plans: Record<string, [id: string, price: number, name: string, from?: string][]> = {
    Anthropic: [
      ["coding-01", r.value("coding-01"), "Pro"],
      ["coding-01", proMonthly, "Pro"],
      ["coding-02", r.value("coding-02"), "Max"],
      ["coding-03", r.value("coding-03"), "Ultra"],
    ],
    OpenAI: [
      ["coding-41", r.value("coding-41"), "Go"],
      ["coding-04", r.value("coding-04"), "Plus"],
      ...proTiers.map((v): [string, number, string] => ["coding-05", v, "Pro"]),
    ],
    GitHub: [
      ["coding-06", r.value("coding-06"), "Copilot Pro"],
      ["coding-07", r.value("coding-07"), "Copilot Pro+"],
      ["coding-08", r.value("coding-08"), "Copilot Max"],
    ],
    Cognition: [
      ["coding-09", r.value("coding-09"), "Devin Pro"],
      ["coding-10", r.value("coding-10"), "Devin Max"],
    ],
    "Amazon Web Services": [
      ["coding-11", r.value("coding-11"), "Q Developer Pro"],
    ],
    xAI: ["Plus", "Premium", "Super", "Ultra"].map((name, i) => ["coding-36", xTiers[i], name]),
    Google: [
      ["coding-38", googlePro, "Google AI Pro"],
      ["coding-38", googleUltra, "Google AI Ultra", t("dès ", "from ")],
    ],
  };
  /** The two plans the scale opens on. */
  const opens = (id: string, v: number) =>
    ["coding-41", "coding-36"].includes(id) && v === r.value(id);
  const lanes: Lane[] = Object.entries(plans).map(([name, marks]) => ({
    key: name,
    name,
    marks: marks.map(([id, v, plan, from = ""], i) => {
      const { model, provider, note } = r.row(id);
      return {
        id: id + "-" + i,
        x: v,
        text: `${plan} ${from}${r.paid(id, v)}`,
        shape: r.shape(provider),
        tone: opens(id, v) ? "focus" : undefined,
        tip: {
          title: model,
          group: name,
          rows: planTip(r, from + r.paid(id, v), model.includes(plan) ? undefined : plan),
          note,
        },
      };
    }),
  }));

  const credits = (
    [
      ["coding-06", "# $ de crédits IA mensuels"],
      ["coding-07", "# $ de crédits IA mensuels"],
      ["coding-08", "# $ de crédits IA mensuels"],
      ["coding-02", "Inclut # $ par mois de crédits API"],
      ["coding-03", "Inclut # $ par mois de crédits API"],
    ] as const
  ).map(([id, template]): Row => {
    const back = first(id, "note", template);
    const s = r.row(id);
    return {
      id,
      name: s.model.replace("GitHub ", ""),
      sub: s.provider === "GitHub" ? t("crédits IA", "AI credits") : t("crédits API", "API credits"),
      shape: r.shape(s.provider),
      w: s.valueInput!,
      wText: r.paid(id, s.valueInput!),
      v: back,
      text: r.paid(id, back),
      tip: {
        title: s.model,
        group: s.provider,
        rows: [
          [t("Prix par mois", "Price per month"), r.paid(id, s.valueInput!)],
          [t("Crédits inclus", "Credits included"), r.paid(id, back)],
        ],
        note: s.note,
      },
    };
  });

  const mixedTeamCurrency =
    new Set(r.rows("prix-equipes").map((s) => r.money(s.id).currency)).size > 1;
  const seat = (id: string, rate: number, name = r.row(id).model.replace(/ \(.*\)$/, "")) => ({
    id: id + name,
    name,
    sub: t(`${r.paid(id, rate)} par personne`, `${r.paid(id, rate)} per person`),
    shape: r.shape(r.row(id).provider),
    rate,
    ...(mixedTeamCurrency ? { currency: r.money(id) } : {}),
  });
  /** A seat sold at several levels counts at the first one. */
  const firstSeat = (id: string) => ({
    ...seat(id, r.value(id)),
    sub: t(`dès ${r.paid(id, r.value(id))} par personne`, `from ${r.paid(id, r.value(id))} per person`),
  });
  const [smallest, largest] = r.read("coding-14", "note", "Équipes de # à # personnes");
  const premium = first("coding-14", "note", "Siège Premium : # $ en annuel");
  const crew = first("coding-18", "figure", "# $ par mois pour jusqu'à # membres");
  const [, members] = r.read("coding-18", "figure", "# $ par mois pour jusqu'à # membres");

  const stars = r.rows("open-source") as Stat[];
  const verified = r.read("coding-27", "note", "# tâches résolues sur #");
  const multilingual = r.read("coding-28", "note", "# tâches résolues sur #");
  const prsBefore = first("coding-32", "note", "Contre # % en mars 2026");
  const agenticBefore = first("coding-33", "note", "Contre # % un an plus tôt");
  const execution = first("coding-35", "note", "qu'environ # % des décisions d'exécution");
  const over = (v: number) => "> " + pct(v);

  return [
    {
      id: "studio",
      nav: t("Le podium", "The podium"),
      body: (
        <>
          <Head
            stage
            id="studio"
            kicker={t("Pièce maîtresse", "Centerpiece")}
            title={t("Le podium tient dans la marge", "The podium fits inside the margin")}
            lede={t(
              "Un score de benchmark arrive avec sa marge. Passez d’un agent à l’autre : sa marge s’étend sur toute la planche, et vous voyez qui s’y trouve encore.",
              "A benchmark score comes with its margin. Move from one agent to the next: its margin stretches across the plate, and you see who still stands inside.",
            )}
          />
          <Fig
            r={r}
            plate="A"
            rows={bench.map((row) => row.id)}
            title={t(
              "Quatre duos agent et modèle, des marges qui se chevauchent",
              "Four pairings of agent and model, overlapping margins",
            )}
            note={t(
              "Taux de résolution sur Terminal-Bench 4.1.",
              "Resolution rate on Terminal-Bench 4.1.",
            )}
          >
            <Rows
              cast
              fr={r.fr}
              label={t(
                "Scores à Terminal-Bench 4.1 et leurs marges",
                "Terminal-Bench 4.1 scores and their margins",
              )}
              views={[
                {
                  key: "terminal",
                  label: "Terminal-Bench 4.1",
                  axis: t("Tâches résolues", "Tasks resolved"),
                  mark: "dot",
                  rows: bench,
                  scales: [
                    axis(
                      bench.map((row) => row.v),
                      (v) => r.pct(v, 1),
                      frame(
                        bench.flatMap((row) => [row.lo!, row.hi!]),
                        false,
                        0.05,
                      ),
                      8,
                    ),
                  ],
                },
              ]}
            />
          </Fig>
          <Reads
            items={[
              [
                t("En tête", "In front"),
                t(
                  <>
                    GitHub Copilot avec Copilot Fusion : <N>{r.pct(bench[0].v, 1)}</N>{" "}
                    des tâches résolues.
                  </>,
                  <>
                    GitHub Copilot with Copilot Fusion: <N>{r.pct(bench[0].v, 1)}</N>{" "}
                    of tasks resolved.
                  </>,
                ),
              ],
              [
                t("Juste derrière", "Right behind"),
                t(
                  <>
                    Claude Code prend les deux places suivantes, avec Opus 5.6
                    (<N>{r.pct(bench[1].v, 1)}</N>) puis Sonnet 5.6 (
                    <N>{r.pct(bench[2].v, 1)}</N>).
                  </>,
                  <>
                    Claude Code takes the next two places, with Opus 5.6 (
                    <N>{r.pct(bench[1].v, 1)}</N>) then Sonnet 5.6 (
                    <N>{r.pct(bench[2].v, 1)}</N>).
                  </>,
                ),
              ],
              [
                t("Ce que ça change", "What it means"),
                t(
                  "Quand les marges se recouvrent, le rang ne suffit pas pour choisir. Le prix et l’usage comptent autant.",
                  "When margins overlap, rank alone does not settle the choice. Price and use matter as much.",
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "prix-individuels",
      nav: t("Pour un développeur", "For one developer"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="prix-individuels"
            kicker={t("Offres individuelles", "Individual plans")}
          />
          <Fig
            r={r}
            plate="B"
            rows={[
              ...Object.values(plans).flat().map(([id]) => id),
              "coding-40",
              "coding-12",
              "coding-13",
            ]}
            title={t(
              "Sept éditeurs, de l’entrée de gamme au plus cher",
              "Seven publishers, from entry level to top tier",
            )}
            lede={t(
              <>
                ChatGPT Go et The X Subscription ouvrent l’échelle, à{" "}
                <N>{r.paid("coding-41", r.value("coding-41"))}</N> et{" "}
                <N>{r.paid("coding-36", xTiers[0])}</N>. Le haut est tenu par ChatGPT Pro,
                à <N>{r.paid("coding-05", proTiers[2])}</N>.
              </>,
              <>
                ChatGPT Go and The X Subscription open the scale at{" "}
                <N>{r.paid("coding-36", xTiers[0])}</N>. The top belongs to ChatGPT Pro, at{" "}
                <N>{r.paid("coding-05", proTiers[2])}</N>.
              </>,
            )}
            note={t(
              "Claude Pro apparaît deux fois, en annuel et en mensuel. The X Subscription affiche ses prix hors taxes.",
              "Claude Pro appears twice, yearly and monthly. The X Subscription lists its prices before tax.",
            )}
          >
            {planCharts(
              r,
              t("Offres individuelles par éditeur", "Individual plans by publisher"),
              lanes,
            )}
            <Off
              r={r}
              ids={["coding-40", "coding-12", "coding-13"]}
              why={t(
                "ChatGPT Free et la première offre de Google Antigravity sont gratuits, et JetBrains facture à l’année : ces prix ne se placent pas sur une échelle d’offres payantes au mois.",
                `ChatGPT Free and the first tier of Google Antigravity cost nothing, and JetBrains bills by the year, ${inWords(r.currency("coding-12", "coding-13"), false)}: these prices have no place on a scale of paid monthly plans.`,
              )}
            />
          </Fig>
          <Fig
            r={r}
            plate="C"
            rows={credits.map((row) => row.id)}
            title={t(
              "Ce qui vous revient en crédits",
              "What comes back to you in credits",
            )}
            lede={t(
              "Certaines offres rendent en crédits autant que leur prix, ou davantage.",
              "Some plans give back in credits as much as they cost, or more.",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Prix et crédits inclus", "Price and included credits")}
              views={[
                {
                  key: "credits",
                  label: t("Crédits", "Credits"),
                  axis: t("Par mois", "Per month"),
                  mark: "dot",
                  rows: credits,
                  scales: [
                    fromZero(
                      credits.flatMap((row) => [row.v, row.w!]),
                      (v) => r.paid(credits.map((row) => row.id), v),
                    ),
                  ],
                  legend: [
                    { tone: "peer", label: t("Prix de l’offre", "Plan price") },
                    { tone: "focus", label: t("Crédits inclus", "Credits included") },
                  ],
                },
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "prix-equipes",
      nav: t("Pour une équipe", "For a team"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="prix-equipes"
            kicker={t("Simulation", "Simulation")}
          />
          <Fig
            r={r}
            plate="D"
            rows={r.rows("prix-equipes").map((s) => s.id)}
            title={t(
              "Votre équipe, huit factures",
              "Your team, eight bills",
            )}
            lede={t(
              "Réglez la taille de l’équipe. Le forfait de Devin ne bouge pas, les autres suivent le nombre de sièges.",
              "Set the size of the team. Devin’s flat fee stays put, the others follow the number of seats.",
            )}
            note={t(
              "Montants simulés : tarif publié x nombre de personnes, en engagement annuel quand il existe.",
              "Simulated amounts: published rate x number of people, on a yearly term where there is one.",
            )}
          >
            <Scenario
              fr={r.fr}
              unit={{ currency: mixedTeamCurrency ? r.currency("coding-14") : r.currency(...r.rows("prix-equipes")) }}
              after={t("/ mois", "/ month")}
              dial={{
                label: t("Personnes à équiper", "People to equip"),
                unit: t("personnes", "people"),
                min: smallest,
                max: largest,
                start: 12,
              }}
              items={[
                seat("coding-16", r.value("coding-16")),
                seat("coding-14", r.value("coding-14")),
                seat("coding-15", r.value("coding-15")),
                firstSeat("coding-39"),
                firstSeat("coding-37"),
                seat("coding-17", r.value("coding-17")),
                seat("coding-14", premium, t("Claude Team, siège Premium", "Claude Team, Premium seat")),
                {
                  id: "coding-18",
                  name: r.row("coding-18").model,
                  sub: t(
                    `forfait, jusqu’à ${members} membres`,
                    `flat fee, up to ${members} members`,
                  ),
                  shape: r.shape(r.row("coding-18").provider),
                  flat: crew,
                  max: members,
                  beyond: t("au-delà du forfait", "beyond the flat fee"),
                },
              ]}
              note={t(
                "Hors usage supplémentaire et hors taxes éventuelles. Le montant dépend de votre curseur : ce n’est pas un devis.",
                "Extra usage and any taxes left out. The amount depends on your dial: it is not a quote.",
              )}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "open-source",
      nav: t("Les agents ouverts", "Open agents"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="open-source"
            kicker="Open source"
          />
          <Fig
            r={r}
            plate="E"
            rows={stars.map((s) => s.id)}
            title={t(
              "OpenCode passe devant Codex CLI",
              "OpenCode sits ahead of Codex CLI",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Étoiles GitHub par dépôt", "GitHub stars by repository")}
              views={[
                {
                  key: "stars",
                  label: t("Étoiles", "Stars"),
                  axis: t("Étoiles GitHub", "GitHub stars"),
                  mark: "bar",
                  scales: [
                    fromZero(
                      stars.map((s) => s.valueInput!),
                      (v) => r.n(v),
                    ),
                  ],
                  rows: stars.map((s, i) => ({
                    id: s.id,
                    name: s.model,
                    sub: /(Licence \S+|\S+ license)/i.exec(s.note)?.[0].replace(/\.$/, ""),
                    v: s.valueInput!,
                    text: r.n(s.valueInput!),
                    tone: i ? "peer" : "focus",
                    tip: {
                      title: s.model,
                      group: s.provider,
                      rows: [[t("Étoiles", "Stars"), r.n(s.valueInput!)]],
                      note: s.note,
                    },
                  })),
                },
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "benchmarks",
      nav: "SWE-bench",
      body: (
        <>
          <ChapterHead r={r} id="benchmarks" kicker="Benchmarks" />
          <Fig
            r={r}
            plate="F"
            rows={["coding-27", "coding-28"]}
            title={t("Un carré par tâche", "One square per task")}
            lede={t(
              "En orange, les tâches résolues. La grille de gauche est plus haute : son test compte plus de tâches.",
              "In orange, the tasks resolved. The left grid is taller: its test holds more tasks.",
            )}
          >
            <Units
              cols={25}
              sets={[
                { id: "coding-27", name: "SWE-bench Verified", of: verified },
                { id: "coding-28", name: "SWE-bench Multilingual", of: multilingual },
              ].map(({ id, name, of: [value, total] }) => ({
                id,
                value,
                total,
                figure: <Big r={r} v={r.value(id)} unit="%" min={1} />,
                label: (
                  <>
                    {r.row(id).model}, {name}
                  </>
                ),
                text: t(
                  `${value} tâches résolues sur ${total}`,
                  `${value} tasks resolved out of ${total}`,
                ),
                note: r.row(id).note,
              }))}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "adoption",
      nav: t("L’usage réel", "Real use"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="adoption"
            kicker={t("Enquêtes et plateformes", "Surveys and platforms")}
          />
          <Fig
            r={r}
            plate="G"
            rows={["coding-32", "coding-33"]}
            title={t(
              "Sur GitHub, l’agent commence le travail",
              "On GitHub, the agent starts the work",
            )}
          >
            <Slopes
              fr={r.fr}
              label={t("Avant et maintenant sur GitHub", "Before and now on GitHub")}
              columns={[t("Avant", "Before"), "Octoverse 2026"]}
              scales={[
                {
                  domain: frame(
                    [prsBefore, agenticBefore, r.value("coding-32"), r.value("coding-33")],
                    false,
                    0.12,
                  ),
                },
              ]}
              lines={[
                {
                  id: "coding-33",
                  name: t("Fonctions agentiques de Copilot", "Agentic features in Copilot"),
                  tone: "twin",
                  cells: [
                    { v: agenticBefore, text: pct(agenticBefore) },
                    { v: r.value("coding-33"), text: pct(r.value("coding-33")) },
                  ],
                  tip: {
                    title: r.row("coding-33").model,
                    rows: [
                      [t("Un an plus tôt", "A year earlier"), pct(agenticBefore)],
                      ["Octoverse 2026", pct(r.value("coding-33"))],
                    ],
                    note: r.row("coding-33").label,
                  },
                },
                {
                  id: "coding-32",
                  name: t("Pull requests démarrées par un agent", "Pull requests started by an agent"),
                  tone: "focus",
                  cells: [
                    { v: prsBefore, text: pct(prsBefore) },
                    { v: r.value("coding-32"), text: over(r.value("coding-32")) },
                  ],
                  tip: {
                    title: r.row("coding-32").model,
                    rows: [
                      [t("Mars 2026", "March 2026"), pct(prsBefore)],
                      [
                        t("Septembre 2026", "September 2026"),
                        over(r.value("coding-32")),
                      ],
                    ],
                    note: r.row("coding-32").label,
                  },
                },
              ]}
            />
          </Fig>
          <Fig
            r={r}
            plate="H"
            rows={["coding-35"]}
            title={t(
              "Vous tenez le plan, l’agent tient le clavier",
              "You hold the plan, the agent holds the keyboard",
            )}
            lede={t(
              "Sur cent décisions d’une session Claude Code typique, celles que prend la personne.",
              "Out of a hundred decisions in a typical Claude Code session, the ones the person makes.",
            )}
            note={t("Parts approximatives.", "Approximate shares.")}
          >
            <Units
              cols={20}
              sets={[
                {
                  id: "plan",
                  value: r.value("coding-35"),
                  total: 100,
                  figure: (
                    <>
                      <small>~</small>
                      <Big r={r} v={r.value("coding-35")} unit="%" />
                    </>
                  ),
                  label: t("des décisions de planification", "of planning decisions"),
                  text: t(
                    `Environ ${r.value("coding-35")} % des décisions de planification`,
                    `About ${r.value("coding-35")}% of planning decisions`,
                  ),
                },
                {
                  id: "run",
                  value: execution,
                  total: 100,
                  figure: (
                    <>
                      <small>~</small>
                      <Big r={r} v={execution} unit="%" />
                    </>
                  ),
                  label: t("des décisions d’exécution", "of execution decisions"),
                  text: t(
                    `Environ ${execution} % des décisions d’exécution`,
                    `About ${execution}% of execution decisions`,
                  ),
                },
              ]}
            />
          </Fig>
          <Reads
            items={[
              [
                "Stack Overflow",
                t(
                  <>
                    <N>{pct(r.value("coding-31"))}</N> des répondants utilisent des
                    assistants et agents de code au quotidien. Claude Code est cité
                    par <N>{pct(r.value("coding-29"))}</N>, Copilot par{" "}
                    <N>{pct(r.value("coding-30"))}</N>.
                  </>,
                  <>
                    <N>{pct(r.value("coding-31"))}</N> of respondents use coding
                    assistants and agents every day. Claude Code is named by{" "}
                    <N>{pct(r.value("coding-29"))}</N>, Copilot by{" "}
                    <N>{pct(r.value("coding-30"))}</N>.
                  </>,
                ),
              ],
              [
                "JetBrains",
                t(
                  <>
                    Plus de la moitié des développeurs salariés passent par un agent
                    pour plus de <N>{pct(r.value("coding-34"))}</N> de leurs tâches.
                  </>,
                  <>
                    More than half of employed developers use an agent for over{" "}
                    <N>{pct(r.value("coding-34"))}</N> of their tasks.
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
