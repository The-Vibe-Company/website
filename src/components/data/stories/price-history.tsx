import { axis, dayOf, yearly } from "@/lib/data-axis";
import { calendarDate, monthNames } from "@/lib/data-format";
import { effectiveDates, type Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { frame, project } from "@/lib/data-scale";
import { apiPrice, pastPrice, type ApiPrice } from "@/lib/data-viz";
import { ChapterHead } from "../chapter";
import type { HistoryPoint } from "../kit/History";
import { History } from "../live";
import { Fig, N, Reads, type Section } from "../parts";

/** Prices the chart names from the start, whatever else the file holds. */
const LANDMARKS = [
  "prix-hist-01", // gpt-3.5-turbo
  "prix-hist-02", // gpt-4 (8K)
  "prix-hist-17", // Claude 3 Opus
  "prix-hist-09", // gpt-4o-mini
  "prix-hist-44", // DeepSeek-V2
  "prix-12", // Claude Haiku 5.5
];

/**
 * What a million tokens has cost since GPT-3.5. Past prices come from their own
 * chapter, today's from theirs: each provider's line runs from the first to the
 * second, and no price is written twice. A row added to the file is on the chart.
 */
export function priceHistory(r: Reader): Section {
  const { t, fr } = r;
  const past = r.rows("historique-prix-api").filter(pastPrice);
  const current = r.data.chapters.flatMap((c) => c.stats as Stat[]).filter(apiPrice);
  const prices: ApiPrice[] = [...past, ...current];
  const currency = r.currency(...prices);
  const price = (v: number, min = 2) => r.price(v, { currency }, min, 3);

  // A current price without a known first day stands on the day it was read.
  const since = effectiveDates(r.data);
  const dayFor = (m: ApiPrice) => since.get(m.id) ?? m.checkedAt;
  const dated = (m: ApiPrice) =>
    since.has(m.id) ? t("Date d’effet", "Effective date") : t("Prix relevé le", "Price read on");

  const days = prices.map((m) => dayOf(dayFor(m)));
  const domain = frame(days, false, 0.015);
  const ends = [Math.min(...days), Math.max(...days)].map((day) => {
    const [year, month] = new Date(day * 86_400_000).toISOString().split("-");
    return {
      at: project(day, domain),
      text: `${monthNames(fr)[Number(month) - 1]} ${year}`,
    };
  });
  // The first and the last month, then the years that keep clear of them.
  const time = {
    domain,
    ticks: [
      ends[0],
      ...yearly(domain).filter(({ at }) => at - ends[0].at > 12 && ends[1].at - at > 12),
      ends[1],
    ],
  };

  // One height for both directions: from output to input, the prices come down.
  const fields = ["valueOutput", "valueInput"] as const;
  const values = prices.flatMap((m) => fields.map((field) => m[field]));
  const [INPUT, OUTPUT] = [t("Entrée", "Input"), t("Sortie", "Output")];
  const measures = fields.map((field) => ({
    key: field,
    label: field === "valueInput" ? INPUT : OUTPUT,
    axis: t("Par million de tokens", "Per million tokens"),
    scales: [true, false].map((log) =>
      axis(prices.map((m) => m[field]), (v) => price(v, 0), frame(values, log, 0.04), 8),
    ),
  }));
  const points = prices.map((m): HistoryPoint => {
    const day = calendarDate(dayFor(m), fr);
    return {
      id: m.id,
      name: m.model,
      group: m.provider,
      x: dayOf(dayFor(m)),
      day,
      cells: fields.map((field) => ({ value: m[field], text: price(m[field]) })),
      landmark: LANDMARKS.includes(m.id) || undefined,
      tip: {
        title: m.model,
        group: m.provider,
        rows: [
          [dated(m), day],
          [INPUT, price(m.valueInput)],
          [OUTPUT, price(m.valueOutput)],
        ],
        note: m.note,
      },
    };
  });
  const providers = [...new Set(prices.map((m) => m.provider))].map((name) => ({
    key: name,
    label: name,
    shape: r.shape(name),
    count: prices.filter((m) => m.provider === name).length,
  }));
  const out = (id: string) => <N>{price(r.value(id, "valueOutput"))}</N>;

  return {
    id: "historique-prix-api",
    nav: t("Les prix depuis 2023", "Prices since 2023"),
    body: (
      <>
        <ChapterHead
          r={r}
          id="historique-prix-api"
          kicker={t("API, depuis GPT-3.5", "API, since GPT-3.5")}
        />
        <Fig
          r={r}
          plate="K"
          rows={prices.map((m) => m.id)}
          // The day of a current price is in the history chapter, not on its row.
          quoted={current.map((m) => ({
            label: `${m.model}, ${dated(m).toLowerCase()}`,
            figure: calendarDate(dayFor(m), fr),
            source: m.source,
          }))}
          read={prices.map((m) => m.checkedAt).sort().at(-1)}
          title={t("Le prix du million de tokens, modèle par modèle", "The price of a million tokens, model by model")}
          lede={t(
            "Chaque signe est un prix publié, à sa date d’effet. La ligne d’un fournisseur suit son tarif le plus bas publié jusque-là. Choisissez-en un pour lire tous ses modèles.",
            "Each sign is a published price, on the day it took effect. A provider’s line follows the lowest price it had published by then. Pick one to read all its models.",
          )}
          note={t(
            "En orange, des prix qui ont fait date. Les tarifs actuels sont les derniers signes de chaque fournisseur.",
            "In orange, prices that set a mark. Current rates are the last signs of each provider.",
          )}
        >
          <History
            fr={fr}
            label={t(
              "Prix des modèles par date d’effet. Flèches pour parcourir.",
              "Model prices by effective date. Arrow keys to browse.",
            )}
            points={points}
            groups={providers}
            measures={measures}
            time={time}
          />
        </Fig>
        <Reads
          items={[
            [
              t("Le plancher s’effondre", "The floor gives way"),
              t(
                <>
                  Un million de tokens écrits coûtait {out("prix-hist-01")} avec gpt-3.5-turbo.
                  OpenAI descend à {out("prix-hist-09")} avec gpt-4o-mini, puis à{" "}
                  {out("prix-hist-14")} avec gpt-4.1-nano.
                </>,
                <>
                  A million written tokens cost {out("prix-hist-01")} with gpt-3.5-turbo. OpenAI
                  goes down to {out("prix-hist-09")} with gpt-4o-mini, then to{" "}
                  {out("prix-hist-14")} with gpt-4.1-nano.
                </>,
              ),
            ],
            [
              t("Le sommet remonte", "The top climbs again"),
              t(
                <>
                  De {out("prix-hist-02")} pour gpt-4 à {out("prix-hist-15")} pour gpt-5, puis{" "}
                  {out("prix-hist-16")} pour gpt-5.6 et {out("prix-01")} pour GPT-6.3 Astra.
                </>,
                <>
                  From {out("prix-hist-02")} for gpt-4 to {out("prix-hist-15")} for gpt-5, then{" "}
                  {out("prix-hist-16")} for gpt-5.6 and {out("prix-01")} for GPT-6.3 Astra.
                </>,
              ),
            ],
            [
              t("Même nom, autre prix", "Same name, other price"),
              t(
                <>
                  Claude Opus passe de {out("prix-hist-17")} dans la gamme Claude 3 à{" "}
                  {out("prix-03")} en version 5.6, Claude Haiku de {out("prix-hist-19")} à{" "}
                  {out("prix-12")}.
                </>,
                <>
                  Claude Opus goes from {out("prix-hist-17")} in the Claude 3 family to{" "}
                  {out("prix-03")} in version 5.6, Claude Haiku from {out("prix-hist-19")} to{" "}
                  {out("prix-12")}.
                </>,
              ),
            ],
          ]}
        />
      </>
    ),
  };
}
