"use client";
import { useState, type CSSProperties } from "react";
import { dayOf } from "@/lib/data-axis";
import type { ExplorerRow } from "@/lib/data-explorer";
import { calendarDate, price, type Currency } from "@/lib/data-format";
import { SIDES, placeLabels, project, spread, type Side } from "@/lib/data-scale";
import type { Measure } from "./Cloud";
import {
  Chips,
  Glyph,
  ScaleSwitch,
  Segments,
  describe,
  useGlide,
  useMarks,
  type Legend,
  type TipData,
  type TipRow,
} from "./core";
import { Canvas, Crosshair, Dot, Plot, PlotTip } from "./plot";
import type { Scale } from "./Rows";

export type HistoryPoint = {
  /** Its provider is the key of a group. */
  row: ExplorerRow;
  /** First day of the price, when its row does not say. None: the day it was read. */
  since?: string;
  /** A landmark, named on the chart from the start. */
  landmark?: true;
};

/** Room the names are laid out for, on a computer then on a phone. */
const WIDE = { width: 700, height: 430 };
const NARROW = { width: 226, height: 400, char: 6.3 };
/** Many marks share a height: a name may pass just under one, or just over. */
const CLOSE: { sides: Side[]; mark: number } = { sides: [...SIDES, "ne", "sw"], mark: 4.5 };
/** Percent of the height a name takes at the end of its line. */
const LINE = 4.6;

type Spot = { x: number; y: number };
/** Corners of a line that moves only on the day of a point, up to the last day. */
const stairs = (points: Spot[], end: number) =>
  [...points, { x: end, y: points[points.length - 1].y }].flatMap((p, i, all) =>
    i ? [{ x: p.x, y: all[i - 1].y }, p] : [p],
  );
/** The path through them: a point on a straight stretch would say nothing. */
const outline = (points: Spot[]) =>
  "M" +
  points
    .filter(({ y }, i) => y !== points[i - 1]?.y || y !== points[i + 1]?.y)
    .map(({ x, y }) => `${x} ${100 - y}`)
    .join("L");

/**
 * Prices as they were published, day by day. Every point is a price; the line of
 * a group steps down to its lowest one so far and runs to the last day of the
 * data. Models of one group sell at very different prices, so a line through all
 * of them would only show which came out when.
 */
