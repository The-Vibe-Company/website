import { fromZero, logAndLinear } from "@/lib/data-axis";
import { apiPrice, presets, type ApiPrice } from "@/lib/data-viz";
import type { Reader } from "@/lib/data-reader";
import { DATASETS, type Stat } from "@/lib/data-hub";
import { ChapterHead } from "../chapter";
import type { TipData } from "../kit/core";
import type { Lane } from "../kit/Lanes";
import type { Row, RowsView } from "../kit/Rows";
import { Bill, Rows } from "../live";
import { Big, Fig, Head, N, Reads, type Section } from "../parts";
import { planCharts, planTip } from "./plans";
import { betaPrice, priceHistory } from "./price-history";

export function pricing(r: Reader): Section[] {
  const { t } = r;
  const all = r.data.chapters.flatMap((c) => c.stats as Stat[]);
  const api = all.filter(apiPrice);
  // The rates share their charts, hence their currency. A plan has its own.
  const currency = r.currency(...api, "prix-18");
  const rate = (v: number) => r.price(v, { currency });
  const cents = (v: number) => r.price(v, { currency }, 2, 3);
  const [IN, OUT] = [t("Entrée", "Input"), t("Sortie", "Output")];
  const byOutput = [...api].sort(
    (a, b) => b.valueOutput - a.valueOutput || b.valueInput - a.valueInput,
  );
  const tip = (m: ApiPrice): TipData => ({
    row: r.sent.get(m.id)!,
    says: "note",
    rows: [
      [IN, rate(m.valueInput)],
      [OUT, rate(m.valueOutput)],
    ],
  });
  const providers = [...new Set(api.map((m) => m.provider))].map((name) => ({
    key: name,
    label: name,
    shape: r.shape(name),
    count: api.filter((m) => m.provider === name).length,
  }));
  const maxOf = (key: "valueInput" | "valueOutput") =>
    Math.max(...api.map((m) => m[key]));

  /** Published rates that rise with the context or the time of day. */
  const surcharge: [id: string, why: string, input: number, output: number][] = [
    [
      "prix-01",
      t(
        `au-delà de ${r.n(r.read("prix-01", "note", "Au-delà de # tokens")[0])} tokens lus`,
        `beyond ${r.n(r.read("prix-01", "note", "Au-delà de # tokens")[0])} tokens read`,
      ),
      ...pair("prix-01", "# $ en entrée et # $ en sortie"),
    ],
    [
      "prix-02",
      t("au tarif Long", "at the Long rate"),
      ...pair("prix-02", "# $ en entrée et # $ en sortie"),
    ],
    [
      "prix-12",
      t(
        `au-delà de ${r.n(r.read("prix-12", "note", "Au-delà de # tokens")[0])} tokens lus`,
        `beyond ${r.n(r.read("prix-12", "note", "Au-delà de # tokens")[0])} tokens read`,
      ),
      ...pair("prix-12", "# $ en entrée et # $ en sortie"),
    ],
    [
      "prix-15",
      t("aux heures pleines", "at peak hours"),
      ...pair("prix-15", "# $ en entrée (cache miss) et # $ en sortie"),
    ],
    [
      "prix-16",
      t("aux heures pleines", "at peak hours"),
      ...pair("prix-16", "# $ en entrée (cache miss) et # $ en sortie"),
    ],
  ];
  function pair(id: string, template: string): [number, number] {
    const [input, output] = r.read(id, "note", template);
    return [input, output];
  }
  const surchargeView = (key: "valueInput" | "valueOutput"): RowsView => {
    const rows = surcharge.map(([id, why, input, output]): Row => {
      const base = r.value(id, key);
      const top = key === "valueInput" ? input : output;
      return {
        id,
        name: r.row(id).model,
        sub: why,
        w: base,
        wText: rate(base),
        v: top,
        text: rate(top),
        tip: {
          title: r.row(id).model,
          group: why,
          rows: [
            [t("Tarif de base", "Base rate"), rate(base)],
            [t("Tarif majoré", "Raised rate"), rate(top)],
          ],
        },
      };
    });
    return {
      key,
      label: key === "valueInput" ? IN : OUT,
      axis: t("Par million de tokens", "Per million tokens"),
      mark: "dot",
      rows,
      scales: logAndLinear(rows.flatMap((row) => [row.v, row.w!]), rate),
      legend: [
        { tone: "peer", label: t("Tarif de base", "Base rate") },
        { tone: "focus", label: t("Tarif majoré", "Raised rate") },
      ],
    };
  };

  const cached: [string, number][] = [
    ["prix-03", r.read("prix-03", "note", "lecture du cache : # $")[0]],
    ["prix-08", r.read("prix-08", "note", "Entrée en cache : # $")[0]],
    ["prix-17", r.read("prix-17", "note", "Entrée en cache : # $")[0]],
  ];
  const cacheRows = cached.map(
    ([id, v]): Row => ({
      id,
      name: r.row(id).model,
      sub: r.row(id).provider,
      w: r.value(id),
      wText: rate(r.value(id)),
      v,
      text: cents(v),
      tip: {
        title: r.row(id).model,
        group: r.row(id).provider,
        rows: [
          [t("Entrée", "Input"), rate(r.value(id))],
          [t("Lecture du cache", "Cache read"), cents(v)],
        ],
      },
    }),
  );

  const cheap = r.rows("api-economiques").filter(apiPrice);
  const cheapView = (key: "valueInput" | "valueOutput"): RowsView => ({
    key,
    label: key === "valueInput" ? IN : OUT,
    axis: t("Par million de tokens", "Per million tokens"),
    mark: "bar",
    rows: [...cheap]
      .sort((a, b) => a[key] - b[key])
      .map((m) => ({
        id: m.id,
        name: m.model,
        shape: r.shape(m.provider),
        v: m[key],
        text: rate(m[key]),
        tone: m[key] === Math.min(...cheap.map((c) => c[key])) ? "focus" : "peer",
        tip: tip(m),
      })),
    scales: [fromZero(cheap.map((m) => m[key]), rate)],
  });

  const batch = r.row("prix-18");
  const [standardIn, standardOut] = r.read("prix-18", "note", "(# $ / # $)");
  const batchRows: Row[] = (
    [
      [IN, standardIn, batch.valueInput!],
      [OUT, standardOut, batch.valueOutput!],
    ] as const
  ).map(([name, from, to]) => ({
    id: name,
    name,
    w: from,
    wText: rate(from),
    v: to,
    text: rate(to),
    tip: {
      title: `GPT-6.3 Astra, ${name.toLowerCase()}`,
      rows: [
        ["Standard", rate(from)],
        ["Batch", rate(to)],
      ],
    },
  }));
  const [claudeOff] = r.read("prix-19", "figure", "# % de remise");
  const [geminiOff] = r.read("prix-20", "figure", "# % de réduction");

  // Plans, one lane per publisher, each price in the currency of its row.
  const plans = r.rows("abonnements");
  const short = (name: string) =>
    name.replace(/^(ChatGPT|Claude|Google AI|Mistral) /, "");
  /** Rows that publish several prices, and the plan behind each when it has a name. */
  const several: Record<string, [prices: number[], names?: string[]]> = {
    "prix-23": [
      r.read("prix-23", "figure", "# €, # € ou # € TTC par mois", "$#, $#, or $# per month"),
    ],
    "prix-24": [r.read("prix-24", "figure", "# $ par mois en annuel, # $ en mensuel")],
    "prix-29": [
      r.read(
        "prix-29",
        "figure",
        "# € (5x) ou # € (20x) TTC par mois",
        "$# per month (5x) or $# per month (20x)",
      ),
    ],
    "prix-39": [
      r.read("prix-39", "figure", "# $ ou # $ par mois (facturé annuellement)"),
      ["Pro", "Max"],
    ],
    "prix-40": [
      r.read("prix-40", "figure", "# $, # $, # $ ou # $ HT par mois"),
      ["Plus", "Premium", "Super", "Ultra"],
    ],
  };
  /** Published by the month, but only sold by the year. */
  const yearly = (s: Stat) =>
    s.id === "prix-39" ? t(", facturation annuelle", ", billed annually") : "";
  const planMarks = (s: Stat) => {
    const [prices, names] = several[s.id] ?? [[s.valueInput!]];
    return prices.map((v, i) => ({
      id: s.id + (i ? "-" + i : ""),
      x: v,
      text: `${names?.[i] ?? short(s.model)} ${r.paid(s.id, v)}${yearly(s)}`,
      shape: r.shape(s.provider),
      tip: {
        title: s.model,
        group: s.provider,
        rows: planTip(r, r.paid(s.id, v), names?.[i]),
        note: s.figure,
      },
    }));
  };
  const planLanes: Lane[] = [...new Set(plans.map((s) => s.provider))].map(
    (provider) => ({
      key: provider,
      name: provider,
      marks: plans.filter((s) => s.provider === provider).flatMap(planMarks),
    }),
  );

  // Seats: yearly commitment against month to month.
  const seat = (
    id: string,
    sub: string,
    year: number,
    month?: number,
    { note = r.row(id).figure, tone }: { note?: string; tone?: Row["tone"] } = {},
  ): Row => ({
    id: `${id}-${sub}`,
    name: r.row(id).model.replace(/ \(.*\)$/, ""),
    sub,
    v: year,
    text: r.paid(id, year),
    tone,
    ...(month !== undefined && { w: month, wText: r.paid(id, month) }),
    tip: {
      // Two seats of one plan share its name.
      title: `${r.row(id).model.replace(/ \(.*\)$/, "")}, ${sub}`,
      group: r.row(id).provider,
      rows: [
        [t("Par siège et par mois", "Per seat, per month"), r.paid(id, year)],
        ...(month !== undefined
          ? ([[t("Sans engagement annuel", "Without a yearly term"), r.paid(id, month)]] as [
              string,
              string,
            ][])
          : []),
      ],
      note,
    },
  });
  const seats = ["prix-31", "prix-32"].map((id) => {
    // The French sentence is read in its own currency; each page supplies its English one.
    const french = DATASETS[r.key].fr.chapters
      .flatMap((c) => c.stats as Stat[])
      .find((s) => s.id === id)!;
    const currency = french.unit.startsWith("EUR") ? "€" : "$";
    return {
      id,
      standard: r.read(
        id,
        "figure",
        "# " + currency + " par siège et par mois en annuel, # " + currency + " en mensuel",
        "$" + "# per seat per month billed annually, $" + "# billed monthly",
      ),
      premium: r.read(
        id,
        "note",
        "Siège Premium : # " + currency + " en annuel, # " + currency + " en mensuel",
        "Premium seat: $" + "# annually, $" + "# monthly",
      ),
    };
  });
  const standard = t("siège Standard", "Standard seat");
  const premium = t("siège Premium", "Premium seat");
  const seatRows = [
    ...seats.map((s) =>
      seat(s.id, premium, s.premium[0], s.premium[1], { note: r.row(s.id).note }),
    ),
    // Published by the month, with no word of a yearly term.
    seat("prix-34", t("hors taxes", "before tax"), r.value("prix-34"), undefined, {
      tone: "peer",
    }),
    ...seats.map((s) => seat(s.id, standard, s.standard[0], s.standard[1])),
    seat(
      "prix-33",
      t("annuel, hors usage", "yearly, usage not included"),
      r.value("prix-33"),
    ),
  ];

  const copilot = ["prix-35", "prix-36", "prix-37"].map((id): Row => {
    const [credits] = r.read(id, "note", "Inclut # $ de crédits");
    const paid = r.value(id);
    return {
      id,
      name: r.row(id).model.replace("GitHub ", ""),
      w: paid,
      wText: r.paid(id, paid),
      v: credits,
      text: r.paid(id, credits),
      tip: {
        title: r.row(id).model,
        group: r.row(id).provider,
        rows: [
          [t("Prix par mois", "Price per month"), r.paid(id, paid)],
          [t("Crédits IA inclus", "AI credits included"), r.paid(id, credits)],
        ],
      },
    };
  });
  const luna = r.row("prix-10");
  const grok = r.row("prix-07");

  return [
    {
      id: "studio",
      nav: t("L’échelle des prix", "The price ladder"),
      body: (
        <>
          <Head
            stage
            id="studio"
            kicker={t("Pièce maîtresse", "Centerpiece")}
            title={t("Lire coûte moins qu’écrire", "Reading costs less than writing")}
            lede={t(
              "Un modèle a deux tarifs : l’un pour les tokens qu’il lit, l’autre pour ceux qu’il écrit. Chaque segment va du premier au second. Plus il est court, plus les deux sont proches.",
              "A model has two rates: one for the tokens it reads, one for those it writes. Each segment runs from the first to the second. The shorter it is, the closer they are.",
            )}
          />
          <Fig
            r={r}
            plate="A"
            rows={api.map((m) => m.id)}
            title={t(
              "Vingt modèles sur la même échelle",
              "Twenty models on the same ladder",
            )}
            note={`${t(
              "Tarifs Standard par million de tokens. Les graduations sont des prix réels du jeu de données.",
              "Standard rates per million tokens. Axis ticks are actual prices from the dataset.",
            )} ${betaPrice(r)}`}
          >
            <Rows
              fr={r.fr}
              label={t(
                "Prix en entrée et en sortie par modèle",
                "Input and output price per model",
              )}
              filters={providers}
              sorts={[
                { key: "v", label: t("Par sortie", "By output") },
                { key: "w", label: t("Par entrée", "By input") },
                { key: "name", label: t("Par nom", "By name") },
              ]}
              compare={{
                labels: [IN, OUT],
                maxima: [maxOf("valueInput"), maxOf("valueOutput")],
              }}
              views={[
                {
                  key: "api",
                  label: "API",
                  axis: t("Par million de tokens", "Per million tokens"),
                  mark: "dot",
                  legend: [
                    { tone: "peer", label: t("Lire (entrée)", "Read (input)") },
                    { tone: "focus", label: t("Écrire (sortie)", "Write (output)") },
                  ],
                  scales: logAndLinear(
                    api.flatMap((m) => [m.valueInput, m.valueOutput]),
                    rate,
                  ),
                  rows: byOutput.map((m) => ({
                    id: m.id,
                    name: m.model,
                    group: m.provider,
                    shape: r.shape(m.provider),
                    w: m.valueInput,
                    wText: rate(m.valueInput),
                    v: m.valueOutput,
                    text: rate(m.valueOutput),
                    tip: tip(m),
                    compare: [
                      { value: m.valueInput, text: rate(m.valueInput) },
                      { value: m.valueOutput, text: rate(m.valueOutput) },
                    ],
                  })),
                },
              ]}
            />
          </Fig>
          <Reads
            items={[
              [
                t("Le haut de l’échelle", "Top of the ladder"),
                t(
                  <>
                    GPT-6.3 Astra et Claude Fable 5.2 affichent le même tarif :{" "}
                    <N>{rate(r.value("prix-04"))}</N> en entrée,{" "}
                    <N>{rate(r.value("prix-04", "valueOutput"))}</N> en sortie.
                  </>,
                  <>
                    GPT-6.3 Astra and Claude Fable 5.2 share the same rate:{" "}
                    <N>{rate(r.value("prix-04"))}</N> in,{" "}
                    <N>{rate(r.value("prix-04", "valueOutput"))}</N> out.
                  </>,
                ),
              ],
              [
                t("Le bas de l’échelle", "Bottom of the ladder"),
                t(
                  <>
                    GPT-6 Luna et Claude Haiku 5.5 descendent à{" "}
                    <N>{rate(luna.valueInput!)}</N> en entrée et{" "}
                    <N>{rate(luna.valueOutput!)}</N> en sortie.
                  </>,
                  <>
                    GPT-6 Luna and Claude Haiku 5.5 go down to{" "}
                    <N>{rate(luna.valueInput!)}</N> in and{" "}
                    <N>{rate(luna.valueOutput!)}</N> out.
                  </>,
                ),
              ],
              [
                t("À entrée égale", "At equal input"),
                t(
                  <>
                    Grok 4.7 lit au même prix que Claude Sonnet 5.6,{" "}
                    <N>{rate(grok.valueInput!)}</N>. Il écrit pour{" "}
                    <N>{rate(grok.valueOutput!)}</N>, contre{" "}
                    <N>{rate(r.value("prix-11", "valueOutput"))}</N>.
                  </>,
                  <>
                    Grok 4.7 reads at the same price as Claude Sonnet 5.6,{" "}
                    <N>{rate(grok.valueInput!)}</N>. It writes for{" "}
                    <N>{rate(grok.valueOutput!)}</N>, against{" "}
                    <N>{rate(r.value("prix-11", "valueOutput"))}</N>.
                  </>,
                ),
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "api-frontieres",
      nav: t("Tarifs qui montent", "Rates that rise"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="api-frontieres"
            kicker={t("API, haut de gamme", "API, high end")}
          />
          <Fig
            r={r}
            plate="B"
            rows={surcharge.map(([id]) => id)}
            title={t(
              "Le même modèle, à deux tarifs",
              "The same model, at two rates",
            )}
            lede={t(
              "Un contexte trop long ou une heure de pointe, et le prix change.",
              "A context that runs long, or a peak hour, and the price changes.",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Tarif de base et tarif majoré", "Base and raised rate")}
              tabs={t("Sens", "Direction")}
              views={[surchargeView("valueOutput"), surchargeView("valueInput")]}
            />
          </Fig>
          <Fig
            r={r}
            plate="C"
            rows={cached.map(([id]) => id)}
            title={t(
              "Relire ne coûte presque rien",
              "Reading again costs next to nothing",
            )}
            lede={t(
              "Quand le modèle a déjà ces tokens en cache, l’entrée est facturée à un autre prix.",
              "When the model already holds the tokens in cache, input is billed at another price.",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Entrée et lecture du cache", "Input and cache read")}
              views={[
                {
                  key: "cache",
                  label: "Cache",
                  axis: t("Par million de tokens", "Per million tokens"),
                  mark: "dot",
                  rows: cacheRows,
                  scales: logAndLinear(
                    cacheRows.flatMap((row) => [row.v, row.w!]),
                    cents,
                  ),
                  legend: [
                    { tone: "peer", label: t("Entrée", "Input") },
                    {
                      tone: "focus",
                      label: t("Lecture du cache", "Cache read"),
                    },
                  ],
                },
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "api-economiques",
      nav: t("Les moins chers", "The cheapest"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="api-economiques"
            kicker={t("API, petits prix", "API, small prices")}
          />
          <Fig
            r={r}
            plate="D"
            rows={cheap.map((m) => m.id)}
            title={t("Du moins cher au plus cher", "From cheapest to dearest")}
          >
            <Rows
              fr={r.fr}
              label={t("Modèles économiques", "Budget models")}
              tabs={t("Sens", "Direction")}
              views={[cheapView("valueOutput"), cheapView("valueInput")]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "facture",
      nav: t("Votre facture", "Your bill"),
      body: (
        <>
          <Head
            id="facture"
            kicker={t("Simulation", "Simulation")}
            title={t("Et sur votre facture ?", "And on your bill?")}
            lede={t(
              "Réglez ce que vos modèles lisent et écrivent en un mois. Les barres se reclassent, et la ligne orange suit le modèle que vous choisissez.",
              "Set what your models read and write in a month. The bars re-rank, and the orange line follows the model you pick.",
            )}
          />
          <Fig
            r={r}
            plate="E"
            rows={api.map((m) => m.id)}
            title={t(
              "Vingt factures pour le même travail",
              "Twenty bills for the same work",
            )}
            note={t(
              "Montants simulés : tarif publié x volume choisi.",
              "Simulated amounts: published rate x chosen volume.",
            )}
          >
            <Bill
              fr={r.fr}
              currency={currency}
              presets={presets.map((p) => ({
                label: r.fr ? p.fr : p.en,
                input: p.input,
                output: p.output,
              }))}
              models={byOutput.map((m) => ({
                id: m.id,
                name: m.model,
                provider: m.provider,
                shape: r.shape(m.provider),
                input: m.valueInput,
                output: m.valueOutput,
              }))}
              caveat={`${t(
                "Tarifs Standard vérifiés, hors remises cache et Batch et hors contexte long. DeepSeek au tarif des heures creuses.",
                "Verified Standard rates, before cache and Batch discounts and long context. DeepSeek at off-peak rates.",
              )} ${betaPrice(r)}`}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "remises",
      nav: t("La remise Batch", "The Batch discount"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="remises"
            kicker={t("API, en différé", "API, deferred")}
          />
          <div className="dh-pair" data-split="wide">
            <Fig
              r={r}
              plate="F"
              rows={["prix-18"]}
              title={t(
                "GPT-6.3 Astra, à la demande ou par lots",
                "GPT-6.3 Astra, on demand or in batches",
              )}
            >
              <Rows
                fr={r.fr}
                label={t("Standard et Batch", "Standard and Batch")}
                views={[
                  {
                    key: "batch",
                    label: "Batch",
                    axis: t("Par million", "Per million"),
                    mark: "dot",
                    rows: batchRows,
                    scales: [
                      fromZero(
                        batchRows.flatMap((row) => [row.v, row.w!]),
                        rate,
                        standardOut,
                        16,
                      ),
                    ],
                    legend: [
                      { tone: "peer", label: "Standard" },
                      { tone: "focus", label: "Batch" },
                    ],
                  },
                ]}
              />
            </Fig>
            <Fig
              r={r}
              plate="G"
              rows={["prix-19", "prix-20"]}
              title={t("Ailleurs, la même coupe", "Elsewhere, the same cut")}
            >
              <dl className="dh-bigs">
                <div>
                  <dt>{r.row("prix-19").model}</dt>
                  <dd>
                    <Big r={r} v={claudeOff} unit="%" />
                  </dd>
                </div>
                <div>
                  <dt>{r.row("prix-20").model}</dt>
                  <dd>
                    <Big r={r} v={geminiOff} unit="%" />
                  </dd>
                </div>
              </dl>
            </Fig>
          </div>
        </>
      ),
    },
    {
      id: "abonnements",
      nav: t("Les abonnements", "Subscriptions"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="abonnements"
            kicker={t("Offres individuelles", "Individual plans")}
          />
          <Fig
            r={r}
            plate="H"
            rows={plans.map((s) => s.id)}
            title={t(
              "Six éditeurs, presque les mêmes marches",
              "Six publishers, almost the same steps",
            )}
            lede={t(
              <>
                ChatGPT Pro, Claude Max et Google AI Ultra commencent
                à <N>{r.paid("prix-23", r.value("prix-23"))}</N>,{" "}
                <N>{r.paid("prix-25", r.value("prix-25"))}</N> et{" "}
                <N>{r.paid("prix-29", r.value("prix-29"))}</N>.
              </>,
              <>
                ChatGPT Pro, Claude Max and Google AI Ultra start at{" "}
                <N>{r.paid("prix-23", r.value("prix-23"))}</N>,{" "}
                <N>{r.paid("prix-25", r.value("prix-25"))}</N> and{" "}
                <N>{r.paid("prix-29", r.value("prix-29"))}</N>.
              </>,
            )}
            note={t(
              "Claude Pro apparaît deux fois, en annuel et en mensuel. Mistral et The X Subscription affichent leurs prix hors taxes.",
              "Claude Pro appears twice, yearly and monthly. Mistral and The X Subscription list their prices before tax.",
            )}
          >
            {planCharts(r, t("Abonnements par éditeur", "Plans by publisher"), planLanes)}
          </Fig>
        </>
      ),
    },
    {
      id: "entreprise",
      nav: t("Le prix d’un siège", "The price of a seat"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="entreprise"
            kicker={t("Offres équipe", "Team plans")}
          />
          <Fig
            r={r}
            plate="I"
            rows={r.rows("entreprise").map((s) => s.id)}
            title={t(
              "S’engager un an, payer moins au mois",
              "Commit for a year, pay less per month",
            )}
            note={r.fr ? "Prix en dollars US ou en euros, sans conversion" : undefined}
          >
            <Rows
              fr={r.fr}
              label={t("Prix par siège et par mois", "Price per seat, per month")}
              views={[
                {
                  key: "seat",
                  label: t("Siège", "Seat"),
                  axis: t("Par siège et par mois", "Per seat, per month"),
                  mark: "dot",
                  rows: seatRows,
                  scales: logAndLinear(
                    seatRows.flatMap((row) => [row.v, row.w ?? row.v]),
                    // French seats mix dollars and euros: the labels carry the currency.
                    (v) => (r.fr ? r.n(v, 0, 2) : r.paid(r.rows("entreprise"), v)),
                    9,
                  ),
                  legend: [
                    { tone: "peer", label: t("Au mois", "Monthly") },
                    { tone: "focus", label: t("À l’année", "Yearly") },
                  ],
                },
              ]}
            />
          </Fig>
        </>
      ),
    },
    {
      id: "coding",
      nav: t("Copilot et ses crédits", "Copilot and its credits"),
      body: (
        <>
          <ChapterHead
            r={r}
            id="coding"
            kicker={t("Assistants de code", "Coding assistants")}
          />
          <Fig
            r={r}
            plate="J"
            rows={copilot.map((row) => row.id)}
            title={t(
              "Ce que vous payez, ce que vous recevez en crédits",
              "What you pay, what you get in credits",
            )}
          >
            <Rows
              fr={r.fr}
              label={t("Prix et crédits inclus", "Price and included credits")}
              views={[
                {
                  key: "copilot",
                  label: "Copilot",
                  axis: t("Par mois", "Per month"),
                  mark: "dot",
                  rows: copilot,
                  scales: [
                    fromZero(
                      copilot.flatMap((row) => [row.v, row.w!]),
                      (v) => r.paid(copilot.map((row) => row.id), v),
                    ),
                  ],
                  legend: [
                    { tone: "peer", label: t("Prix de l’offre", "Plan price") },
                    {
                      tone: "focus",
                      label: t("Crédits IA inclus", "AI credits included"),
                    },
                  ],
                },
              ]}
            />
          </Fig>
        </>
      ),
    },
    priceHistory(r),
  ];
}
