import { describe, expect, test } from "bun:test";

import { spectrum } from "@/components/data/spectra";
import { axis, fromZero, logAndLinear } from "./data-axis";
import { excerpt } from "./data-excerpt";
import { publicDataFor } from "./data-hub";
import { pick } from "./data-prose";
import {
  calibrate,
  frame,
  pack,
  placeLabels,
  project,
  shuffled,
  spread,
  treemap,
} from "./data-scale";
import { firsts, fold, matcher } from "./data-search";
import { closest, isDated, lows, readings } from "./data-viz";

/** A list that never changes from one run to the next: `seed` picks it. */
function values(seed: number, n: number) {
  return Array.from({ length: n }, () => {
    seed = (seed * 48271) % 2147483647;
    return +(0.05 * Math.pow(4000, seed / 2147483647)).toFixed(2);
  });
}
const lists = Array.from({ length: 40 }, (_, i) => values(i + 1, 2 + (i % 14)));
const steps = (sorted: number[]) => sorted.slice(1).map((v, i) => v - sorted[i]);

describe("dials", () => {
  test("a dial never reads the same value twice", () => {
    const seats = readings(120, (part) => Math.round(2 + 18 * part));
    expect(seats).toEqual(Array.from({ length: 19 }, (_, i) => 2 + i));
    const volumes = readings(60, (part) => Math.round(Math.pow(1000, part)));
    for (const step of steps(volumes)) expect(step).toBeGreaterThan(0);
    expect([volumes[0], volumes.at(-1)]).toEqual([1, 1000]);
  });

  test("a value between two readings goes to the nearest", () => {
    expect([1, 2, 4, 5, 90].map((v) => closest([1, 2, 5, 10], v))).toEqual([0, 1, 2, 2, 3]);
  });
});

describe("axes", () => {
  test("a position stays inside the plot, on both scales", () => {
    const linear = { min: 0, max: 50 };
    expect(project(25, linear)).toBe(50);
    expect(project(-10, linear)).toBe(0);
    expect(project(80, linear)).toBe(100);
    expect(project(1, { min: 0.1, max: 10, log: true })).toBe(50);
    expect(project(5, { min: 5, max: 5 })).toBe(0);
  });

  test("a graduation is always a value of the data, with room for its label", () => {
    for (const list of lists)
      for (const log of [true, false]) {
        const domain = frame(list, log);
        const ticks = calibrate(list, domain, 9);
        for (const tick of ticks) expect(list).toContain(tick);
        expect(ticks).toContain(Math.max(...list));
        const at = ticks.map((tick) => project(tick, domain));
        for (const step of steps(at)) expect(step).toBeGreaterThanOrEqual(8.99);
      }
  });

  test("two extremes too close for two labels keep the largest", () => {
    expect(calibrate([98, 100], { min: 0, max: 100 })).toEqual([100]);
    expect(calibrate([7, 7], { min: 0, max: 10 })).toEqual([7]);
    expect(calibrate([], { min: 0, max: 10 })).toEqual([]);
  });

  test("a phone keeps the largest value and what fits before it", () => {
    for (const list of lists)
      for (const { ticks } of logAndLinear(list, String)) {
        expect(ticks[ticks.length - 1].minor).toBe(false);
        const kept = ticks.filter((tick) => !tick.minor).map((tick) => tick.at);
        for (const step of steps(kept)) expect(step).toBeGreaterThanOrEqual(23);
      }
  });

  test("bars start from zero", () => {
    expect(fromZero([4, 8], String).domain).toEqual({ min: 0, max: 8 });
    expect(fromZero([40, 80], String, 100).domain.max).toBe(100);
    const [tick] = axis([5], (v) => "$" + v, { min: 0, max: 10 }).ticks;
    expect(tick).toEqual({ at: 50, text: "$5", minor: false });
  });
});