export function History({
  fr,
  label,
  points,
  groups,
  currency,
  measures,
  time,
}: {
  fr: boolean;
  label: string;
  points: HistoryPoint[];
  groups: Legend[];
  currency: Currency;
  /** Each one goes by the price of the row it reads. */
  measures: (Measure & { key: "valueInput" | "valueOutput" })[];
  time: Scale;
}) {
  const [measure, setMeasure] = useState(0);
  const [log, setLog] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const { scales, axis } = measures[measure];
  const y = scales[log ? 0 : scales.length - 1];
  const sorted = points
    .map(({ row, since = row.effectiveDate, landmark }) => ({
      row,
      id: row.id,
      name: row.model,
      group: row.provider,
      dated: Boolean(since),
      x: dayOf(since ?? row.checkedAt),
      day: calendarDate(since ?? row.checkedAt, fr),
      cells: measures.map(({ key }) => ({
        value: row[key]!,
        text: price(row[key]!, fr, { currency, min: 2, max: 3 }),
      })),
      landmark,
    }))
    .sort((a, b) => a.x - b.x);
  const kept = (group: string) => !picked.length || picked.includes(group);
  /** The group in hand is orange, the one it is set against blue. */
  const tone = (group: string) => (["focus", "twin"] as const)[picked.indexOf(group)];

  // Every point keeps two slots, its own height and that of its line on that day,
  // so points and lines travel together when the view changes. Prices of one day
  // count together: a family launched at once does not fall from one to the next.
  const heights = sorted.flatMap((p) => {
    const known = sorted.filter((q) => q.group === p.group && q.x <= p.x);
    const low = Math.min(...known.map((q) => q.cells[measure].value));
    return [project(p.cells[measure].value, y.domain), project(low, y.domain)];
  });
  const glide = useGlide(heights);
  const drawn = sorted.map((p, i) => ({
    ...p,
    at: { x: project(p.x, time.domain), y: glide[2 * i] },
    line: glide[2 * i + 1],
    // Where both come to rest: names are laid out for the end of the move.
    rest: { x: project(p.x, time.domain), y: heights[2 * i] },
    low: heights[2 * i + 1],
  }));
  const end = Math.max(...drawn.map((p) => p.at.x));
  const lines = groups.map(({ key, label: name, shape }) => {
    const own = drawn.filter((p) => p.group === key);
    const run = (at: "line" | "low") => stairs(own.map((p) => ({ x: p.at.x, y: p[at] })), end);
    return { key, name, shape, now: run("line"), rest: run("low") };
  });
  const shown = lines.filter(({ key }) => kept(key));
  const ends = spread(shown.map(({ now }) => now[now.length - 1].y), LINE);

  const order = sorted.filter((p) => kept(p.group)).map((p) => p.id);
  const marks = useMarks(order);
  // Alone on the chart, a group has room to name its models: landmarks first,
  // then the latest.
  const isNamed = ({ group, landmark }: (typeof drawn)[number]) =>
    kept(group) && (landmark || picked.length > 0);
  const named = drawn
    .filter(isNamed)
    .sort((a, b) => Number(b.landmark ?? false) - Number(a.landmark ?? false) || b.x - a.x)
    .map((p) => ({ id: p.id, ...p.rest, text: p.name, must: p.landmark, price: p.cells[measure].text }));
  // They keep clear of the lines, and of the marks that carry no name.
  const others = [
    ...shown.map(({ rest }) => rest),
    ...drawn.filter((p) => kept(p.group) && !isNamed(p)).map((p) => [p.rest]),
  ];
  const wide = placeLabels(
    named.map((p) => ({ ...p, text: `${p.text} ${p.price}` })),
    { ...WIDE, ...CLOSE, others },
  );
  // A phone keeps the name: the price is one tap away.
  const narrow = placeLabels(named, { ...NARROW, ...CLOSE, others });
  const tip = (p: (typeof sorted)[number]): TipData => ({
    row: p.row,
    says: "note",
    rows: [
      [
        p.dated
          ? fr ? "Date d’effet" : "Effective date"
          : fr ? "Prix relevé le" : "Price read on",
        p.day,
      ],
      ...measures.map((m, i): TipRow => [m.label, p.cells[i].text]).reverse(),
    ],
  });
  const active = drawn.find((p) => p.id === marks.active);
  // Marks that share a spot hide each other: the reading names them all.
  const twins = drawn.filter(
    (p) =>
      active &&
      p.id !== active.id &&
      kept(p.group) &&
      p.x === active.x &&
      p.cells[measure].value === active.cells[measure].value,
  );

  return (
    <div className="dh-tool dh-history">
      <div className="dh-tool-bar">
        <Segments
          label={fr ? "Sens" : "Direction"}
          options={measures.map((m, i) => ({ key: String(i), label: m.label }))}
          value={String(measure)}
          onChange={(key) => setMeasure(Number(key))}
        />
        <ScaleSwitch fr={fr} log={log} onChange={setLog} />
      </div>
      <Chips
        label={fr ? "Fournisseurs" : "Providers"}
        items={groups}
        value={picked}
        onChange={setPicked}
        reset={fr ? "Tout afficher" : "Show all"}
      />
      <Plot
        className="dh-plot-tall"
        marks={marks}
        points={drawn.filter((p) => kept(p.group)).map((p) => ({ id: p.id, ...p.at }))}
        label={label}
        xLabel={fr ? "Date d’effet" : "Effective date"}
        yLabel={axis}
        xTicks={time.ticks}
        yTicks={y.ticks}
      >
        <Canvas>
          {lines.map(({ key, now }) => (
            <path
              key={key}
              className="dh-history-line"
              data-tone={tone(key)}
              data-off={!kept(key) || undefined}
              d={outline(now)}
            />
          ))}
          {shown.map(({ key, now }, i) => (
            <path
              key={key}
              className="dh-history-lead"
              d={`M${end} ${100 - now[now.length - 1].y}L100 ${100 - ends[i]}`}
            />
          ))}
        </Canvas>
        {drawn.map((p) => (
          <Dot
            key={p.id}
            marks={marks}
            id={p.id}
            {...p.at}
            shape={groups.find(({ key }) => key === p.group)!.shape}
            tone={picked.length ? tone(p.group) : p.landmark ? "focus" : undefined}
            side={wide[p.id]}
            narrow={narrow[p.id]}
            text={p.name}
            value={p.cells[measure].text}
            label={describe(tip(p))}
            off={!kept(p.group)}
          />
        ))}
        {shown.map(({ key, name, shape }, i) => (
          <span
            key={key}
            aria-hidden
            className="dh-history-end"
            data-tone={tone(key)}
            style={{ "--y": ends[i] } as CSSProperties}
          >
            <Glyph shape={shape} />
            <b>{name}</b>
          </span>
        ))}
        {active && (
          <>
            <Crosshair {...active.at} xText={active.day} yText={active.cells[measure].text} />
            <PlotTip
              tip={
                twins.length
                  ? {
                      ...tip(active),
                      rows: [
                        ...tip(active).rows,
                        [
                          fr
                            ? `Même jour, même prix en ${measures[measure].label.toLowerCase()}`
                            : `Same day, same ${measures[measure].label.toLowerCase()} price`,
                          twins.map(({ name }) => name).join(", "),
                        ],
                      ],
                    }
                  : tip(active)
              }
              {...active.at}
            />
          </>
        )}
      </Plot>
    </div>
  );
}
