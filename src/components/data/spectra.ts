import type { PublicDataset, Stat } from "@/lib/data-hub";
import { isDated, isPareto, metric } from "@/lib/data-viz";
import type { Line } from "./Spectrum";

/** What a row is worth on the spectrum, among the rows it compares with. */
function reading(stat: Stat) {
  if (isPareto(stat)) return stat.intelligenceIndex;
  return stat.valueOutput ?? stat.valueInput;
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
  const rows = data.chapters.flatMap(({ stats }) =>
    (stats as Stat[]).map((stat) => {
      const values = (stats as Stat[])
        .filter(
          (peer) => peer.unit === stat.unit && metric(peer) === metric(stat),
        )
        .map(reading)
        .filter((v): v is number => typeof v === "number" && v > 0)
        .sort((a, b) => a - b);
      return { stat, value: reading(stat) ?? 0, values };
    }),
  );
  const alone = rows.filter(({ values }) => values.length < 2);
  const magnitude = alone.length > rows.length / 3;
  const logs = rows
    .filter(({ stat, value }) => value > 0 && !isDated(stat))
    .map(({ value }) => Math.log10(value));
  const [low, high] = [Math.min(...logs), Math.max(...logs)];

  return {
    scale: magnitude ? "magnitude" : "share",
    lines: rows.map(({ stat, value, values }) => {
      const share =
        value <= 0
          ? 0
          : isDated(stat)
            ? (values.indexOf(value) + 1) / values.length
            : magnitude
              ? (Math.log10(value) - low) / (high - low)
              : value / values[values.length - 1];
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
