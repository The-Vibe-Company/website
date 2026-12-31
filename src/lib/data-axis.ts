import { calibrate, frame, project, type Domain } from "./data-scale";

/** Room a graduation needs on a phone, in percent of the axis. */
const NARROW = 25;

/** Axes of a chart, from the values it draws. `text` writes a graduation. */
export function axis(
  values: number[],
  text: (v: number) => string,
  domain: Domain,
  gap = 12,
) {
  const ticks = calibrate(values, domain, gap).map((v) => ({
    at: project(v, domain),
    text: text(v),
  }));
  // A phone keeps the largest value, the smallest, and what fits in between.
  const top = ticks[ticks.length - 1]?.at;
  let last = -Infinity;
  return {
    domain,
    ticks: ticks.map((tick) => {
      const minor =
        tick.at !== top && (tick.at - last < NARROW || top - tick.at < NARROW);
      if (!minor) last = tick.at;
      return { ...tick, minor };
    }),
  };
}

/** The log axis then the linear one, for charts that offer both. */
export function logAndLinear(
  values: number[],
  text: (v: number) => string,
  gap?: number,
) {
  return [true, false].map((log) =>
    axis(values, text, frame(values, log, 0.04), gap),
  );
}

/** From zero to the largest value, for bars. */
export function fromZero(
  values: number[],
  text: (v: number) => string,
  max = Math.max(...values),
  gap?: number,
) {
  return axis(values, text, { min: 0, max }, gap);
}

/** Close around the values, for points, which need no zero. */
export function around(
  values: number[],
  text: (v: number) => string,
  gap?: number,
) {
  return axis(values, text, frame(values, false, 0.06), gap);
}
