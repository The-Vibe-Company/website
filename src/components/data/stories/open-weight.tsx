import { axis, fromZero, logAndLinear } from "@/lib/data-axis";
import { currencyOf, type Scale } from "@/lib/data-format";
import { frame } from "@/lib/data-scale";
import type { Reader } from "@/lib/data-reader";
import { ChapterHead } from "../chapter";
import { inBillions, parameters, short } from "../figures";
import type { CloudPoint } from "../kit/Cloud";
import type { Gate } from "../kit/Gates";
import type { Row, RowsView } from "../kit/Rows";
import { Cloud, Gates, Rows, Sizes, Units } from "../live";
import { Big, Fig, Head, N, Reads, type Section } from "../parts";

export function openWeight(r: Reader): Section[] {
  const { t } = r;
  const billions = (v: number) => inBillions(r, v);
  const row = (id: string) => r.row(id);

  // Index, speed, cost of a task and size, for the seven models tested.
  const cost: Record<string, [string, string]> = {
    "ow-20": ["ow-01", "coût moyen par tâche : # $"],
    "ow-21": ["ow-05", "pour # $ par tâche"],
    "ow-22": ["ow-06", "Coût moyen de # $"],
    "ow-23": ["ow-04", "coût par tâche élevé de # $"],
    "ow-24": ["ow-09", "à # $ par tâche"],
    "ow-25": ["ow-03", "Coût moyen de # $ par tâche"],
    "ow-26": ["ow-10", "et # $ par tâche"],
  };
  // The cost of a task is written in a note, and so is its currency.
  const currency = currencyOf(...Object.keys(cost).map((id) => row(id).note));
  const spent = (v: number) => r.price(v, { currency }, 2, 3);
  const tested = Object.entries(cost).map(([id, [size, template]]) => {
    const s = row(id);
    return {
      id,
      name: short(s.model),
      provider: s.provider,
      shape: r.shape(s.provider),
      index: s.valueInput!,
      speed: s.valueOutput!,
      cost: r.read(id, "note", template)[0],
      size,
      total: r.value(size),
      note: s.note,
    };
  });
  type Tested = (typeof tested)[number];
  const speed = (v: number) => r.n(v) + " tok/s";
  const largest = Math.max(...tested.map((m) => m.total));
  const cloud = tested.map(
    (m): CloudPoint => ({
      id: m.id,
      name: m.name,
      group: m.provider,
      size: Math.max(13, Math.round(78 * Math.sqrt(m.total / largest))),
      tone: m.id === "ow-20" ? "focus" : m.id === "ow-24" ? "twin" : undefined,
      cells: [
        { value: m.index, text: r.n(m.index) },
        { value: m.speed, text: speed(m.speed) },
        { value: m.cost, text: spent(m.cost) },
        { value: m.total, text: billions(m.total) },
      ],
    }),
  );
  const POINTS = t("Indice AA", "AA index");
  const SPEED = t("Vitesse", "Speed");
  const COST = t("Coût par tâche", "Cost per task");
  const SIZE = t("Paramètres", "Parameters");

  const sizes = parameters(r);

  const [revenue] = r.read("ow-17", "label", "dépassant # milliard $ sur 12 mois");
  const [kimiUsers, kimiSales] = r.read("ow-18", "label", "au-delà de #M MAU ou #M $ mensuels");
  const [llamaUsers] = r.read("ow-19", "label", "au-delà de # millions d'utilisateurs");
  const sales = (id: string, v: number, scale: Scale) =>
    r.price(v, { currency: r.currency(id), scale }, 0);
  const gate = (id: string, text: string, extra: Partial<Gate> = {}): Gate => ({
    id,
    name: short(row(id).model),
    licence: row(id).figure.replace(/ \(.*\)$/, ""),
    shape: r.shape(row(id).provider),
    text,
    ...extra,
  });
  const mistral = row("ow-16");
  const [mistral5Models] = mistral.model.split(" / ");
  const [mistral5Licence] = mistral.figure.split(" / ");
  const none = t("Aucun seuil dans la licence", "No threshold in the license");
  const gates = [
    gate("ow-12", none, { name: row("ow-12").model }),
    gate("ow-13", none),
    gate("ow-14", none),
    gate("ow-15", none),
    gate(
      "ow-16",
      t(
        "Clause pour les offres MaaS et les très grandes entreprises",
        "Clause for MaaS offers and very large companies",
      ),
      {
        other: true,
        name: mistral5Models,
        licence: mistral5Licence.replace(/ \(.*\)$/, ""),
      },
    ),
    gate(
      "ow-17",
      t(
        `Revue de sécurité pour une activité MaaS au-delà de ${sales("ow-17", revenue, "B")} sur douze mois`,
        `Safety review for a MaaS business beyond ${sales("ow-17", revenue, "B")} over twelve months`,
      ),
      { other: true },
    ),
    gate(
      "ow-18",
      t(
        `Attribution visible, aussi exigée au-delà de ${sales("ow-18", kimiSales, "M")} par mois`,
        `Visible attribution, also required beyond ${sales("ow-18", kimiSales, "M")} a month`,
      ),
      { from: kimiUsers },
    ),
    gate("ow-19", t("Clause commerciale spécifique", "Specific commercial clause"), {
      from: llamaUsers,
      name: row("ow-19").model,
    }),
  ];

  const board = (
    key: "index" | "speed" | "cost",
    label: string,
    unit: string,
    text: (v: number) => string,
  ): RowsView => {
    const sorted = [...tested].sort((a, b) =>
      key === "cost" ? a[key] - b[key] : b[key] - a[key],
    );
    return {
      key,
      label,
      axis: unit,
      mark: "bar",
      scales: [fromZero(tested.map((m) => m[key]), text)],
      rows: sorted.map((m: Tested, i) => ({
        id: m.id,
        name: m.name,
        shape: m.shape,
        v: m[key],
        text: text(m[key]),
        tone: i ? "peer" : "focus",
        tip: {
          title: m.name,
          group: m.provider,
          rows: [
            [POINTS, r.n(m.index)],
            [SPEED, speed(m.speed)],
            [COST, spent(m.cost)],
          ],
          note: m.note,
        },
      })),
    };
  };

  // Input and output price, one line per rate actually published.
  const api = r.currency(...r.rows("couts-api-serverless"));
  const price = (v: number) => r.price(v, { currency: api }, 2, 3);
  const [offIn, offOut, peakIn, peakOut] = r.read(
    "ow-29",
    "figure",
    "# $ / # $ (creuses) et # $ / # $ (pleines)",
  );
  const [kimiIn, kimiOut, glmIn, glmOut] = r.read(
    "ow-31",
    "figure",
    "# $ / # $ (Kimi) et # $ / # $ (GLM)",
  );
  const rate = (
    id: string,
    name: string,
    input: number,
    output: number,
    sub: string,
    provider = row(id).provider,
  ): Row => ({
    id: name + sub,
    name,
    sub,
    shape: r.shape(provider),
    w: input,
    wText: price(input),
    v: output,
    text: price(output),
    tip: {
      title: name,
      group: sub,
      rows: [
        [t("Entrée", "Input"), price(input)],
        [t("Sortie", "Output"), price(output)],
      ],
      note: row(id).note,
    },
  });
  const plain = (id: string) =>
    rate(id, row(id).model, r.value(id), r.value(id, "valueOutput"), row(id).provider);
  const rates = [
    rate("ow-31", "Kimi K3.1 Pro", kimiIn, kimiOut, "Moonshot AI", "Moonshot AI"),
    rate("ow-31", "GLM-5.4", glmIn, glmOut, "Z.ai", "Z.ai"),
    rate("ow-29", row("ow-29").model, peakIn, peakOut, t("heures pleines", "peak hours")),
    rate("ow-29", row("ow-29").model, offIn, offOut, t("heures creuses", "off-peak hours")),
    plain("ow-30"),
    plain("ow-27"),
    plain("ow-28"),
  ];

  const nano = tested.find((m) => m.id === "ow-24")!;
  const kimi = tested.find((m) => m.id === "ow-20")!;
  const flash = tested.find((m) => m.id === "ow-21")!;
  const glm = tested.find((m) => m.id === "ow-23")!;
  const gb = t("Go", "GB");

  return [
    {
      id: "studio",
      nav: t("Intelligence et vitesse", "Intelligence and speed"),
      body: (
        <>
          <Head
            stage
            id="studio"
            kicker={t("Pièce maîtresse", "Centerpiece")}
            title={t("Le plus fort est aussi le plus lent", "The strongest is also the slowest")}
            lede={t(
              "Chaque bulle est un modèle que l’on peut télécharger. Sa surface suit son nombre de paramètres. Changez l’axe : le classement utile n’est plus le même.",
              "Each bubble is a model you can download. Its area follows its number of parameters. Change the axis: the ranking that matters is no longer the same.",
            )}
          />
          <Fig
            r={r}
            plate="A"
            rows={tested.flatMap((m) => [m.id, m.size])}
            title={t("Sept modèles, quatre mesures", "Seven models, four measures")}
            note={t(
              "Les graduations sont des valeurs réelles du jeu de données.",
              "Axis ticks are actual values from the dataset.",
            )}
          >
            <Cloud
              fr={r.fr}
              label={t(
                "Indice des modèles à poids ouverts selon la mesure choisie. Flèches pour parcourir, Entrée pour épingler.",
                "Index of the open-weight models against the chosen measure. Arrow keys to browse, Enter to pin.",
              )}
              points={cloud}
              measures={[
                {
                  key: "index",
                  label: POINTS,
                  axis: t("Indice Artificial Analysis, en points", "Artificial Analysis index, in points"),
                  scales: [
                    axis(
                      tested.map((m) => m.index),
                      (v) => r.n(v),
                      frame(tested.map((m) => m.index), false, 0.16),
                      9,
                    ),
                  ],
                },
                {
                  key: "speed",
                  label: SPEED,
                  axis: t("Tokens écrits par seconde", "Tokens written per second"),
                  scales: [
                    axis(
                      tested.map((m) => m.speed),
                      (v) => r.n(v),
                      frame(tested.map((m) => m.speed), false, 0.12),
                      9,
                    ),
                  ],
                },
                {
                  key: "cost",
                  label: COST,
                  axis: t("Coût moyen d’une tâche de l’indice", "Average cost of one index task"),
                  scales: [true, false].map((log) =>
                    axis(
                      tested.map((m) => m.cost),
                      spent,
                      frame(tested.map((m) => m.cost), log, 0.12),
                      9,
                    ),
                  ),
                },
                {
                  key: "size",
                  label: SIZE,
                  axis: t("Paramètres au total", "Total parameters"),
                  scales: [true, false].map((log) =>
                    axis(
                      tested.map((m) => m.total),
                      billions,
                      frame(tested.map((m) => m.total), log, 0.12),
                      9,
                    ),
                  ),
                },
              ]}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Le plus fort", "The strongest"),
                t(
                  <>
                    Kimi K3.1 Pro mène avec <N>{r.n(kimi.index)}</N> points. Il écrit à{" "}
                    <N>{speed(kimi.speed)}</N>, le débit le plus bas des sept.
                  </>,
                  <>
                    Kimi K3.1 Pro leads with <N>{r.n(kimi.index)}</N> points. It writes at{" "}
                    <N>{speed(kimi.speed)}</N>, the lowest rate of the seven.
                  </>,
                ),
              ],
              [
                t("Le plus rapide", "The fastest"),
                t(
                  <>
                    Mistral 5 Nano file à <N>{speed(nano.speed)}</N>, avec{" "}
                    <N>{r.n(nano.index)}</N> points et <N>{spent(nano.cost)}</N> par tâche.
                  </>,
                  <>
                    Mistral 5 Nano runs at <N>{speed(nano.speed)}</N>, with{" "}
                    <N>{r.n(nano.index)}</N> points and <N>{spent(nano.cost)}</N> per task.
                  </>,
                ),
              ],
              [
                t("L’entre-deux", "In between"),
                t(
                  <>
                    DeepSeek-V4.1-Flash tient les deux bouts : <N>{r.n(flash.index)}</N>{" "}
                    points à <N>{speed(flash.speed)}</N>.
                  </>,
                  <>
                    DeepSeek-V4.1-Flash holds both ends: <N>{r.n(flash.index)}</N> points
                    at <N>{speed(flash.speed)}</N>.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "parametres-architecture",
      nav: t("Total et actifs", "Total and active"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="parametres-architecture"
            kicker={t("Anatomie", "Anatomy")}
          />
          <Fig
            r={r}
            plate="B"
            rows={r.rows("parametres-architecture").map((s) => s.id)}
            title={t("Grands modèles, petits moteurs", "Big models, small engines")}
            lede={t(
              "Le grand carré compte tous les paramètres. Le carré orange, ceux qui travaillent à chaque token.",
              "The large square counts every parameter. The orange one, those at work on each token.",
            )}
            note={t(
              "B : milliards. T : milliers de milliards.",
              "B: billions. T: trillions.",
            )}
          >
            <Sizes
              fr={r.fr}
              label={t("Paramètres au total et actifs", "Total and active parameters")}
              items={sizes}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "licences-officielles",
      nav: t("Les licences", "Licenses"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="licences-officielles"
            kicker={t("Droit d’usage", "Right to use")}
          />
          <Fig
            r={r}
            plate="C"
            rows={r.rows("licences-officielles").map((s) => s.id)}
            title={t(
              "Libre, jusqu’à quelle audience ?",
              "Free, up to what audience?",
            )}
            lede={t(
              "Déplacez le curseur jusqu’à la taille de votre produit. La zone hachurée marque l’audience à partir de laquelle une clause s’applique.",
              "Move the cursor to the size of your product. The hatched zone marks the audience from which a clause applies.",
            )}
            note={t(
              "Audience simulée. Lisez la licence officielle avant de décider.",
              "Simulated audience. Read the official license before you decide.",
            )}
          >
            <Gates
              fr={r.fr}
              gates={gates}
              axis={{
                min: 1,
                max: 1000,
                label: t("Utilisateurs actifs par mois", "Monthly active users"),
              }}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "intelligence-benchmarks",
      nav: t("Le prix d’une tâche", "The price of a task"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="intelligence-benchmarks"
            kicker={t("Indice Artificial Analysis", "Artificial Analysis index")}
          />
          <Fig
            r={r}
            plate="D"
            rows={tested.map((m) => m.id)}
            title={t(
              "À score égal, la facture change",
              "Same score, different bill",
            )}
            lede={t(
              <>
                Mistral 5 Flash et GLM-5.4 ont tous deux <N>{r.n(glm.index)}</N> points.
                L’un coûte <N>{spent(tested.find((m) => m.id === "ow-22")!.cost)}</N> par
                tâche, l’autre <N>{spent(glm.cost)}</N>.
              </>,
              <>
                Mistral 5 Flash and GLM-5.4 both score <N>{r.n(glm.index)}</N> points.
                One costs <N>{spent(tested.find((m) => m.id === "ow-22")!.cost)}</N> per
                task, the other <N>{spent(glm.cost)}</N>.
              </>,
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Classement des modèles à poids ouverts", "Ranking of the open-weight models")}
              tabs={t("Mesure", "Measure")}
              views={[
                board("cost", COST, t("Coût moyen par tâche", "Average cost per task"), spent),
                board("index", POINTS, "Points", (v) => r.n(v)),
                board("speed", SPEED, t("Tokens par seconde", "Tokens per second"), (v) => r.n(v)),
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "couts-api-serverless",
      nav: t("Le tarif des API", "API rates"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="couts-api-serverless"
            kicker={t("Sans serveur à gérer", "No server to run")}
          />
          <Fig
            r={r}
            plate="E"
            rows={r.rows("couts-api-serverless").map((s) => s.id)}
            title={t("De l’entrée à la sortie", "From input to output")}
            lede={t(
              "Même en API, un modèle ouvert a deux prix : lire et écrire.",
              "Even through an API, an open model has two prices: reading and writing.",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Prix en entrée et en sortie", "Input and output price")}
              views={[
                {
                  key: "rates",
                  label: "API",
                  axis: t("Par million de tokens", "Per million tokens"),
                  mark: "dot",
                  rows: rates,
                  scales: logAndLinear(
                    rates.flatMap((x) => [x.v, x.w!]),
                    price,
                  ),
                  legend: [
                    { tone: "peer", label: t("Lire (entrée)", "Read (input)") },
                    { tone: "focus", label: t("Écrire (sortie)", "Write (output)") },
                  ],
                },
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "materiel-vram",
      nav: t("Le matériel", "Hardware"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="materiel-vram"
            kicker={t("Auto-hébergement", "Self-hosting")}
          />
          <div className="dh-pair" data-split="wide">
            <Fig
              r={r}
              plate="F"
              rows={["ow-33"]}
              title={t(
                "Un carré par gigaoctet de mémoire GPU",
                "One square per gigabyte of GPU memory",
              )}
            >
              <Units
                cols={16}
                sets={(["valueInput", "valueOutput"] as const).map((field, i) => {
                  const v = r.value("ow-33", field);
                  const name = ["gpt-oss-120b", "gpt-oss-20b"][i];
                  return {
                    id: name,
                    value: v,
                    total: v,
                    figure: <Big r={r} v={v} unit={gb} />,
                    label: name,
                    text: `${name}: ${v} ${gb}`,
                  };
                })}
              />
            </Fig>
            <Fig
              r={r}
              plate="G"
              rows={["ow-32", "ow-34"]}
              title={t("Un seul GPU, annonce le labo", "A single GPU, says the lab")}
            >
              <dl className="dh-bigs">
                {["ow-32", "ow-34"].map((id) => (
                  <div key={id}>
                    <dt>{row(id).model}</dt>
                    <dd>
                      <Big r={r} v={r.value(id)} unit="GPU" />
                    </dd>
                    <dd className="dh-bigs-note">
                      {row(id).figure.replace(/^\d+ GPU /, "")}
                    </dd>
                  </div>
                ))}
              </dl>
            </Fig>
          </div>
        </>
      ),
    },
  ];
}