describe("layouts", () => {
  test("labels keep their distance and their order, and stay in the plot", () => {
    for (const list of lists) {
      const ys = list.map((v) => project(v, frame(list, true)));
      const gap = Math.min(6, 100 / list.length);
      const placed = spread(ys, gap);
      const order = ys.map((_, i) => i).sort((a, b) => ys[a] - ys[b]);
      const sorted = order.map((i) => placed[i]);
      for (const step of steps(sorted)) expect(step).toBeGreaterThanOrEqual(gap - 0.01);
      expect(sorted[0]).toBeGreaterThanOrEqual(0);
      expect(sorted[sorted.length - 1]).toBeLessThanOrEqual(100.01);
    }
    expect(spread([10, 50, 90], 6)).toEqual([10, 50, 90]);
    expect(spread([50, 50], 10)).toEqual([45, 55]);
    // The upper one takes 4 more under it, and the lowest one stays above the floor.
    expect(spread([50, 51], 10, 0, 100, [0, 4])).toEqual([43.5, 57.5]);
    expect(spread([2, 50], 10, 5, 100, [4, 0])).toEqual([9, 50]);
  });

  test("a name sits in the plot, off the other marks, or waits for a hover", () => {
    const box = { width: 300, height: 200 };
    const alone = placeLabels([{ id: "a", x: 50, y: 50, text: "Model" }], box);
    expect(alone).toEqual({ a: "e" });
    const edge = placeLabels([{ id: "a", x: 98, y: 50, text: "Model" }], box);
    expect(edge).toEqual({ a: "w" });
    const crowd = Array.from({ length: 30 }, (_, i) => ({
      id: "p" + i,
      x: 50 + (i % 6),
      y: 50 + Math.floor(i / 6),
      text: "A rather long model name",
    }));
    expect(Object.keys(placeLabels(crowd, box)).length).toBeLessThan(5);
  });

  test("a name that must show crosses a line rather than leave, never another name", () => {
    const box = { width: 300, height: 200 };
    const point = { id: "a", x: 50, y: 50, text: "Model" };
    const row = (y: number) => [{ x: 0, y }, { x: 100, y }];
    const lines = [56, 50, 44].map(row);
    expect(placeLabels([point], { ...box, others: [row(50)] })).not.toEqual({ a: "e" });
    expect(placeLabels([point], { ...box, others: lines })).toEqual({});
    expect(placeLabels([{ ...point, must: true }], { ...box, others: lines })).toHaveProperty("a");
    // Seven names on one spot: there are six sides.
    const stack = Array.from({ length: 7 }, (_, i) => ({ ...point, id: "p" + i, must: true }));
    expect(Object.keys(placeLabels(stack, box)).length).toBeLessThan(7);
  });

  test("a name keeps to the sides its own mark leaves it, even to cross a line", () => {
    const box = { width: 300, height: 200 };
    const point = { id: "a", x: 50, y: 50, text: "Model" };
    const line = [{ x: 0, y: 50 }, { x: 100, y: 50 }];
    expect(placeLabels([{ ...point, sides: ["w", "s"] }], box)).toEqual({ a: "w" });
    expect(placeLabels([{ ...point, sides: ["w"] }], { ...box, others: [line] })).toEqual({});
    const shown = [{ ...point, sides: ["w" as const], must: true }, { ...point, id: "b", y: 20 }];
    // Its neighbour has all of them.
    expect(placeLabels(shown, { ...box, others: [line] })).toEqual({ a: "w", b: "e" });
  });

  test("a mark hidden beside the one a name belongs to is in its way, on a plot that can widen", () => {
    const point = { id: "a", x: 50, y: 50, text: "Model" };
    // They are 4.5px apart here: twice that on a plot twice as wide, under the name.
    const box = { width: 300, height: 200, mark: 4.5, others: [[{ x: 51.5, y: 50 }]] };
    expect(placeLabels([point], box)).toEqual({ a: "e" });
    expect(placeLabels([point], { ...box, wider: 600 })).toEqual({ a: "w" });
  });

  test("a name keeps clear of a line at every width of the plot, not at the least alone", () => {
    const point = { id: "a", x: 50, y: 50, text: "Model" };
    // Upright, 3px from the mark, then 12 on a plot four times as wide: where the name was.
    const line = [{ x: 51, y: 0 }, { x: 51, y: 100 }];
    const box = { width: 300, height: 200, others: [line] };
    expect(placeLabels([point], box)).toEqual({ a: "e" });
    expect(placeLabels([point], { ...box, wider: 1200 })).toEqual({ a: "w" });
    // More room asked for around lines, or between a name and its mark, counts too.
    const near = { width: 300, height: 200, others: [[{ x: 0, y: 59 }, { x: 100, y: 59 }]] };
    expect(placeLabels([point], near)).toEqual({ a: "e" });
    expect(placeLabels([point], { ...near, clear: 12 })).not.toEqual({ a: "e" });
    expect(placeLabels([{ ...point, x: 83 }], { ...near, others: [] })).toEqual({ a: "e" });
    expect(placeLabels([{ ...point, x: 83 }], { ...near, others: [], air: 12 })).toEqual({ a: "w" });
  });

  test("a mark can ask for less room than the others", () => {
    const point = { id: "a", x: 50, y: 50, text: "Model" };
    const beside = (r?: number) => ({ width: 300, height: 200, others: [[{ x: 60, y: 56, r }]] });
    expect(placeLabels([point], beside())).not.toEqual({ a: "e" });
    expect(placeLabels([point], beside(3))).toEqual({ a: "e" });
  });

  test("a name under its mark can move left to stay on the plot, when asked to", () => {
    const point = { id: "a", x: 90, y: 50, text: "Model" };
    const sides = { width: 300, height: 200, sides: ["s" as const] };
    expect(placeLabels([{ ...point, x: 50 }], sides)).toEqual({ a: "s" });
    expect(placeLabels([{ ...point, x: 98 }], sides)).toEqual({});
    expect(placeLabels([{ ...point, x: 98 }], { ...sides, slide: true })).toEqual({ a: "s" });
  });

  test("tiles share the whole box in proportion to their values", () => {
    for (const list of lists)
      for (const ratio of [1, 2.4]) {
        const total = list.reduce((a, b) => a + b, 0);
        const tiles = treemap(
          list.map((value, i) => ({ id: String(i), value })),
          ratio,
        );
        expect(tiles).toHaveLength(list.length);
        for (const { id, x, y, w, h } of tiles) {
          const share = (100 * list[Number(id)]) / total;
          expect(Math.abs((w * h) / 100 - share)).toBeLessThan(0.1);
          expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
          expect(Math.max(x + w, y + h)).toBeLessThan(100.01);
        }
      }
  });

  test("discs keep their areas and never overlap", () => {
    for (const list of lists) {
      const discs = pack(list);
      expect(discs).toHaveLength(list.length);
      discs.forEach((a, i) => {
        expect((a.r / discs[0].r) ** 2).toBeCloseTo(list[i] / list[0], 4);
        expect(Math.min(a.x - a.r, a.y - a.r)).toBeGreaterThan(-0.001);
        expect(Math.max(a.x + a.r, a.y + a.r)).toBeLessThan(100.001);
        for (const b of discs.slice(i + 1))
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 0.001);
      });
    }
  });

  test("windows light up in a fixed shuffle", () => {
    const places = Array.from({ length: 100 }, (_, i) => i);
    const ranks = shuffled(100);
    expect(ranks).toEqual(shuffled(100));
    expect(ranks).not.toEqual(places);
    expect(ranks.toSorted((a, b) => a - b)).toEqual(places);
  });
});

