import type { ParetoStat, Stat } from "./data-hub";

export const PROVIDER_COLORS = {
  OpenAI: { ink: "#34D399", paper: "#047857", shape: "circle" },
  Anthropic: { ink: "#F27313", paper: "#B44700", shape: "square" },
  Google: { ink: "#60A5FA", paper: "#1D4ED8", shape: "diamond" },
  xAI: { ink: "#F4F3EF", paper: "#18181B", shape: "up" },
  DeepSeek: { ink: "#A78BFA", paper: "#6D28D9", shape: "ring" },
  "Moonshot AI": { ink: "#FBBF24", paper: "#92400E", shape: "down" },
  "Mistral AI": { ink: "#FB7185", paper: "#BE123C", shape: "outline-square" },
  GitHub: { ink: "#38BDF8", paper: "#0369A1", shape: "outline-diamond" },
};
export function providerStyle(name: string) {
  return Object.hasOwn(PROVIDER_COLORS, name)
    ? PROVIDER_COLORS[name as keyof typeof PROVIDER_COLORS]
    : { ink: "#A1A1AA", paper: "#52525B", shape: "circle" };
}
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
export function monthlyUsd(s: Stat): s is Stat & { valueInput: number } {
  return (
    ["subscription", "business", "coding", "abonnement", "entreprise"].includes(
      s.kind,
    ) &&
    positive(s.valueInput) &&
    /^USD \/ (?:(?:siège|utilisateur|seat|user) \/ )?(?:mois|month)$/i.test(
      s.unit,
    )
  );
}
export function monthlyCost(s: ApiPrice, input: number, output: number) {
  return input * s.valueInput + output * s.valueOutput;
}
export function scale(
  v: number | null,
  min: number,
  max: number,
  log: boolean,
) {
  if (
    !positive(v) ||
    !positive(max) ||
    max <= min ||
    !Number.isFinite(min) ||
    (log && !positive(min))
  )
    return 0;
  const project = (n: number) => (log && n > 0 ? Math.log10(n) : n);
  return +Math.max(
    0,
    Math.min(1, (project(v) - project(min)) / (project(max) - project(min))),
  ).toFixed(10);
}
export function orbit(index: number, count: number) {
  const angle =
    count === 2
      ? -Math.PI / 4 + index * Math.PI
      : (2 * Math.PI * index) / count - Math.PI / 6;
  const radius = count < 2 ? 0 : count === 2 ? 10 : 12;
  return [radius * Math.cos(angle), radius * Math.sin(angle)].map(
    (n) => +n.toFixed(4),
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
export function money(v: number | null, fr: boolean) {
  if (v === null) return "-";
  const n = v.toLocaleString(fr ? "fr-FR" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return fr ? n + " $" : "$" + n;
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
  return benchmarks.find((name) => s.label.includes(name)) ?? s.unit;
}

export function previewStats(stats: Stat[]) {
  const api = stats
    .filter(apiPrice)
    .filter((s) => s.unit === "USD / 1M tokens")
    .sort((a, b) => b.valueOutput - a.valueOutput);
  if (api.length) {
    const levels = api.filter(
      (s, i) => s.valueOutput !== api[i - 1]?.valueOutput,
    );
    return levels.length <= 4
      ? levels
      : [...levels.slice(0, 3), levels[levels.length - 1]];
  }
  // Pick one series per topic. Anchor IDs are shared by both languages.
  const anchor =
    stats.find((s) => s.kind === "index") ??
    stats.find((s) => metric(s) === "Terminal-Bench 4.1") ??
    stats.find(
      (s) =>
        s.kind === "cadence" ||
        ["souv-09", "adopt-01", "cout-09"].includes(s.id),
    );
  if (!anchor) return [];
  return stats
    .filter(
      (s) =>
        s.kind === anchor.kind &&
        metric(s) === metric(anchor) &&
        s.unit === anchor.unit,
    )
    .sort((a, b) => compareNullable(a.valueInput, b.valueInput, true))
    .slice(0, 4);
}

export function isPareto(stat: Stat): stat is ParetoStat {
  return "blendedPrice" in stat;
}

export function chartValue(s: Stat) {
  return (apiPrice(s) ? s.valueOutput : s.valueInput) ?? 0;
}

export function topicFractions(topics: { statsCount: number }[]) {
  const max = Math.max(1, ...topics.map((topic) => topic.statsCount));
  return topics.map((topic) => topic.statsCount / max);
}

export function comparableHighlights(cards: Stat[]) {
  if (cards.some((s) => isPareto(s) || s.kind === "release")) return [];
  // In a mixed selection only API output prices form a comparison series.
  const prices = cards.filter(apiPrice);
  const series = prices.length ? prices : cards;
  return series.length > 1 &&
    series.every(
      (s) =>
        s.kind === series[0].kind &&
        s.unit === series[0].unit &&
        metric(s) === metric(series[0]),
    )
    ? series
    : [];
}

export function barFraction(stat: Stat, peers: Stat[], log = false) {
  if (stat.unit.startsWith("%")) return Math.min(1, chartValue(stat) / 100);
  const max = Math.max(
    ...peers
      .filter(
        (s) =>
          s.unit === stat.unit &&
          (monthlyUsd(stat) ? monthlyUsd(s) : metric(s) === metric(stat)),
      )
      .map(chartValue),
  );
  if (log) {
    const floor = monthlyUsd(stat) ? 1 : Math.min(...peers.map(chartValue)) / 2;
    return scale(stat.valueInput, floor, max, true);
  }
  return max > 0 ? chartValue(stat) / max : 0;
}
