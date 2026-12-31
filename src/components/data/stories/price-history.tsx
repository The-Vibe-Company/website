import { axis, dayOf, yearly } from "@/lib/data-axis";
import { calendarDate, monthNames } from "@/lib/data-format";
import { GENERATIONS, fullName, generationOf } from "@/lib/data-generations";
import { effectiveDates, type Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { frame, project } from "@/lib/data-scale";
import { apiPrice, labTone, lastRead, pastPrice, type ApiPrice } from "@/lib/data-viz";
import { ChapterHead } from "../chapter";
import type { HistoryGroup, HistoryPoint } from "../kit/History";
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
/** The part of their names a phone has room for. */
const SHORT: Record<string, string> = {
  "prix-hist-01": "gpt-3.5",
  "prix-hist-09": "4o-mini",
  "prix-hist-44": "V2",
  "prix-12": "Haiku 5.5",
};
/** Room two dates need on a phone, in percent of an axis that shares its width with the prices. */
const NARROW = 35;

/**
 * What a million tokens has cost since GPT-3.5. Past prices come from their own
 * chapter, today's from theirs: each provider's line runs from the first to the
 * second, and no price is written twice. A row added to the file is on the chart,
 * once its model has a generation in data-generations.ts.
 */
export function priceHistory(r: Reader): Section {
  const { t, fr } = r;
  const past = r.rows("historique-prix-api").filter(pastPrice);
  const current = r.data.chapters.flatMap((c) => c.stats as Stat[]).filter(apiPrice);
  const prices: ApiPrice[] = [...past, ...current];
  const currency = r.currency(...prices);
  const price = (v: number, min = 2) => r.price(v, { currency }, min, 3);

  // A price goes by the day it applies from. Those without one stand off the axis:
  // the day a price was read says nothing of it.
  const since = effectiveDates(r.data);
  const days = prices.flatMap((m) => since.get(m.id) ?? []).map(dayOf);
  const off = days.length < prices.length;
  const domain = frame(days, false, 0.015);
  const ends = [Math.min(...days), Math.max(...days)].map((day) => {
    const [year, month] = new Date(day * 86_400_000).toISOString().split("-");
    return {
      at: project(day, domain),
      text: `${monthNames(fr)[Number(month) - 1]} ${year}`,
    };
  });
  // The first and the last month, then the years that keep clear of them. A
  // phone needs more room between two dates.
  const clear = (at: number, room: number) => at - ends[0].at > room && ends[1].at - at > room;
  const time = {
    domain,
    ticks: [
      ends[0],
      ...yearly(domain)
        .filter(({ at }) => clear(at, 12))
        .map((tick) => ({ ...tick, minor: !clear(tick.at, NARROW) })),
      ends[1],
    ],
  };

  // One height for both directions: from output to input, the prices come down.
  const fields = ["valueOutput", "valueInput"] as const;
  const values = prices.flatMap((m) => fields.map((field) => m[field]));
  const measures = fields.map((field) => ({
    key: field,
    label: field === "valueInput" ? t("Entrée", "Input") : t("Sortie", "Output"),
    axis: t("Par million de tokens", "Per million tokens"),
    scales: [true, false].map((log) =>
      axis(prices.map((m) => m[field]), (v) => price(v, 0), frame(values, log, 0.04), 8),
    ),
  }));
  const points = prices.map((m): HistoryPoint => ({
    row: r.sent.get(m.id)!,
    of: fullName(generationOf(m.provider, m.model)),
    ...(apiPrice(m) && { since: since.get(m.id) }),
    ...(LANDMARKS.includes(m.id) && { landmark: true }),
    ...(SHORT[m.id] && { short: SHORT[m.id] }),
  }));
  // In the order of the table: the longest rows of the filter share its first column.
  const providers = Object.entries(GENERATIONS).map(([name, generations]): HistoryGroup => ({
    key: name,
    label: name,
    shape: r.shape(name),
    tone: labTone(name),
    count: prices.filter((m) => m.provider === name).length,
    generations: generations.map(({ lead, name }) => ({ lead, name })),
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
          quoted={current
            .filter((m) => since.has(m.id))
            .map((m) => ({
              label: `${m.model}, ${t("date d’effet", "effective date")}`,
              figure: calendarDate(since.get(m.id)!, fr),
              source: m.source,
            }))}
          read={lastRead(prices)}
          title={t("Le prix du million de tokens, modèle par modèle", "The price of a million tokens, model by model")}
          lede={
            <>
              {t(
                "Chaque signe est un prix publié, à sa date d’effet ou, à défaut, à celle où sa page a été archivée.",
                "Each sign is a published price, on the day it took effect or, failing that, on the day its page was archived.",
              )}{" "}
              {off &&
                t(
                  "Sans date, il se range à droite, hors de l’axe. ",
                  "Without a date, it stands to the right, off the axis. ",
                )}
              {t(
                "La ligne d’un fournisseur suit son prix le plus bas à date : elle descend d’une marche à chaque nouveau plancher. À droite se lisent le dernier modèle de chaque fournisseur et son prix actuel, puis le prix le plus bas atteint. Choisissez une ou plusieurs générations pour les comparer.",
                "A provider’s line follows its lowest price to date: it goes down one step at each new low. On the right stand the latest model of each provider and its current price, then the lowest price reached. Pick one or more generations to compare them.",
              )}
            </>
          }
          note={t(
            "Avec les prix bruts, la ligne relie le premier prix connu de chaque génération, le plus cher si plusieurs modèles partagent ce jour, jusqu’au dernier modèle daté, dont le prix est écrit au bout.",
            "With raw prices, the line links the first known price of each generation, the most expensive one if several models share that day, up to the latest dated model, whose price is written at the end.",
          )}
        >
          <History
            fr={fr}
            label={t(
              "Prix des modèles par date. Flèches pour parcourir.",
              "Model prices by date. Arrow keys to browse.",
            )}
            points={points}
            groups={providers}
            currency={currency}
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
