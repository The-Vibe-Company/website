import { logAndLinear } from "@/lib/data-axis";
import type { ParetoStat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { ChapterHead } from "../chapter";
import { compared } from "../figures";
import type { Row } from "../kit/Rows";
import { Stairs } from "../kit/Stairs";
import { Blend, Frontier, Matrix, Rows } from "../live";
import { Fig, Head, N, Reads, type Section } from "../parts";

export function priceIntelligence(r: Reader): Section[] {
  const { t } = r;
  const { models, frontier } = compared(r);
  const model = (name: string) => models.find((m) => m.model === name)!;
  const currency = r.currency();
  const cost = (v: number) => r.price(v, { currency }, 2, 4);
  const top = frontier[frontier.length - 1];
  const floor = frontier[0];
  const metrics = [
    { key: "index", label: t("Indice général", "General index"), points: true },
    { key: "hle", label: "HLE-Diamond" },
    { key: "terminal", label: "Terminal-Bench 4.1" },
    { key: "arc", label: "ARC-AGI-2" },
  ];
  const scores = (m: ParetoStat) => [
    m.intelligenceIndex,
    m.hleDiamond,
    m.terminalBench41,
    m.arcAgi2,
  ];
  const leader = (i: number) =>
    models.reduce((best, m) =>
      (scores(m)[i] ?? 0) > (scores(best)[i] ?? 0) ? m : best,
    );

  /** Each model of a chapter, and the cheapest that scores at least as well. */
  const duels = (chapter: string) =>
    (r.rows(chapter) as ParetoStat[]).map((m) => ({
      m,
      rival: m.weaklyDominatedBy
        .map(model)
        .sort((a, b) => a.blendedPrice - b.blendedPrice)[0],
    }));
  const duelists = (chapter: string) =>
    duels(chapter).flatMap(({ m, rival }) => [m.id, rival.id]);
  const rivals = (chapter: string) => {
    const rows = duels(chapter)
      .sort((a, b) => b.m.blendedPrice - a.m.blendedPrice)
      .map(
        ({ m, rival }): Row => ({
          id: m.id,
          name: m.model,
          sub: `${t("contre", "against")} ${rival.model}`,
          w: m.blendedPrice,
          wText: cost(m.blendedPrice),
          v: rival.blendedPrice,
          text: cost(rival.blendedPrice),
          tip: {
            title: m.model,
            group: t(
              `${m.intelligenceIndex} points pour ${cost(m.blendedPrice)}`,
              `${m.intelligenceIndex} points for ${cost(m.blendedPrice)}`,
            ),
            rows: [
              [rival.model, cost(rival.blendedPrice)],
              [t("Son score", "Its score"), `${rival.intelligenceIndex} points`],
            ],
          },
        }),
      );
    return (
      <Rows
        fr={r.fr}
        label={t("Prix blendés comparés", "Blended prices compared")}
        views={[
          {
            key: "price",
            label: t("Prix blendé", "Blended price"),
            axis: t("Prix blendé", "Blended price"),
            mark: "dot",
            rows,
            scales: logAndLinear(rows.flatMap((row) => [row.v, row.w!]), cost),
            legend: [
              { tone: "peer", label: t("Le modèle", "The model") },
              {
                tone: "focus",
                label: t("Son rival le moins cher", "Its cheapest rival"),
              },
            ],
          },
        ]}
      />
    );
  };
  const all = models.map((m) => m.id);
  const [weight] = r.read("pareto-01", "note", "ratio #:1");

  return [
    {
      id: "studio",
      nav: t("La frontière", "The frontier"),
      body: (
        <>
          <Head
            stage
            id="studio"
            kicker={t("Pièce maîtresse", "Centerpiece")}
            title={t("Payer plus, gagner quoi ?", "Pay more, gain what?")}
            lede={t(
              "Chaque marque est un modèle : son prix à l’horizontale, son score à la verticale. La ligne orange relie ceux que nul autre ne bat sur les deux. Tirez la poignée pour fixer votre budget.",
              "Each mark is a model: its price across, its score up. The orange line joins those no other model beats on both. Drag the handle to set your budget.",
            )}
          />
          <Fig
            r={r}
            plate="A"
            rows={all}
            title={t(
              "Dix-neuf modèles, une seule ligne de crête",
              "Nineteen models, a single ridge line",
            )}
            note={t(
              "Les graduations sont des valeurs réelles du jeu de données.",
              "Axis ticks are actual values from the dataset.",
            )}
          >
            <Frontier
              fr={r.fr}
              currency={currency}
              metrics={metrics}
              providers={[...new Set(models.map((m) => m.provider))].map(
                (name) => ({
                  key: name,
                  label: name,
                  shape: r.shape(name),
                  count: models.filter((m) => m.provider === name).length,
                }),
              )}
              models={models.map((m) => ({
                id: m.id,
                name: m.model,
                provider: m.provider,
                shape: r.shape(m.provider),
                price: m.blendedPrice,
                input: m.valueInput!,
                output: m.valueOutput!,
                scores: scores(m),
                frontier: m.paretoFrontierWeak,
                beatenBy: m.weaklyDominatedBy.map((name) => model(name).id),
              }))}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Au sommet", "At the top"),
                t(
                  <>
                    {top.model} obtient <N>{top.intelligenceIndex}</N> points
                    pour <N>{cost(top.blendedPrice)}</N>. Claude Fable 5.2 et
                    GPT-6.3 Astra coûtent{" "}
                    <N>{cost(model("Claude Fable 5.2").blendedPrice)}</N> et
                    s’arrêtent à{" "}
                    <N>{model("Claude Fable 5.2").intelligenceIndex}</N> et{" "}
                    <N>{model("GPT-6.3 Astra").intelligenceIndex}</N>.
                  </>,
                  <>
                    {top.model} scores <N>{top.intelligenceIndex}</N> points
                    for <N>{cost(top.blendedPrice)}</N>. Claude Fable 5.2 and
                    GPT-6.3 Astra cost{" "}
                    <N>{cost(model("Claude Fable 5.2").blendedPrice)}</N> and
                    stop at{" "}
                    <N>{model("Claude Fable 5.2").intelligenceIndex}</N> and{" "}
                    <N>{model("GPT-6.3 Astra").intelligenceIndex}</N>.
                  </>,
                ),
              ],
              [
                t("À prix égal", "At the same price"),
                t(
                  <>
                    À <N>{cost(model("Claude Sonnet 5.6").blendedPrice)}</N>,
                    Claude Sonnet 5.6 atteint{" "}
                    <N>{model("Claude Sonnet 5.6").intelligenceIndex}</N>{" "}
                    points, GPT-6.2 Sol{" "}
                    <N>{model("GPT-6.2 Sol").intelligenceIndex}</N> et Kimi
                    K3.1 Pro <N>{model("Kimi K3.1 Pro").intelligenceIndex}</N>
                    .
                  </>,
                  <>
                    At <N>{cost(model("Claude Sonnet 5.6").blendedPrice)}</N>,
                    Claude Sonnet 5.6 reaches{" "}
                    <N>{model("Claude Sonnet 5.6").intelligenceIndex}</N>{" "}
                    points, GPT-6.2 Sol{" "}
                    <N>{model("GPT-6.2 Sol").intelligenceIndex}</N> and Kimi
                    K3.1 Pro <N>{model("Kimi K3.1 Pro").intelligenceIndex}</N>
                    .
                  </>,
                ),
              ],
              [
                t("Au plancher", "At the floor"),
                t(
                  <>
                    Claude Haiku 5.5 et GPT-6 Luna partagent le prix le plus
                    bas, <N>{cost(floor.blendedPrice)}</N>. Le premier obtient{" "}
                    <N>{floor.intelligenceIndex}</N> points, le second{" "}
                    <N>{model("GPT-6 Luna").intelligenceIndex}</N>.
                  </>,
                  <>
                    Claude Haiku 5.5 and GPT-6 Luna share the lowest price,{" "}
                    <N>{cost(floor.blendedPrice)}</N>. The first scores{" "}
                    <N>{floor.intelligenceIndex}</N> points, the second{" "}
                    <N>{model("GPT-6 Luna").intelligenceIndex}</N>.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "frontiere-pareto",
      nav: t("Les marches", "The steps"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="frontiere-pareto"
            kicker={t("Sur la frontière", "On the frontier")}
          />
          <Fig
            r={r}
            plate="B"
            rows={frontier.map((m) => m.id)}
            title={t(
              "Ce qu’achète chaque palier de budget",
              "What each budget step buys",
            )}
            lede={t(
              "Du moins cher au plus intelligent : la hauteur est le score, le prix blendé est au pied de la marche.",
              "From the cheapest to the most intelligent: height is the score, the blended price sits at the foot of each step.",
            )}
          >
            <Stairs
              max={top.intelligenceIndex}
              steps={frontier.map((m) => ({
                id: m.id,
                name: m.model,
                group: m.provider,
                value: m.intelligenceIndex,
                text: String(m.intelligenceIndex),
                cost: cost(m.blendedPrice),
              }))}
            />
          </Fig>
          <Fig
            r={r}
            plate="C"
            rows={all}
            title={t(
              "Un prix unique pour deux tarifs",
              "One price out of two rates",
            )}
            lede={t(
              "Les modèles facturent moins cher ce qu’ils lisent que ce qu’ils écrivent. Le prix blendé mélange les deux, au ratio d’Artificial Analysis.",
              "Models charge less for what they read than for what they write. The blended price mixes the two, at the Artificial Analysis ratio.",
            )}
          >
            <Blend
              fr={r.fr}
              currency={currency}
              weight={weight}
              models={[...models]
                .sort((a, b) => b.blendedPrice - a.blendedPrice)
                .map((m) => ({
                  id: m.id,
                  name: m.model,
                  input: m.valueInput!,
                  output: m.valueOutput!,
                  blend: m.blendedPrice,
                }))}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "hors-frontiere-haut-indice",
      nav: t("Bien notés, trop chers", "High scores, high prices"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="hors-frontiere-haut-indice"
            kicker={t("Hors de la frontière", "Off the frontier")}
          />
          <Fig
            r={r}
            plate="D"
            rows={duelists("hors-frontiere-haut-indice")}
            title={t(
              "Le même score, ou mieux, sans payer plus cher",
              "The same score, or better, without paying more",
            )}
            lede={t(
              "Pour chaque modèle, le moins cher de ceux qui font au moins aussi bien.",
              "For each model, the cheapest of those that do at least as well.",
            )}
          >
            {rivals("hors-frontiere-haut-indice")}
          </Fig>
        </>
      ),
    },
    {
      id: "epreuves",
      nav: t("Quatre épreuves", "Four tests"),
      body: (
        <>
          <Head
            id="epreuves"
            kicker={t("Contrepoint", "Counterpoint")}
            title={t(
              "Changez d’épreuve, le premier change",
              "Change the test, the leader changes",
            )}
            lede={t(
              <>
                {leader(1).model} mène HLE-Diamond avec{" "}
                <N>{r.pct(scores(leader(1))[1]!, 1)}</N>, {leader(2).model}{" "}
                Terminal-Bench 4.1 avec{" "}
                <N>{r.pct(scores(leader(2))[2]!, 1)}</N>, {leader(3).model}{" "}
                ARC-AGI-2 avec <N>{r.pct(scores(leader(3))[3]!, 1)}</N>.
              </>,
              <>
                {leader(1).model} leads HLE-Diamond with{" "}
                <N>{r.pct(scores(leader(1))[1]!, 1)}</N>, {leader(2).model}{" "}
                Terminal-Bench 4.1 with{" "}
                <N>{r.pct(scores(leader(2))[2]!, 1)}</N>, {leader(3).model}{" "}
                ARC-AGI-2 with <N>{r.pct(scores(leader(3))[3]!, 1)}</N>.
              </>,
            )}
          />
          <Fig
            r={r}
            plate="E"
            rows={all}
            title={t(
              "Triez une colonne, regardez les autres se défaire",
              "Sort one column, watch the others fall apart",
            )}
            note={t(
              "Un point : le modèle ne figure pas sur ce classement.",
              "A dot: the model is not on that leaderboard.",
            )}
          >
            <Matrix
              fr={r.fr}
              caption={t("Scores par épreuve", "Scores by test")}
              name={t("Modèle", "Model")}
              columns={metrics.map((m) => m.label)}
              rows={models.map((m) => ({
                id: m.id,
                name: m.model,
                group: m.provider,
                shape: r.shape(m.provider),
                cells: scores(m).map((v, i) => ({
                  value: v,
                  text:
                    v === null ? "" : i ? r.pct(v, 1) : String(v),
                })),
              }))}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "hors-frontiere-economiques",
      nav: t("Les petits prix", "Small prices"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="hors-frontiere-economiques"
            kicker={t("Hors de la frontière", "Off the frontier")}
          />
          <Fig
            r={r}
            plate="F"
            rows={duelists("hors-frontiere-economiques")}
            title={t(
              "Bon marché ne veut pas dire bien placé",
              "Cheap does not mean well placed",
            )}
            lede={t(
              <>
                Kimi K3.1 Pro coûte{" "}
                <N>{cost(model("Kimi K3.1 Pro").blendedPrice)}</N> pour{" "}
                <N>{model("Kimi K3.1 Pro").intelligenceIndex}</N> points.
                Kimi K3.2 Flash, du même laboratoire, en obtient{" "}
                <N>{model("Kimi K3.2 Flash").intelligenceIndex}</N> pour{" "}
                <N>{cost(model("Kimi K3.2 Flash").blendedPrice)}</N>.
              </>,
              <>
                Kimi K3.1 Pro costs{" "}
                <N>{cost(model("Kimi K3.1 Pro").blendedPrice)}</N> for{" "}
                <N>{model("Kimi K3.1 Pro").intelligenceIndex}</N> points.
                Kimi K3.2 Flash, from the same lab, gets{" "}
                <N>{model("Kimi K3.2 Flash").intelligenceIndex}</N> for{" "}
                <N>{cost(model("Kimi K3.2 Flash").blendedPrice)}</N>.
              </>,
            )}
          >
            {rivals("hors-frontiere-economiques")}
          </Fig>
        </>
      ),
    },
  ];
}
