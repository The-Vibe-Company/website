import { FULL_MONTHS } from "./data-format";
import { DATASETS, type Stat } from "./data-hub";
import { iso, labName, short } from "./data-viz";

const LIST = /, | et /;

/**
 * The models a line of the releases page brings out, each by its whole name: two in
 * "Mistral 5 Nano et Flash", three in "Claude 3 (Haiku, Sonnet, Opus)". Any other
 * brackets only add a word to a name.
 */
function models(line: string) {
  const [, family, list = ""] = /^(.*) \((.*)\)$/.exec(line) ?? [];
  if (LIST.test(list)) return list.split(LIST).map((name) => `${family} ${name}`);
  const [first, ...others] = line.replace(/ \([^)]*\)/g, "").split(LIST);
  const words = first.split(" ");
  return [first, ...others.map((name) => [...words.slice(0, -name.split(" ").length), name].join(" "))];
}

/** A whole day in brackets, as the sentences of the page write it: "(1er décembre 2026)". */
const DAY = new RegExp(String.raw`\((\d+)(?:er)?\s(${FULL_MONTHS.fr.join("|")})\s(\d{4})\)`, "g");

/**
 * Names are compared word by word: "DeepSeek-V4.1-Flash" is "DeepSeek V4.1 Flash", and
 * "Claude 2.0" is "Claude 2".
 */
const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[\s'’-]+/)
    .filter(Boolean)
    .map((word) => word.replace(/(?<=\d)\.0$/, ""));

/**
 * The days the sentences of a row give in brackets, each with the words before it. They end
 * with the name of a model that came out then, which may have no row of its own: "Sortie de
 * Gemini 4 Neon, 6 jours après Gemini 4 Hydrogen (12 novembre 2026)".
 */
const told = ({ label, note }: Pick<Stat, "label" | "note">) =>
  [label, note].flatMap((text) =>
    [...text.matchAll(DAY)].map(({ index, 1: day, 2: month, 3: year }) => ({
      before: wordsOf(text.slice(0, index)),
      day: [year, FULL_MONTHS.fr.indexOf(month) + 1, day].map((n) => String(n).padStart(2, "0")).join("-"),
    })),
  );

type Named = Pick<Stat, "provider" | "model">;

/** One name for a model in both files: "OpenAI o1-mini", "o1-mini". */
function key({ provider, model }: Named) {
  const lab = labName(provider).toLowerCase();
  return [lab, ...wordsOf(short(model)).filter((word) => word !== lab)].join(" ");
}

/** The first day of each model: set last, it is the one that stays. */
const first = (days: (readonly [model: string, day: string])[]) =>
  new Map(days.sort(([, a], [, b]) => b.localeCompare(a)));

/**
 * The day that ranks a model among those of its provider, the last one being the latest:
 * the day it came out, when the releases page gives it in a row or in a sentence, or else
 * the first day one of its prices took effect, since a later one is a change of price.
 * For want of both, the first day a price of it was read or archived. That one is only good
 * for ranking: it is not the day of a release, and nothing may write it as one. Without any
 * day, a model has no rank. Names are compared whole.
 */
export function rankDays(
  prices: (Named & Pick<Stat, "effectiveDate" | "dateIsCapture">)[],
  releases = DATASETS["sorties-modeles-ia"].fr,
) {
  const rows = releases.chapters.flatMap(({ stats }) => stats);
  const listed = first(
    rows
      .filter(({ kind }) => kind === "release")
      .flatMap((s) => models(s.model).map((model) => [key({ ...s, model }), iso(s)] as const)),
  );
  const sentences = rows.flatMap(told).sort((a, b) => a.day.localeCompare(b.day));
  const [effective, read] = [false, true].map((capture) =>
    first(
      prices.flatMap((s) =>
        s.effectiveDate && Boolean(s.dateIsCapture) === capture ? [[key(s), s.effectiveDate] as const] : [],
      ),
    ),
  );
  return (model: Named) => {
    const own = key(model);
    const name = wordsOf(short(model.model));
    // "GPT-6.2 Astra/Sol (17 novembre 2026)" names two models.
    const sentence = sentences.find(({ before }) =>
      name.every((word, i) => before.at(i - name.length)?.split("/").includes(word)),
    );
    return listed.get(own) ?? sentence?.day ?? effective.get(own) ?? read.get(own);
  };
}
