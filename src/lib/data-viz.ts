import type { Currency } from "./data-format";
import type { ParetoStat, Stat } from "./data-hub";

/**
 * Marker of each provider. The shape carries the name, so colour is free to
 * say what matters in a chart. Two drawings follow the labs over time and give
 * them a colour as well: see `labTone`.
 */
const SHAPES: Record<string, string> = {
  OpenAI: "circle",
  Anthropic: "square",
  Google: "diamond",
  "Google DeepMind": "diamond",
  xAI: "up",
  "xAI (SpaceXSI)": "up",
  DeepSeek: "ring",
  "Moonshot AI": "down",
  "Mistral AI": "outline-square",
  GitHub: "outline-diamond",
  "Alibaba Cloud": "star",
  "Alibaba Qwen": "star",
  "Amazon Web Services": "star",
  "Z.ai": "cross",
  Meta: "outline-up",
  JetBrains: "outline-up",
  Perplexity: "outline-up",
  Amazon: "outline-diamond",
  Cognition: "outline-down",
  MiniMax: "outline-down",
  "Thinking Machines": "outline-down",
};
export function providerShape(name: string) {
  return Object.hasOwn(SHAPES, name) ? SHAPES[name] : "circle";
}
/** The last day any of these rows was read at its source. */
export const lastRead = (rows: { checkedAt: string }[]) =>
  rows.map((row) => row.checkedAt).sort().at(-1)!;

/** One lab under the names its rows give it: Google and Google DeepMind, xAI and its parent. */
export const labName = (provider: string) => provider.replace(/ (DeepMind|\(.*\))$/, "");
/**
 * The prices that set a new low, one after the other: the steps of a lowest price
 * to date. Nothing is computed: each step is one of the prices given, on its day.
 * When a day brings several, its lowest one counts.
 */
export function lows<T>(prices: T[], day: (price: T) => number, value: (price: T) => number) {
  let low = Infinity;
  return [...prices]
    .sort((a, b) => day(a) - day(b) || value(a) - value(b))
    .filter((price) => {
      if (value(price) >= low) return false;
      low = value(price);
      return true;
    });
}

/** The tone of a lab in data.css: "mistral-ai", "z-ai". Google DeepMind wears Google's. */
export const labTone = (provider: string) =>
  labName(provider).toLowerCase().replace(/[^a-z0-9]+/g, "-");
/** A name without its parentheses. */
export const short = (name: string) => name.replace(/ \(.*\)$/, "");
/** Day of a release, held as a number: 20260129. */
export const iso = ({ valueInput }: Pick<Stat, "valueInput">) =>
  String(valueInput).replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");
export const presets = [
  { fr: "Prototype / Solo", en: "Prototype / Solo", input: 5, output: 1 },
  { fr: "App SaaS en prod", en: "Production SaaS", input: 50, output: 15 },
  {
    fr: "Agent autonome (fort contexte)",
    en: "Autonomous agent (large context)",
    input: 200,
    output: 20,
  },
  {
    fr: "Haut volume / Support",
    en: "High volume / Support",
    input: 500,
    output: 100,
  },
];
export function positive(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v > 0;
}
export type ApiPrice = Stat & { valueInput: number; valueOutput: number };
export function apiPrice(s: Stat): s is ApiPrice {
  return s.kind === "api" && positive(s.valueInput) && positive(s.valueOutput);
}
/**
 * A price an API had, from a day its row gives or says is not published. Never
 * compared with those of today, nor billed.
 */
