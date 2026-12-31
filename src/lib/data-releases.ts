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

type Named = Pick<Stat, "provider" | "model">;

/** One name for a model in both files: "DeepSeek-V4.1-Flash", "DeepSeek V4.1 Flash". */
function key({ provider, model }: Named) {
  const lab = labName(provider).toLowerCase();
  const words = short(model).toLowerCase().split(/[\s-]+/);
  return [lab, ...words.filter((word) => word !== lab)].join(" ");
}

/** The first day of each model: set last, it is the one that stays. */
const first = (days: (readonly [model: string, day: string])[]) =>
  new Map(days.sort(([, a], [, b]) => b.localeCompare(a)));

/**
 * The day a model came out: the one of the releases page or, when that does not list it,
 * the first day one of its prices took effect, since a later one is a change of price. The
 * day a price was read or archived never counts: a model with no other day has no answer.
 * Names are compared whole.
 */
export function releaseDays(
  prices: (Named & Pick<Stat, "effectiveDate" | "dateIsCapture">)[],
  releases = DATASETS["sorties-modeles-ia"].fr,
) {
  const listed = first(
    releases.chapters
      .flatMap(({ stats }) => stats)
      .filter(({ kind }) => kind === "release")
      .flatMap((s) => models(s.model).map((model) => [key({ ...s, model }), iso(s)] as const)),
  );
  const priced = first(
    prices.flatMap((s) => (s.effectiveDate && !s.dateIsCapture ? [[key(s), s.effectiveDate] as const] : [])),
  );
  return (model: Named) => listed.get(key(model)) ?? priced.get(key(model));
}