describe("lowest price to date", () => {
  type Price = [day: number, value: number, name?: string];
  const read = (prices: Price[]) => lows(prices, ([day]) => day, ([, value]) => value);

  test("keeps each price lower than all those before it, in the order of the days", () => {
    const prices: Price[] = [[30, 4], [10, 10], [40, 6], [20, 12], [50, 1]];
    const before = structuredClone(prices);
    expect(read(prices)).toEqual([[10, 10], [30, 4], [50, 1]]);
    // The list it reads stays as it was.
    expect(prices).toEqual(before);
    expect(read([])).toEqual([]);
  });

  test("goes down once a day, to the lowest price of that day", () => {
    expect(read([[10, 8], [10, 2], [10, 5], [20, 3], [30, 1], [30, 0.5]])).toEqual([[10, 2], [30, 0.5]]);
  });

  test("a price already reached is not a new low: the first to set it keeps it", () => {
    expect(read([[10, 2, "first"], [20, 2, "again"], [20, 3], [30, 2]])).toEqual([[10, 2, "first"]]);
  });

  test("on any list, it only gives prices of the list, and never climbs", () => {
    for (const list of lists) {
      const prices = list.map((value, i): Price => [(i * 7) % 11, value]);
      const steps = read(prices);
      for (const step of steps) expect(prices).toContain(step);
      for (const [i, [day, value]] of steps.slice(1).entries()) {
        expect(day).toBeGreaterThan(steps[i][0]);
        expect(value).toBeLessThan(steps[i][1]);
      }
      expect(steps.at(-1)![1]).toBe(Math.min(...list));
    }
  });
});

