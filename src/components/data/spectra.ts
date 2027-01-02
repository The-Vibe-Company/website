import type { PublicDataset, Stat } from "@/lib/data-hub";
import { isDated, isPareto, metricKey } from "@/lib/data-viz";
import type { Line } from "./Spectrum";

/** What a row is worth on the spectrum, among the rows it compares with. */
function reading(stat: Stat) {
  if (isPareto(stat)) return stat.intelligenceIndex;
  return stat.valueOutput ?? stat.valueInput;
}

type Peers = { values: number[]; max: number; ranks?: Map<number, number> };

/** Sort a date group once. Equal dates take the first rank they occupy. */
function dateRank(peers: Peers, value: number) {
  if (!peers.ranks) {
    const ranks = new Map<number, number>();
    peers.values.sort((a, b) => a - b).forEach((date, i) => {
      if (!ranks.has(date)) ranks.set(date, i + 1);
    });
    peers.ranks = ranks;
  }
  return peers.ranks.get(value)! / peers.values.length;
}

/**
 * One line per row. Where rows compare, a line is as tall as its value next to
 * the largest of the same chapter, unit and metric. Where most rows are alone
 * in their unit, heights follow the order of magnitude of the number instead.
 * A row without a number keeps a short line.
 */
export function spectrum(data: PublicDataset): {
  lines: Line[];
  scale: "share" | "magnitude";
} {
  let low = Infinity;
  let high = -Infinity;
  const rows = data.chapters.flatMap(({ stats }) => {
    const groups = new Map<string, Peers>();
    return (stats as Stat[]).map((stat) => {
      const key = metricKey(stat);
      let peers = groups.get(key);
      if (!peers) {
        peers = { values: [], max: 0 };
        groups.set(key, peers);
      }
      const value = reading(stat) ?? 0;
      if (value > 0) {
        peers.values.push(value);
        peers.max = Math.max(peers.max, value);
        if (!isDated(stat)) {
          low = Math.min(low, value);
          high = Math.max(high, value);
        }
      }
      return { stat, value, peers };
    });
  });
  const alone = rows.filter(({ peers }) => peers.values.length < 2);
  const magnitude = alone.length > rows.length / 3;
  const base = Math.log10(low);
  const span = Math.log10(high) - base;

  return {
    scale: magnitude ? "magnitude" : "share",
    lines: rows.map(({ stat, value, peers }) => {
      const share =
        value <= 0
          ? 0
          : isDated(stat)
            ? dateRank(peers, value)
            : magnitude && span > 0
              ? (Math.log10(value) - base) / span
              : value / peers.max;
      return {
        id: stat.id,
        name: stat.model,
        group: stat.provider,
        figure: stat.figure,
        h: Math.round(6 + 90 * share),
        top: data.top6.includes(stat.id),
      };
    }),
  };
}
