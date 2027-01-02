import type { Fact } from "./observations";

export type DerivedValue = {
  value: number;
  sources: string[];
  dependencyKeys: string[];
};

function finite(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError("Expected a finite number");
  return value;
}

function price(value: number): number {
  if (finite(value) < 0) throw new RangeError("Expected a non-negative price");
  return value;
}

function numericValue(fact: Fact): number {
  if (typeof fact.value !== "number") throw new TypeError("Expected a numeric fact");
  return finite(fact.value);
}

function derived(value: number, facts: readonly Fact[]): DerivedValue {
  return {
    value,
    sources: [...new Set(facts.flatMap((fact) => fact.sources))].sort(),
    dependencyKeys: [...new Set(facts.map((fact) => fact.key))].sort(),
  };
}

/** Match the eight decimal places used by the models.blended_usd connector. */
export function blendedCost(input: number, output: number): number {
  const cost = (3 * price(input) + price(output)) / 4;
  // Avoid intermediate overflow for finite prices near Number.MAX_VALUE.
  const result = Number.isFinite(cost) ? cost : input * 0.75 + output / 4;
  return Number(result.toFixed(8));
}

export function blendedCostFromFacts(input: Fact, output: Fact): DerivedValue {
  return derived(blendedCost(numericValue(input), numericValue(output)), [input, output]);
}

/** Sum decimal representations exactly, including scientific notation. Convert
 * back to a number only once, so input order and cancellation do not affect it. */
export function sum(values: readonly number[]): number {
  const parts = values.map((value) => {
    const [mantissa, exponent = "0"] = String(finite(value)).split("e");
    const [whole, fraction = ""] = mantissa.split(".");
    return { digits: whole + fraction, scale: fraction.length - Number(exponent) };
  });
  const scale = parts.reduce((max, part) => Math.max(max, part.scale), 0);
  let total = BigInt(0);
  for (const part of parts) total += BigInt(part.digits + "0".repeat(scale - part.scale));
  return finite(Number(`${total}e-${scale}`));
}

export function sumFacts(facts: readonly Fact[]): DerivedValue {
  return derived(sum(facts.map(numericValue)), facts);
}

export type ParetoPoint = {
  id: string;
  model: string;
  blendedPrice: number;
  intelligenceIndex: number;
};

function validatePoint(point: ParetoPoint) {
  price(point.blendedPrice);
  finite(point.intelligenceIndex);
}

// A tie on either axis is allowed, but identical points cannot eliminate each other.
export function weaklyDominates(candidate: ParetoPoint, target: ParetoPoint): boolean {
  validatePoint(candidate);
  validatePoint(target);
  return (
    candidate.blendedPrice <= target.blendedPrice &&
    candidate.intelligenceIndex >= target.intelligenceIndex &&
    (candidate.blendedPrice < target.blendedPrice || candidate.intelligenceIndex > target.intelligenceIndex)
  );
}

function byId(a: ParetoPoint, b: ParetoPoint) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Published lists use the stable pareto-XX identifiers, independent of chapter order. */
export function weaklyDominatedBy(target: ParetoPoint, models: readonly ParetoPoint[]): string[] {
  validatePoint(target);
  return models
    .filter((model) => weaklyDominates(model, target))
    .sort(byId)
    .map((model) => model.model);
}

/** Keep the original rows and return them in the chart's ascending cost order. */
export function paretoFrontier<T extends ParetoPoint>(models: readonly T[]): T[] {
  return models
    .filter((target) => !models.some((model) => weaklyDominates(model, target)))
    .sort((a, b) => a.blendedPrice - b.blendedPrice || byId(a, b));
}

function midnight(date: string): number {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RangeError("Invalid ISO date");
  const time = Date.parse(date + "T00:00:00Z");
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date)
    throw new RangeError("Invalid calendar date");
  return time;
}

/** Signed calendar days from start to end. */
export function gapInDays(start: string, end: string): number {
  return (midnight(end) - midnight(start)) / 86_400_000;
}
