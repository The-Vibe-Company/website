import { axis, dayOf, yearly } from "@/lib/data-axis";
import { monthNames } from "@/lib/data-format";
import { GENERATIONS, fullName, generationOf } from "@/lib/data-generations";
import { listPrices, type Stat } from "@/lib/data-hub";
import type { Reader } from "@/lib/data-reader";
import { rankDays } from "@/lib/data-releases";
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

/** What sets the price of Grok 5 (beta) apart, for the charts that draw it. */
export function betaPrice(r: Reader) {
  const [input, output] = r
    .read("prix-43", "note", "prix catalogue (# $ en entrée / # $ en sortie)")
    .map((v) => r.price(v, r.money("prix-43")));
  return r.t(
    `Grok 5 (beta) est à son tarif bêta promotionnel, prix catalogue ${input} en entrée et ${output} en sortie.`,
    `Grok 5 (beta) is at its promotional beta price, list price ${input} input and ${output} output.`,
  );
}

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
  // A price flagged as promotional is drawn at its list price.
  const lists = listPrices(r.data);
  const promotional = prices.filter((m) => lists.has(m.id));
  const drawn = prices.map((m) => lists.get(m.id) ?? m);

  // A price goes by the day it took effect or, for want of it, the one its page was
  // archived or read. Those without any stand off the axis.
  const days = prices.flatMap((m) => r.sent.get(m.id)!.effectiveDate ?? []).map(dayOf);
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
  const values = drawn.flatMap((m) => fields.map((field) => m[field]));
  const measures = fields.map((field) => ({
    key: field,
    label: field === "valueInput" ? t("Entrée", "Input") : t("Sortie", "Output"),
    axis: t("Par million de tokens", "Per million tokens"),
    scales: [true, false].map((log) =>
      axis(drawn.map((m) => m[field]), (v) => price(v, 0), frame(values, log, 0.04), 8),
    ),
  }));
  const rankOf = rankDays(prices.map((m) => r.sent.get(m.id)!));
  const points = prices.map((m): HistoryPoint => {
    const rankDay = rankOf(m);
    const list = lists.get(m.id);
    return {
      row: r.sent.get(m.id)!,
      ...(list && { list }),
      of: fullName(generationOf(m.provider, m.model)),
      ...(rankDay && { rankDay }),
      ...(LANDMARKS.includes(m.id) && { landmark: true }),
      ...(SHORT[m.id] && { short: SHORT[m.id] }),
    };
  });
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
          dated
          read={lastRead(prices)}
          title={t("Le prix du million de tokens, modèle par modèle", "The price of a million tokens, model by model")}
          lede={
            <>
              {t(
                "Chaque signe est un prix publié, à sa date d’effet ou, à défaut, au jour où sa page a été archivée ou son prix relevé.",
                "Each sign is a published price, on the day it took effect or, failing that, on the day its page was archived or its price read.",
              )}{" "}
              {off &&
                t(
                  "Sans date, il se range à droite, hors de l’axe. ",
                  "Without a date, it stands to the right, off the axis. ",
                )}
              {t(
                "La ligne d’un fournisseur suit son prix le plus bas à date : elle descend d’une marche à chaque nouveau plancher. À droite se lisent le dernier modèle de chaque fournisseur et son prix, puis le prix le plus bas atteint. Choisissez une ou plusieurs générations pour les comparer.",
                "A provider’s line follows its lowest price to date: it goes down one step at each new low. On the right stand the latest model of each provider and its price, then the lowest price reached. Pick one or more generations to compare them.",
              )}
            </>
          }
          note={`${t(
            "Avec les prix bruts, la ligne relie le premier prix connu de chaque génération, le plus cher si plusieurs modèles partagent ce jour, jusqu’au dernier modèle du fournisseur, dont le prix est écrit au bout. Ce dernier modèle est le plus récent par sa date de sortie, celle de la page des sorties, ou à défaut par la date d’effet de son premier prix. Sans l’une ni l’autre, le jour où son prix a été relevé ou sa page archivée sert seulement à le classer : ce n’est pas une date de sortie.",
            "With raw prices, the line links the first known price of each generation, the most expensive one if several models share that day, up to the latest model of the provider, whose price is written at the end. That model is the latest by release date, the one on the releases page, or failing that by the day its first price took effect. With neither, the day its price was read or its page archived only ranks it: it is not a release date.",
          )}${promotional
            .map(({ model, valueInput, valueOutput }) =>
              t(
                ` ${model} est à son prix catalogue. Son tarif promotionnel, ${price(valueInput)} en entrée et ${price(valueOutput)} en sortie, est écrit à part et ne compte pas dans le prix le plus bas.`,
                ` ${model} is at its list price. Its promotional price, ${price(valueInput)} input and ${price(valueOutput)} output, is written apart and does not count as a lowest price.`,
              ),
            )
            .join("")}`}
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
