import type { Stat } from "./data-hub";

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
    ["subscription", "business", "coding"].includes(s.kind) &&
    positive(s.valueInput) &&
    /USD.*(mois|month)/i.test(s.unit)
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
