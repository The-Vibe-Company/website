import { around, fromZero } from "@/lib/data-axis";
import { frame } from "@/lib/data-scale";
import type { Reader } from "@/lib/data-reader";
import type { Stat } from "@/lib/data-hub";
import { TESTS } from "../figures";
import type { TipData } from "../kit/core";
import type { PathModel } from "../kit/Paths";
import type { Row, RowsView } from "../kit/Rows";
import { Paths, Rows, Slopes } from "../live";
import { ChapterHead, Fig, Head, N, Reads, type Section } from "../parts";

export function benchmarks(r: Reader): Section[] {
  const { t } = r;
  const pct = (v: number) => r.pct(v, 1);
  const points = (v: number) => r.n(v);
  const score = (s: Stat) => (s.kind === "index" ? points : pct)(s.valueInput!);
  const tip = (s: Stat, test: string): TipData => ({
    title: s.model,
    group: s.provider,
    rows: [[test, score(s)]],
    note: s.label,
  });

  const axes: { key: keyof typeof TESTS; label: string; sub: string }[] = [
    { key: "index", label: t("Indice général", "General index"), sub: "Artificial Analysis" },
    { key: "hle", label: "HLE-Diamond", sub: t("raisonnement et savoir", "reasoning and knowledge") },
    { key: "terminal", label: "Terminal-Bench 4.1", sub: t("travail en terminal", "terminal work") },
    { key: "frontier", label: "FrontierCode-AA 2.0", sub: t("génie logiciel", "software engineering") },
    { key: "arc2", label: "ARC-AGI-2", sub: t("énigmes", "puzzles") },
    { key: "arc3", label: "ARC-AGI-3", sub: t("jeux", "games") },
  ];
  const names = [
    ...new Set(Object.values(TESTS).flat().map((id) => r.row(id).model)),
  ];
  const models = names.map((name): PathModel => ({
    id: name,
    name,
    shape: "",
    cells: axes.map(({ key, label }) => {
      const s = TESTS[key].map(r.row).find((row) => row.model === name);
      return s
        ? { id: s.id, v: s.valueInput!, text: score(s), tip: tip(s, label) }
        : null;
    }),
  }));
  for (const m of models)
    m.shape = r.shape(
      r.row(m.cells.find((cell) => cell !== null)!.id).provider,
    );

  /** A ranking of measured scores, on the full scale of the test. */
  const ranking = (
    key: string,
    label: string,
    ids: string[],
    full?: number,
  ): RowsView => {
    const rows = ids.map(r.row);
    const values = rows.map((s) => s.valueInput!);
    const text = rows[0].kind === "index" ? points : pct;
    return {
      key,
      label,
      axis: rows[0].kind === "index" ? t("Points", "Points") : t("Score", "Score"),
      mark: "bar",
      scales: [fromZero(values, text, full, 6)],
      rows: rows.map((s) => ({
        id: s.id,
        name: s.model,
        shape: r.shape(s.provider),
        v: s.valueInput!,
        text: text(s.valueInput!),
        tone: s.valueInput === Math.max(...values) ? "focus" : "peer",
        tip: tip(s, label),
      })),
    };
  };

  // Names of the evaluations behind the index, as its note lists them.
  const parts = /\((\d+) [^:]+: (.+)\)\.$/.exec(r.row("bench-01").note)!;
  const evaluations = parts[2].split(", ");

  const scale: Record<string, string> = {
    [r.row("bench-11").model]: "bench-17",
    [r.row("bench-12").model]: "bench-18",
  };
  const hleRows = TESTS.hle.map(r.row).map((s): Row => {
    const other = scale[s.model] && r.row(scale[s.model]);
    return {
      id: s.id,
      name: s.model,
      shape: r.shape(s.provider),
      v: s.valueInput!,
      text: pct(s.valueInput!),
      ...(other && { w: other.valueInput!, wText: pct(other.valueInput!) }),
      tip: {
        title: s.model,
        group: s.provider,
        rows: [
          ["Artificial Analysis", pct(s.valueInput!)],
          ...(other
            ? ([["Scale Labs", pct(other.valueInput!)]] as [string, string][])
            : []),
        ],
        note: s.note,
      },
    };
  });

  /** The same model on the same test, by its own lab and by a third party. */
  const pairs = [
    ["bench-19", "bench-35"],
    ["bench-24", "bench-36"],
    ["bench-22", "bench-38"],
    ["bench-14", "bench-40"],
  ].map(([outside, lab]): Row => {
    const [a, b] = [r.row(outside), r.row(lab)];
    const test = outside === "bench-14" ? "HLE-Diamond" : "Terminal-Bench 4.1";
    return {
      id: lab,
      name: b.model,
      sub: test,
      shape: r.shape(b.provider),
      w: a.valueInput!,
      wText: pct(a.valueInput!),
      v: b.valueInput!,
      text: pct(b.valueInput!),
      tone: "twin",
      tip: {
        title: b.model,
        group: test,
        rows: [
          [a.source, pct(a.valueInput!)],
          [t("Par ", "By ") + b.provider, pct(b.valueInput!)],
        ],
        note: b.note,
      },
    };
  });
  const v = (id: string) => pct(r.value(id));

  return [
    {
      id: "studio",
      nav: t("Six épreuves", "Six tests"),
      body: (
        <>
          <Head
            stage
            id="studio"
            kicker={t("Pièce maîtresse", "Centerpiece")}
            title={t("Aucun modèle ne gagne partout", "No model wins everywhere")}
            lede={t(
              "Un tracé par modèle, un axe par épreuve. Quand les lignes se croisent, le classement change. Suivez-en deux à la fois.",
              "One path per model, one axis per test. Where the lines cross, the ranking changes. Follow two at a time.",
            )}
          />
          <Fig
            r={r}
            plate="A"
            rows={Object.values(TESTS).flat()}
            title={t(
              "Onze modèles face à six épreuves",
              "Eleven models against six tests",
            )}
            note={t(
              "Scores mesurés par un tiers, hors annonces des laboratoires.",
              "Scores measured by a third party, lab announcements left out.",
            )}
          >
            <Paths
              fr={r.fr}
              label={t(
                "Scores des modèles par épreuve. Flèches pour suivre un tracé, Entrée pour le colorer.",
                "Scores of the models by test. Arrow keys to follow a path, Enter to colour it.",
              )}
              axes={axes}
              models={models}
              start={[r.row("bench-01").model, r.row("bench-03").model]}
            />
          </Fig>
          <Reads
            items={[
              [
                "Claude Opus 5.6",
                t(
                  <>
                    Premier de l’indice général avec <N>{points(r.value("bench-01"))}</N>{" "}
                    points, de Terminal-Bench 4.1 (<N>{v("bench-19")}</N>) et
                    d’ARC-AGI-3 (<N>{v("bench-32")}</N>).
                  </>,
                  <>
                    First on the general index with <N>{points(r.value("bench-01"))}</N>{" "}
                    points, on Terminal-Bench 4.1 (<N>{v("bench-19")}</N>) and on
                    ARC-AGI-3 (<N>{v("bench-32")}</N>).
                  </>,
                ),
              ],
              [
                "Claude Fable 5.2",
                t(
                  <>
                    Devant sur le raisonnement et les connaissances : <N>{v("bench-11")}</N>{" "}
                    à HLE-Diamond, contre <N>{v("bench-12")}</N> pour Opus.
                  </>,
                  <>
                    Ahead on reasoning and knowledge: <N>{v("bench-11")}</N> on
                    HLE-Diamond, against <N>{v("bench-12")}</N> for Opus.
                  </>,
                ),
              ],
              [
                "GPT-6.3 Astra",
                t(
                  <>
                    Devant sur ARC-AGI-2, d’un souffle :{" "}
                    <N>{v("bench-28")}</N> contre <N>{v("bench-29")}</N>.
                  </>,
                  <>
                    Ahead on ARC-AGI-2, by a whisker: <N>{v("bench-28")}</N>{" "}
                    against <N>{v("bench-29")}</N>.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "indice-general",
      nav: t("L’indice général", "The general index"),
      surface: "paper",
      body: (
        <>
          <ChapterHead
            r={r}
            id="indice-general"
            kicker={t("Vue d’ensemble", "Overview")}
          />
          <div className="dh-pair" data-split="wide">
            <Fig
              r={r}
              plate="B"
              rows={TESTS.index}
              title={t("Le classement complet", "The full ranking")}
            >
              <Rows
                fr={r.fr}
                label={t("Indice général par modèle", "General index by model")}
                views={[
                  ranking("index", t("Indice général", "General index"), TESTS.index),
                ]}
              />
            </Fig>
            <Fig
              r={r}
              plate="C"
              rows={["bench-01"]}
              title={t(
                <>
                  <N>{parts[1]}</N> évaluations, une seule note
                </>,
                <>
                  <N>{parts[1]}</N> evaluations, one grade
                </>,
              )}
              lede={t(
                "L’indice résume ces épreuves. Certaines ont leur propre classement plus bas.",
                "The index sums up these tests. Some have their own ranking further down.",
              )}
            >
              <ol className="dh-parts">
                {evaluations.map((name) => {
                  const to = {
                    "HLE-Diamond": "raisonnement-connaissances",
                    "Terminal-Bench 4.1": "code-agentique",
                    "FrontierCode-AA 2.0": "code-agentique",
                  }[name];
                  return (
                    <li key={name} data-on={to ? true : undefined}>
                      {to ? (
                        <a href={"#" + to}>
                          {name} <span aria-hidden>↓</span>
                        </a>
                      ) : (
                        name
                      )}
                    </li>
                  );
                })}
              </ol>
            </Fig>
          </div>
        </>
      ),
    },
    {
      id: "raisonnement-connaissances",
      nav: t("Savoir et raisonner", "Knowing and reasoning"),
      surface: "paper",
      body: (
        <>
          <ChapterHead
            r={r}
            id="raisonnement-connaissances"
            kicker="HLE-Diamond"
          />
          <Fig
            r={r}
            plate="D"
            rows={[...TESTS.hle, "bench-17", "bench-18"]}
            title={t(
              "Deux évaluateurs, deux scores",
              "Two evaluators, two scores",
            )}
            lede={t(
              "Scale Labs et Artificial Analysis n’ont pas le même protocole. Leurs scores ne se comparent pas : l’écart montre ce que change la façon de mesurer.",
              "Scale Labs and Artificial Analysis do not share a protocol. Their scores do not compare: the gap shows what the way of measuring changes.",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Scores à HLE-Diamond", "HLE-Diamond scores")}
              views={[
                {
                  key: "hle",
                  label: "HLE-Diamond",
                  axis: t("Score", "Score"),
                  mark: "dot",
                  rows: hleRows,
                  scales: [
                    around(
                      hleRows.flatMap((row) => [row.v, row.w ?? row.v]),
                      pct,
                    ),
                  ],
                  legend: [
                    { tone: "focus", label: "Artificial Analysis" },
                    { tone: "peer", label: "Scale Labs" },
                  ],
                },
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "code-agentique",
      nav: t("Coder en autonomie", "Coding alone"),
      surface: "paper",
      body: (
        <>
          <ChapterHead
            r={r}
            id="code-agentique"
            kicker={t("Code et terminal", "Code and terminal")}
          />
          <Fig
            r={r}
            plate="E"
            rows={[...TESTS.terminal, ...TESTS.frontier]}
            title={t(
              "Deux épreuves, deux difficultés",
              "Two tests, two levels of difficulty",
            )}
            lede={t(
              <>
                Le meilleur score atteint <N>{v("bench-19")}</N> sur
                Terminal-Bench 4.1, et <N>{v("bench-25")}</N> sur
                FrontierCode-AA 2.0.
              </>,
              <>
                The best score reaches <N>{v("bench-19")}</N> on Terminal-Bench
                4.1, and <N>{v("bench-25")}</N> on FrontierCode-AA 2.0.
              </>,
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Scores de code", "Coding scores")}
              tabs={t("Épreuve", "Test")}
              views={[
                ranking("terminal", "Terminal-Bench 4.1", TESTS.terminal, 100),
                ranking("frontier", "FrontierCode-AA 2.0", TESTS.frontier, 100),
              ].map((view) => ({
                ...view,
                note: r.row(view.rows[0].id).note,
              }))}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "raisonnement-abstrait",
      nav: t("Énigmes et jeux", "Puzzles and games"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="raisonnement-abstrait"
            kicker="ARC-AGI"
          />
          <Fig
            r={r}
            plate="F"
            rows={[...TESTS.arc2, ...TESTS.arc3]}
            title={t(
              "De l’énigme au jeu, le classement s’inverse",
              "From puzzle to game, the ranking flips",
            )}
            lede={t(
              "ARC-AGI-2 pose des énigmes. Dans ARC-AGI-3, le modèle joue et prend des notes entre les coups.",
              "ARC-AGI-2 sets puzzles. In ARC-AGI-3, the model plays and takes notes between moves.",
            )}
          >
            <Slopes
              fr={r.fr}
              label={t(
                "Scores à ARC-AGI-2 puis à ARC-AGI-3",
                "Scores on ARC-AGI-2 then on ARC-AGI-3",
              )}
              columns={["ARC-AGI-2", "ARC-AGI-3"]}
              scales={[
                {
                  domain: frame(
                    [...TESTS.arc2, ...TESTS.arc3].map((id) => r.value(id)),
                    false,
                    0.05,
                  ),
                },
              ]}
              lines={TESTS.arc2.map((id) => {
                const a = r.row(id);
                const b = TESTS.arc3.map(r.row).find((s) => s.model === a.model);
                return {
                  id,
                  name: a.model,
                  shape: r.shape(a.provider),
                  tone:
                    a.id === "bench-29"
                      ? ("focus" as const)
                      : a.id === "bench-28"
                        ? ("twin" as const)
                        : undefined,
                  cells: [a, b].map((s) =>
                    s ? { v: s.valueInput!, text: pct(s.valueInput!) } : null,
                  ),
                  tip: {
                    title: a.model,
                    group: a.provider,
                    rows: [
                      ["ARC-AGI-2", pct(a.valueInput!)],
                      ["ARC-AGI-3", b ? pct(b.valueInput!) : "-"],
                    ],
                  },
                };
              })}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "scores-laboratoires",
      nav: t("Ce que disent les labos", "What the labs say"),
      surface: "paper",
      body: (
        <>
          <ChapterHead
            r={r}
            id="scores-laboratoires"
            kicker={t("Scores déclarés", "Self-reported scores")}
          />
          <Fig
            r={r}
            plate="G"
            rows={["bench-19", "bench-14", ...pairs.map((row) => row.id)]}
            title={t(
              "Le score du labo, à côté de celui d’un tiers",
              "The lab’s score, next to a third party’s",
            )}
            lede={t(
              "Même modèle, même épreuve. Le score annoncé est tantôt au-dessus, tantôt en dessous.",
              "Same model, same test. The announced score is sometimes above, sometimes below.",
            )}
          >
            <Rows
              fr={r.fr}
              label={t(
                "Score mesuré par un tiers et score du laboratoire",
                "Third-party score and lab score",
              )}
              views={[
                {
                  key: "labs",
                  label: "Labs",
                  axis: t("Score", "Score"),
                  mark: "dot",
                  rows: pairs,
                  scales: [
                    around(
                      pairs.flatMap((row) => [row.v, row.w!]),
                      pct,
                    ),
                  ],
                  legend: [
                    { tone: "peer", label: "Artificial Analysis" },
                    { tone: "twin", label: t("Annoncé par le labo", "Announced by the lab") },
                  ],
                },
              ]}
            />
          </Fig>
          <Reads
            items={[
              [
                r.row("bench-37").model + ", " + "FrontierCode 2.0 Main",
                t(
                  <>
                    <N>{v("bench-37")}</N>, un score publié par Anthropic, sans
                    mesure tierce sur cette version du test.
                  </>,
                  <>
                    <N>{v("bench-37")}</N>, a score published by Anthropic, with
                    no third-party measure on this version of the test.
                  </>,
                ),
              ],
              [
                r.row("bench-39").model + ", " + "Vals Code Migration v1.1",
                t(
                  <>
                    <N>{v("bench-39")}</N> pour réécrire des programmes dans un
                    autre langage. OpenAI parle d’un nouveau record.
                  </>,
                  <>
                    <N>{v("bench-39")}</N> at rewriting programs in another
                    language. OpenAI calls it a new record.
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