export function pastPrice(s: Stat): s is ApiPrice {
  return s.kind === "api-history" && positive(s.valueInput) && positive(s.valueOutput);
}
/** A plan sold by the month in one currency, by the seat or as a whole. */
export function monthly(
  s: Stat,
  currency: Currency,
): s is Stat & { valueInput: number } {
  return (
    ["subscription", "business", "coding", "abonnement", "entreprise"].includes(
      s.kind,
    ) &&
    positive(s.valueInput) &&
    new RegExp(
      `^${currency} / (?:(?:siège|utilisateur|seat|user) / )?(?:mois|month)$`,
      "i",
    ).test(s.unit)
  );
}
export function monthlyUsd(s: Stat): s is Stat & { valueInput: number } {
  return monthly(s, "USD");
}
/** A month of use at published rates, volumes in millions of tokens. */
export function monthlyCost(
  rate: { input: number; output: number },
  use: { input: number; output: number },
) {
  return use.input * rate.input + use.output * rate.output;
}
/**
 * What a dial can read, lowest first. Rounding makes some steps of a fine scale
 * equal: each value is kept once, so that every press of an arrow key counts.
 */
export function readings(steps: number, read: (part: number) => number) {
  const all = Array.from({ length: steps + 1 }, (_, i) => read(i / steps));
  return [...new Set(all)];
}
/** Where a value sits on a dial, or the reading next to it. */
export function closest(all: number[], v: number) {
  return all.reduce(
    (at, x, i) => (Math.abs(x - v) < Math.abs(all[at] - v) ? i : at),
    0,
  );
}
export function compareNullable(
  a: number | null,
  b: number | null,
  desc: boolean,
) {
  if (a === null || b === null) return Number(a === null) - Number(b === null);
  return desc ? b - a : a - b;
}
const benchmarks = [
  "HLE-Diamond",
  "Terminal-Bench 4.1",
  "FrontierCode-AA 2.0",
  "ARC-AGI-2",
  "ARC-AGI-3 Standard",
  "FrontierCode 2.0 Main",
  "Vals Code Migration v1.1",
  "SWE-bench Verified",
  "SWE-bench Multilingual",
];

export function metric(s: Stat) {
  if (s.kind === "index") return "Artificial Analysis v5.1.1";
  // Past prices compare with one another: none sets the scale of a current one.
  if (s.kind === "api-history") return s.kind;
  return benchmarks.find((name) => s.label.includes(name)) ?? s.unit;
}

export function isPareto(stat: Stat): stat is ParetoStat {
  return "blendedPrice" in stat;
}

/** A date has a rank in time, never a magnitude: no bar, no separators. */
export const isDated = (stat: Pick<Stat, "kind" | "unit">) =>
  stat.kind === "release" || /\bdate\b/.test(stat.unit);

const shown = (s: Stat) =>
  (apiPrice(s) || pastPrice(s) ? s.valueOutput : s.valueInput) ?? 0;

export const metricKey = (stat: Stat) => JSON.stringify([stat.unit, metric(stat)]);

/** Build the denominators once per chapter. A monthly USD plan uses only
 * other monthly plans, even when a non-plan has the same unit. */
export function barScale(peers: Stat[]) {
  const counts = new Map<string, number>();
  const maxima = new Map<string, number>();
  const plans = new Map<string, number>();
  for (const peer of peers) {
    const unit = peer.unit;
    counts.set(unit, (counts.get(unit) ?? 0) + 1);
    const key = metricKey(peer);
    const value = shown(peer);
    maxima.set(key, Math.max(maxima.get(key) ?? 0, value));
    if (monthlyUsd(peer)) plans.set(unit, Math.max(plans.get(unit) ?? 0, value));
  }
  return { counts, maxima, plans };
}

/** Length of a row's bar: of a hundred for a share, else of its largest peer. */
export function barFraction(stat: Stat, peers: Stat[] | ReturnType<typeof barScale>) {
  if (stat.unit.startsWith("%")) return Math.min(1, shown(stat) / 100);
  const scale = Array.isArray(peers) ? barScale(peers) : peers;
  const max = monthlyUsd(stat)
    ? scale.plans.get(stat.unit)
    : scale.maxima.get(metricKey(stat));
  return max ? shown(stat) / max : 0;
}
