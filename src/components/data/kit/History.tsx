"use client";
import { Fragment, useState, type CSSProperties } from "react";
import { dayOf } from "@/lib/data-axis";
import type { ExplorerRow } from "@/lib/data-explorer";
import { calendarDate, capture, noDay, price, type Currency } from "@/lib/data-format";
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
  /** First day of a current price: only the row of a past one holds its own. */
  since?: string;
  /** A landmark, named on the chart from the start. */
  landmark?: true;
  /** The start of its name, all a phone has room for. */
  short?: string;
};

/** The least room the names have, on a computer then on a phone. */
const WIDE = { width: 526, height: 430 };
const NARROW = { width: 226, height: 400, char: 6.3 };
/** Many marks share a height: a name may pass just under one, or just over. */
const CLOSE: { sides: Side[]; mark: number; slide: true } = {
  sides: [...SIDES, "ne", "sw"],
  mark: 4.5,
  slide: true,
};
/** Percent of the height a name takes at the end of its line. */
const LINE = 4.6;
/** Places a price without a day takes in turn past the axis, so that equal ones both show. */
const TURNS = [0.28, 0.72];
/** A height, counted from the top as a drawing does. */
const fromTop = (y: number) => +(100 - y).toFixed(2);

/**
 * Prices as they were published, day by day. Every point is a price, and so is
 * every corner of a line: it links the prices that set a new low for their
 * group, then closes on the lowest of today's. Models of one group sell at very
 * different prices, so a line through all of them would only show which came
 * out when. A price without a day is never given one: it stands past the end of
 * the axis, and a line that has to reach it there is dashed.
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
  /** `until`: where the axis stops. The room left is for the prices without a day. */
  time: Scale & { until: number };
}) {
  const [measure, setMeasure] = useState(0);
  const [log, setLog] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const { scales, axis } = measures[measure];
  const y = scales[log ? 0 : scales.length - 1];
  const { domain, until } = time;
  const both = ({ row }: HistoryPoint) => row.valueInput! + row.valueOutput!;
  // Day by day, then those without one, by price.
  const sorted = points
    .map((point) => ({ ...point, since: point.since ?? point.row.effectiveDate ?? "" }))
    .sort(
      (a, b) =>
        Number(!a.since) - Number(!b.since) || a.since.localeCompare(b.since) || both(a) - both(b),
    )
    .map(({ row, since, landmark, short }, i) => ({
      row,
      id: row.id,
      name: row.model,
      group: row.provider,
      x: since ? dayOf(since) : until + (domain.max - until) * TURNS[i % TURNS.length],
      day: since && calendarDate(since, fr),
      cells: measures.map(({ key }) => ({
        value: row[key]!,
        text: price(row[key]!, fr, { currency, min: 2, max: 3 }),
      })),
      landmark,
      short,
      current: row.kind === "api",
    }));
  const kept = (group: string) => !picked.length || picked.includes(group);
  /** The group in hand is orange, the one it is set against blue. */
  const tone = (group: string) => (["focus", "twin"] as const)[picked.indexOf(group)];

  const heights = sorted.map((p) => project(p.cells[measure].value, y.domain));
  const glide = useGlide(heights);
  const drawn = sorted.map((p, i) => {
    const x = project(p.x, domain);
    // Names are laid out for the end of the move.
    return { ...p, at: { x, y: glide[i] }, rest: { x, y: heights[i] } };
  });
  const end = Math.max(...drawn.map((p) => p.at.x));
  const edge = project(until, domain);
  const lines = groups.map(({ key, label: name, shape }) => {
    const cost = (p: (typeof drawn)[number]) => p.cells[measure].value;
    const own = drawn.filter((p) => p.group === key).sort((a, b) => a.x - b.x || cost(a) - cost(b));
    const lows = own.filter((p, i) => p.day && own.slice(0, i).every((q) => cost(p) < cost(q)));
    const [today] = own.filter((p) => p.current).sort((a, b) => cost(a) - cost(b));
    const path = today ? [...lows.filter((p) => p.x < today.x), today] : lows;
    return { key, name, shape, path, last: path[path.length - 1] };
  });
  const shown = lines.filter(({ key }) => kept(key));
  const ends = spread(shown.map(({ last }) => last.at.y), LINE);

  const order = sorted.filter((p) => kept(p.group)).map((p) => p.id);
  const marks = useMarks(order);
  // Alone on the chart, a group has room to name its models: landmarks first,
  // then the latest.
  const isNamed = ({ group, landmark }: (typeof drawn)[number]) =>
    kept(group) && (landmark || picked.length > 0);
  const named = drawn
    .filter(isNamed)
    .sort((a, b) => Number(b.landmark ?? false) - Number(a.landmark ?? false) || b.x - a.x)
    .map((p) => ({ id: p.id, ...p.rest, text: p.name, short: p.short, must: p.landmark, price: p.cells[measure].text }));
  // They keep clear of the lines, and of the marks that carry no name.
  const others = [
    ...shown.map(({ path, last }) => [...path.map((p) => p.rest), { x: end, y: last.rest.y }]),
    ...drawn.filter((p) => kept(p.group) && !isNamed(p)).map((p) => [p.rest]),
  ];
  const wide = placeLabels(
    named.map((p) => ({ ...p, text: `${p.text} ${p.price}` })),
    { ...WIDE, ...CLOSE, others },
  );
  // A phone keeps the name: the price is one tap away.
  const narrow = placeLabels(
    named.map((p) => ({ ...p, text: p.short ?? p.text })),
    { ...NARROW, ...CLOSE, others },
  );
  const tip = (p: (typeof sorted)[number]): TipData => {
    // A current price without a day says nothing about it.
    const day = p.day || (p.current ? "" : noDay(fr));
    const archived = capture(fr);
    const what = p.row.dateIsCapture
      ? archived[0].toUpperCase() + archived.slice(1)
      : fr
        ? "Date d’effet"
        : "Effective date";
    return {
      row: p.row,
      says: "note",
      rows: [
        ...(day ? [[what, day] as TipRow] : []),
        ...measures.map((m, i): TipRow => [m.label, p.cells[i].text]).reverse(),
      ],
    };
  };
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
        xLabel={fr ? "Date d’effet ou de capture" : "Effective or capture date"}
        yLabel={axis}
        xTicks={time.ticks}
        yTicks={y.ticks}
      >
        <Canvas>
          {lines.map(({ key, path, last }) => {
            const spot = ({ at }: typeof last) => `${at.x} ${fromTop(at.y)}`;
            const known = path.filter((p) => p.day);
            const line = {
              className: "dh-history-line",
              "data-tone": tone(key),
              "data-off": !kept(key) || undefined,
            };
            return (
              <Fragment key={key}>
                <path {...line} d={`M${known.map(spot).join("L")}${last.day ? "" : `M${spot(last)}`}H${end}`} />
                {!last.day && <path {...line} data-gap d={`M${known.slice(-1).map(spot)}L${spot(last)}`} />}
              </Fragment>
            );
          })}
          {shown.map(({ key, last }, i) => (
            <path
              key={key}
              className="dh-history-lead"
              d={`M${end} ${fromTop(last.at.y)}L100 ${fromTop(ends[i])}`}
            />
          ))}
        </Canvas>
        {edge < 100 && (
          <span className="dh-history-off" style={{ "--x": edge } as CSSProperties}>
            {fr ? "Sans date" : "No date"}
          </span>
        )}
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
            text={p.short ? <>{p.short}<i>{p.name.slice(p.short.length)}</i></> : p.name}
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
                            ? `${active.day ? "Même jour, même" : "Même"} prix en ${measures[measure].label.toLowerCase()}`
                            : `${active.day ? "Same day, same" : "Same"} ${measures[measure].label.toLowerCase()} price`,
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
