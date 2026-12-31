/**
 * Geometry shared by the Data Hub charts. Pure functions, run on the server
 * for the first paint and in the browser when a control changes the view.
 * Positions are percentages of the plot, so a chart needs no measuring.
 */
export type Domain = { min: number; max: number; log?: boolean };

export function project(value: number, { min, max, log }: Domain) {
  const f = log ? Math.log10 : (n: number) => n;
  const span = f(max) - f(min);
  if (!Number.isFinite(span) || span <= 0) return 0;
  return +Math.max(
    0,
    Math.min(100, (100 * (f(value) - f(min))) / span),
  ).toFixed(2);
}

/** A domain around the data, with some air on both sides. */
export function frame(values: number[], log = false, pad = 0.06): Domain {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  if (log) {
    const ratio = Math.pow(hi / lo, pad) || 1;
    return { min: lo / ratio, max: hi * ratio, log };
  }
  const gap = (hi - lo) * pad;
  return { min: lo - gap, max: hi + gap };
}

const digits = (n: number) =>
  String(n).replace(".", "").replace(/^0+/, "").replace(/0+$/, "").length;

/**
 * The graduations of an axis, chosen among the values of the dataset itself:
 * the two extremes, then the roundest value near the middle of every gap wide
 * enough for a label. Extremes too close for two labels keep the largest. An
 * axis therefore never shows a number the data does not hold.
 */
export function calibrate(values: number[], domain: Domain, gap = 9) {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  if (sorted.length < 2) return sorted;
  const at = (v: number) => project(v, domain);
  const ticks = [sorted[0], sorted[sorted.length - 1]];
  if (at(ticks[1]) - at(ticks[0]) < gap) return [ticks[1]];
  const split = (from: number, to: number) => {
    const middle = (at(from) + at(to)) / 2;
    const [next] = sorted
      .filter((v) => at(v) - at(from) >= gap && at(to) - at(v) >= gap)
      .sort(
        (a, b) =>
          Math.abs(at(a) - middle) +
          3 * digits(a) -
          (Math.abs(at(b) - middle) + 3 * digits(b)),
      );
    if (next === undefined) return;
    ticks.push(next);
    split(from, next);
    split(next, to);
  };
  split(ticks[0], ticks[1]);
  return ticks.sort((a, b) => a - b);
}

export type Side = "e" | "w" | "se" | "nw" | "s" | "n" | "ne" | "sw";
/** Where a name can stand, the best place first. */
export const SIDES: Side[] = ["e", "w", "se", "nw", "s", "n"];
type Anchor = {
  id: string;
  x: number;
  y: number;
  text: string;
  /** Radius of the mark in pixels, when it is a bubble. */
  r?: number;
  /** Shown even over lines or lone marks, when no side is free. */
  must?: boolean;
};
/** What it costs a name to cover a mark, a line being 1. */
const MARK = 4;
/** What a name that must show can cover: two marks, or one and a few lines. */
const BEARABLE = 2 * MARK;

/**
 * Greedy label placement for a scatter plot: each name takes the first free
 * side of its point, in order of priority. A name with no room is left out and
 * appears on hover, focus or tap, unless it must show: it then takes the side
 * that covers least, never another name.
 */