describe("search", () => {
  test("finds words in any order, whatever the case and accents", () => {
    expect(fold("Éditeur À JOUR")).toBe("editeur a jour");
    const find = matcher("  prix CLAUDE ");
    expect(find(fold("Claude Opus, prix d’entrée"))).toBe(true);
    expect(find(fold("Claude Opus"))).toBe(false);
    expect(matcher("")("anything")).toBe(true);
  });

  test("shows one find per dataset before a second from the same one", () => {
    const place = (find: number) => Math.floor(find / 10);
    expect(firsts([1, 2, 3, 11, 21], place, 3)).toEqual([1, 11, 21]);
    expect(firsts([1, 2, 3, 11], place, 3)).toEqual([1, 2, 11]);
    expect(firsts([], place, 3)).toEqual([]);
  });
});

describe("figures read in sentences", () => {
  test("a template names the exact words around each number", () => {
    const spent = "Dépenses de 1 563,4 Md$ sur 2 ans";
    expect(pick(spent, "de # Md$ sur # ans")).toEqual([1563.4, 2]);
    expect(pick("soit 12 % des 400 entreprises", "# % des # entreprises")).toEqual([12, 400]);
  });

  test("an English sentence is read in its own notation", () => {
    expect(pick("from $19.99 to $1,563.40", "from $# to $#", "en")).toEqual([19.99, 1563.4]);
    expect(() => pick("$19.99", "$19.#9", "en")).toThrow("not found");
  });

  test("a reworded sentence stops the build", () => {
    expect(() => pick("12 % des entreprises", "# % des PME")).toThrow("not found");
    // Never the tail of a longer number.
    expect(() => pick("soit 112 %", "1# %")).toThrow("not found");
  });
});

describe("spectrum", () => {
  test("draws one line per row, in proportion to what it compares with", () => {
    for (const data of publicDataFor("fr").datasets) {
      const { lines } = spectrum(data);
      expect(lines).toHaveLength(data.statsCount);
      for (const { h } of lines) {
        expect(h).toBeGreaterThanOrEqual(6);
        expect(h).toBeLessThanOrEqual(96);
      }
      const top = lines.filter((line) => line.top).map((line) => line.id);
      expect(top.toSorted()).toEqual(data.top6.toSorted());
    }
  });

  test("a date is a rank in time, never a magnitude", () => {
    expect(isDated({ kind: "release", unit: "jours" })).toBe(true);
    expect(isDated({ kind: "adoption", unit: "date (AAAA)" })).toBe(true);
    expect(isDated({ kind: "adoption", unit: "% mandates" })).toBe(false);
  });
});

test("an export opens on its first lines, JSON laid out to be read", () => {
  expect(excerpt("a\r\nb", "csv")).toBe("a\nb");
  expect(excerpt('{"a":1}', "json")).toBe('{\n  "a": 1\n}');
  expect(excerpt("x\n".repeat(50), "md").split("\n")).toHaveLength(13);
});