export function placeLabels(
  points: Anchor[],
  { width, height, char = 6.7, line = 16, mark, air = 0, clear = 2, path = [], others = [], sides = SIDES, slide, wider }: {
    width: number;
    height: number;
    char?: number;
    line?: number;
    /** Half the room a mark keeps for itself, in pixels: its own size by default. */
    mark?: number;
    /** More room between a name and its own mark, in pixels. */
    air?: number;
    /** Half the room a line keeps for itself, in pixels. */
    clear?: number;
    /** A drawn line the names should not sit on. */
    path?: { x: number; y: number }[];
    /** More of them, or marks that carry no name: a line of one point, `r` its room. */
    others?: { x: number; y: number; r?: number }[][];
    sides?: Side[];
    /** A name above or below its mark moves left to stay on the plot. */
    slide?: boolean;
    /** The plot can be wider than that: a mark hidden beside another then comes out. */
    wider?: boolean;
  },
) {
  type Box = [number, number, number, number];
  const around = (x: number, y: number, r: number): Box => [x - r, y - r, x + r, y + r];
  const px = points.map((p) => ({
    ...p,
    cx: (p.x / 100) * width,
    cy: height - (p.y / 100) * height,
    r: Math.max(7, p.r ?? 0),
  }));
  const taken: { id: string; box: Box; cost: number }[] = px.map((p) => ({
    id: p.id,
    box: around(p.cx, p.cy, mark ?? p.r),
    cost: MARK,
  }));
  [path, ...others].forEach((drawn: { x: number; y: number; r?: number }[], n) => {
    // Marks that share a spot are one for the eye: they count once.
    const id = drawn.length === 1 ? `spot ${drawn[0].x} ${drawn[0].y}` : `other ${n}`;
    const block = (at: { x: number; y: number }, r: number, cost: number) => {
      const [x, y] = [(at.x / 100) * width, height - (at.y / 100) * height];
      taken.push({ id, box: around(x, y, r), cost });
    };
    if (drawn.length === 1) block(drawn[0], drawn[0].r ?? mark ?? 7, MARK);
    for (let i = 1; i < drawn.length; i++) {
      const [a, b] = [drawn[i - 1], drawn[i]];
      for (let k = 1; k < 24; k++)
        block({ x: a.x + ((b.x - a.x) * k) / 24, y: a.y + ((b.y - a.y) * k) / 24 }, clear, 1);
    }
  });
  const placed: Record<string, Side> = {};
  const hits = (a: Box, b: Box) =>
    a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  for (const p of px) {
    const w = p.text.length * char;
    const offset = p.r + 2 + air;
    const corner = p.r * 0.7 + air;
    const middle = slide ? Math.min(p.cx, width - w / 2) : p.cx;
    const boxes: Record<Side, Box> = {
      e: [p.cx + offset, p.cy - line / 2, p.cx + offset + w, p.cy + line / 2],
      w: [p.cx - offset - w, p.cy - line / 2, p.cx - offset, p.cy + line / 2],
      n: [middle - w / 2, p.cy - offset - line, middle + w / 2, p.cy - offset],
      s: [middle - w / 2, p.cy + offset, middle + w / 2, p.cy + offset + line],
      se: [p.cx + corner, p.cy + corner, p.cx + corner + w, p.cy + corner + line],
      nw: [p.cx - corner - w, p.cy - corner - line, p.cx - corner, p.cy - corner],
      ne: [p.cx + corner, p.cy - corner - line, p.cx + corner + w, p.cy - corner],
      sw: [p.cx - corner - w, p.cy + corner, p.cx - corner, p.cy + corner + line],
    };
    const inside = sides.filter((side) => {
      const box = boxes[side];
      return box[0] >= 0 && box[2] <= width && box[1] >= 0 && box[3] <= height;
    });
    // Only what stands around the point can be in the way of its name.
    const reach = around(p.cx, p.cy, offset + w + line);
    const near = taken.filter((t) => t.id !== p.id && hits(reach, t.box));
    // Up to the middle of its own mark, where another one can hide.
    const whole = ([left, top, right, bottom]: Box): Box =>
      wider ? [Math.min(left, p.cx), top, Math.max(right, p.cx), bottom] : [left, top, right, bottom];
    // A line counts once, however long it runs under the name: less than a mark.
    const covers = (side: Side) => {
      const box = boxes[side];
      const under = near.filter((t) => hits(t.cost === MARK ? whole(box) : box, t.box));
      return [...new Map(under.map((t) => [t.id, t.cost])).values()].reduce((a, b) => a + b, 0);
    };
    let best = inside.find((side) => !covers(side));
    if (!best && p.must) {
      const [least] = [...inside].sort((a, b) => covers(a) - covers(b));
      if (least && covers(least) <= BEARABLE) best = least;
    }
    if (!best) continue;
    placed[p.id] = best;
    taken.push({ id: p.id + ":label", box: boxes[best], cost: Infinity });
  }
  return placed;
}

/**
 * Keeps labels at least `gap` apart while moving each as little as possible:
 * neighbours that collide are pooled and share their average position.
 */
export function spread(ys: number[], gap: number, min = 0, max = 100) {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const pools: { mean: number; n: number }[] = [];
  order.forEach(({ y }, k) => {
    let pool = { mean: y - k * gap, n: 1 };
    while (pools.length && pools[pools.length - 1].mean > pool.mean) {
      const { mean, n } = pools.pop()!;
      pool = {
        mean: (mean * n + pool.mean * pool.n) / (n + pool.n),
        n: n + pool.n,
      };
    }
    pools.push(pool);
  });
  const top = max - (ys.length - 1) * gap;
  const placed: number[] = [];
  let k = 0;
  for (const { mean, n } of pools)
    for (let j = 0; j < n; j++, k++)
      placed[order[k].i] = +(
        Math.max(min, Math.min(top, mean)) +
        k * gap
      ).toFixed(3);
  return placed;
}

export type Tile = { id: string; x: number; y: number; w: number; h: number };

/** Squarified treemap in a 100 x 100 box, largest value first. */
export function treemap(
  items: { id: string; value: number }[],
  ratio = 1,
): Tile[] {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const tiles: Tile[] = [];
  let [x, y, w, h] = [0, 0, 100 * ratio, 100];
  let rest = sorted.map((item) => ({
    id: item.id,
    area: (item.value / total) * w * h,
  }));
  const worst = (row: number[], side: number) => {
    const sum = row.reduce((a, b) => a + b, 0);
    return Math.max(
      ...row.map((a) =>
        Math.max((side * side * a) / (sum * sum), (sum * sum) / (side * side * a)),
      ),
    );
  };
  while (rest.length) {
    const side = Math.min(w, h);
    let count = 1;
    while (
      count < rest.length &&
      worst(rest.slice(0, count + 1).map((r) => r.area), side) <=
        worst(rest.slice(0, count).map((r) => r.area), side)
    )
      count++;
    const row = rest.slice(0, count);
    const sum = row.reduce((a, r) => a + r.area, 0);
    const thick = sum / side;
    let along = 0;
    for (const { id, area } of row) {
      const length = area / thick;
      tiles.push(
        w >= h
          ? { id, x, y: y + along, w: thick, h: length }
          : { id, x: x + along, y, w: length, h: thick },
      );
      along += length;
    }
    if (w >= h) {
      x += thick;
      w -= thick;
    } else {
      y += thick;
      h -= thick;
    }
    rest = rest.slice(count);
  }
  return tiles.map((t) => ({
    id: t.id,
    x: +(t.x / ratio).toFixed(3),
    y: +t.y.toFixed(3),
    w: +(t.w / ratio).toFixed(3),
    h: +t.h.toFixed(3),
  }));
}

/**
 * Rank of each of `n` places in a fixed shuffle, the same on the server and in
 * the browser: windows light up in no visible order, and never flicker.
 */
export function shuffled(n: number, seed = 41) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const j = Math.floor((seed / 2147483648) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const rank: number[] = [];
  order.forEach((place, i) => (rank[place] = i));
  return rank;
}

export type Disc = { x: number; y: number; r: number };

/**
 * Circles whose areas follow the values, packed around the largest one: each
 * next circle takes the free spot closest to the centre that touches two
 * others. The whole is scaled into a 100 x 100 box.
 */
export function pack(values: number[], gap = 0.03): Disc[] {
  const radius = Math.sqrt(Math.max(...values));
  const discs: Disc[] = [];
  for (const value of values) {
    const r = Math.sqrt(value) / radius;
    if (!discs.length) {
      discs.push({ x: 0, y: 0, r });
      continue;
    }
    if (discs.length === 1) {
      discs.push({ x: discs[0].r + r + gap, y: 0, r });
      continue;
    }
    let best: Disc | undefined;
    for (const a of discs)
      for (const b of discs) {
        if (a === b) continue;
        // Centre at the given distances from a and b, on the left of a to b.
        const [ra, rb] = [a.r + r + gap, b.r + r + gap];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const d = Math.hypot(dx, dy);
        if (d > ra + rb) continue;
        const along = (ra * ra - rb * rb + d * d) / (2 * d);
        const off = Math.sqrt(Math.max(0, ra * ra - along * along));
        const spot = {
          x: a.x + (along * dx - off * dy) / d,
          y: a.y + (along * dy + off * dx) / d,
          r,
        };
        const free = discs.every(
          (c) => Math.hypot(c.x - spot.x, c.y - spot.y) >= c.r + r + gap - 1e-6,
        );
        if (
          free &&
          (!best || Math.hypot(spot.x, spot.y) < Math.hypot(best.x, best.y))
        )
          best = spot;
      }
    if (best) discs.push(best);
  }
  const left = Math.min(...discs.map((c) => c.x - c.r));
  const right = Math.max(...discs.map((c) => c.x + c.r));
  const bottom = Math.min(...discs.map((c) => c.y - c.r));
  const top = Math.max(...discs.map((c) => c.y + c.r));
  const k = 100 / Math.max(right - left, top - bottom);
  return discs.map((c) => ({
    x: (c.x - left) * k,
    y: (c.y - bottom) * k,
    r: c.r * k,
  }));
}
