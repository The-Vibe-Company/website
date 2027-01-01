"use client";
import { useState, type CSSProperties, type Dispatch, type SetStateAction } from "react";
import { dayOf } from "@/lib/data-axis";
import type { ExplorerRow } from "@/lib/data-explorer";
import {
  calendarDate,
  capture,
  dayWords,
  isReading,
  noDay,
  price,
  type Currency,
} from "@/lib/data-format";
import { SIDES, placeLabels, project, spread, type Side } from "@/lib/data-scale";
import { lows } from "@/lib/data-viz";
import type { Measure } from "./Cloud";
import {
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
  /**
   * The list price of a row whose own price is flagged as promotional. It is the one drawn,
   * the other is written under it, and the row never counts as a lowest price.
   */
  list?: Pick<ExplorerRow, "valueInput" | "valueOutput">;
  /** Its generation, by its full name. */
  of: string;
  /**
   * The day that ranks its model among those of its provider: the last one is the latest. It
   * may be no more than the day a price was read or its page archived, so it is never written
   * as a release.
   */
  rankDay?: string;
  /** A landmark, named among the raw prices from the start. */
  landmark?: true;
  /** The part of its name a phone has room for. */
  short?: string;
};

export type HistoryGroup = Legend & {
  /** The colour of the provider, on its line, its marks and its filters. */
  tone: string;
  /** Oldest first. A narrow screen leaves `lead` out of the name. */
  generations: { lead: string; name: string }[];
};

/** The least room the names have on a computer, and how wide the plot gets there. */
const WIDE = { width: 413, wider: 670, height: 430, char: 6.9 };
/**
 * The same on a phone, a layout that a tablet shares. Lines run closer there, so a name
 * stands a few pixels further from them and from its mark, and never as near to another
 * mark as to its own.
 */
const NARROW = { width: 120, wider: 550, height: 500, char: 5.8, line: 13, air: 4, clear: 4, mark: 9 };
/** Room of the ring around a last model, from its centre: on a computer then on a phone. */
const RING = [13, 10];
/** Many marks share a height: a name may pass just under one, or just over. */
const CLOSE: { sides: Side[]; mark: number; slide: true } = {
  sides: [...SIDES, "ne", "sw"],
  mark: 4.5,
  slide: true,
};
/** Half the room of a mark that stays in the background, in pixels. */
const FAINT = 3;
/**
 * Half the height names leave to the tick on a price that stands on the day it was read, in
 * pixels: 14 as drawn, and 2 more since a line is sampled short of its ends.
 */
const TICK = 16;
/**
 * Percent of the height a label takes past the axis, then where the lowest one stands,
 * for all of it to stay above the axis: with its second line, else without.
 */
const TALL = { gap: 9, floor: 7 };
const SHORT = { gap: 8, floor: 6 };
/**
 * What the line of a promotional price adds to its label, in the same percent: less when the
 * labels are many, so that it does not cost the others their second line.
 */
const PROMO = { most: 4.2, least: 3 };
const promos = (labels: { promo: boolean }[]) => labels.filter(({ promo }) => promo).length;
/** Whether these labels stand one under the other. */
const fit = (labels: { promo: boolean }[], { gap, floor }: typeof TALL) =>
  labels.length * gap + promos(labels) * PROMO.least <= 100 - floor;
/** The longest second line that holds beside the column of those without a day. */
const SECOND = 36;
/** Places prices without a day take in turn in their column, so that equal ones both show. */
const TURNS = [28, 72];
/** A height, counted from the top as a drawing does. */
const fromTop = (y: number) => +(100 - y).toFixed(2);
/** A line of steps, in points: level until the day a lower price comes. */
const stairs = (path: { x: number; y: number }[]) =>
  path.length
    ? [...path.flatMap((p, i) => (i ? [{ x: p.x, y: path[i - 1].y }, p] : [p])), { x: 100, y: path.at(-1)!.y }]
    : [];
/**
 * The latest model of some prices, given day by day: the last one by the day that ranks it.
 * Several on one day leave it to the last price.
 */
const newest = <T extends { rankDay: string }>(prices: T[]) =>
  prices.reduce<T | undefined>((last, p) => (last && p.rankDay < last.rankDay ? last : p), undefined);
/**
 * The name at the end of a line: what it says in brackets is in the table and the tooltip.
 * A beta says so there too: its price may not last.
 */
const plain = (name: string) => name.replace(/ \((?!beta\)).*\)$/, "");
/** What a phone keeps of it: a long one goes without its brand, which the colour tells. */
const onPhone = (name: string, short?: string) => {
  const own = plain(name);
  return short ?? (own.length > 9 ? own.replace(/^(gpt-|deepseek-|minimax-|moonshot-|\S+ )/i, "") : own);
};

/** A name whole, and the part of it that a phone keeps: it hides what is in <i>. */
function Cut({ name, to }: { name: string; to: string }) {
  const at = name.indexOf(to);
  const [before, after] = [name.slice(0, at), name.slice(at + to.length)];
  return (
    <>
      {before && <i>{before}</i>}
      {to}
      {after && <i>{after}</i>}
    </>
  );
}

/** Lets go of these generations when they are all picked, else picks the ones that miss. */
export const toggled = (now: string[], names: string[]) =>
  names.every((name) => now.includes(name))
    ? now.filter((name) => !names.includes(name))
    : [...new Set([...now, ...names])];

/** Every generation by provider: the filter of the chart, and its legend. */
function Picks({
  fr,
  groups,
  value,
  onChange,
}: {
  fr: boolean;
  groups: HistoryGroup[];
  value: string[];
  onChange: Dispatch<SetStateAction<string[]>>;
}) {
  const toggle = (names: string[]) => onChange((now) => toggled(now, names));
  return (
    <div
      className="dh-picks"
      role="group"
      aria-label={fr ? "Fournisseurs et générations" : "Providers and generations"}
    >
      <div className="dh-picks-head">
        <p>{fr ? "Générations" : "Generations"}</p>
        <button type="button" aria-pressed={!value.length} onClick={() => onChange([])}>
          {fr ? "Tout afficher" : "Show all"}
        </button>
      </div>
      <div className="dh-picks-rows">
        {groups.map(({ key, label, shape, tone, count, generations }) => {
          const names = generations.map(({ lead, name }) => lead + name);
          const on = names.filter((name) => value.includes(name)).length;
          return (
            <div key={key} role="group" aria-label={label} data-tone={tone} data-off={(value.length > 0 && !on) || undefined}>
              <button
                type="button"
                aria-pressed={on === names.length || (on > 0 && "mixed")}
                onClick={() => toggle(names)}
              >
                <Glyph shape={shape} />
                <span>
                  {label.replace(/ AI$/, "")}
                  {/ AI$/.test(label) && <i> AI</i>}
                </span>
                <small>{count}</small>
              </button>
              <p>
                {generations.map(({ lead, name }) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={value.includes(lead + name)}
                    onClick={() => toggle([lead + name])}
                  >
                    {lead && <i>{lead}</i>}
                    {name}
                  </button>
                ))}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Prices as they were published, day by day. Every mark is a price, and so is
 * every corner of a line. From the start the line of a provider is its lowest price
 * to date: level, then one step down the day it publishes a lower one. Among the raw
 * prices it links the first known price of each generation, the dearest when they
 * share a day, then stops at the latest model.
 * That one is the last by its `rankDay`, not by the day of its price: either way it is
 * ringed, and past the end of the axis stand its price and its name, on an outline if it is
 * a past one.
 * The lowest price to date comes under them, for as long as every label has the room.
 * A promotional price never makes one: its model stands at its list price, and the
 * promotional one is written under it, as such.
 * A current price stands on the day it took effect. Known only from the day it was read,
 * which may come later, it wears a small vertical tick, and its tooltip says so.
 * A price without a day is never given one: it stands in a column of its own,
 * further on, where no line goes.
 */
export function History({
  fr,
  label,
  points,
  groups,
  currency,
  measures,
  time,
  start = [],
  raw: rawFirst = false,
}: {
  fr: boolean;
  label: string;
  points: HistoryPoint[];
  groups: HistoryGroup[];
  currency: Currency;
  /** Each one goes by the price of the row it reads. */
  measures: (Measure & { key: "valueInput" | "valueOutput" })[];
  time: Scale;
  /** Generations picked from the start: none, and they all show. */
  start?: string[];
  /** Opens on the raw prices, not on the lowest one to date. */
  raw?: boolean;
}) {
  const [raw, setRaw] = useState(rawFirst);
  const [measure, setMeasure] = useState(0);
  const [log, setLog] = useState(true);
  const [picked, setPicked] = useState(start);
  const { scales, axis } = measures[measure];
  const y = scales[log ? 0 : scales.length - 1];
  const both = ({ row, list = row }: HistoryPoint) => list.valueInput! + list.valueOutput!;
  const amount = (value: number) => price(value, fr, { currency, min: 2, max: 3 });
  // Day by day, then those without one, by price.
  const sorted = points
    .map((point) => ({ ...point, since: point.row.effectiveDate ?? "" }))
    .sort(
      (a, b) =>
        Number(!a.since) - Number(!b.since) || a.since.localeCompare(b.since) || both(a) - both(b),
    )
    .map(({ row, list = row, of, rankDay = "", since, landmark, short }, i) => ({
      row,
      of,
      rankDay,
      id: row.id,
      name: row.model,
      group: groups.find(({ key }) => key === row.provider)!,
      // From 100 on, the column of those without a day.
      x: since ? project(dayOf(since), time.domain) : 100 + TURNS[i % TURNS.length],
      day: since && calendarDate(since, fr),
      cells: measures.map(({ key }) => ({
        value: list[key]!,
        text: amount(list[key]!),
        // What the row sells for, when that is a promotion.
        promo: amount(row[key]!),
      })),
      promo: list !== row,
      landmark,
      short,
      current: row.kind === "api",
      read: isReading(row),
    }));
  const all = !picked.length;
  const kept = ({ of }: { of: string }) => all || picked.includes(of);

  const heights = sorted.map((p) => project(p.cells[measure].value, y.domain));
  const glide = useGlide(heights);
  // Names are laid out for the end of the move.
  const drawn = sorted.map((p, i) => ({ ...p, at: { x: p.x, y: glide[i] }, rest: { x: p.x, y: heights[i] } }));
  type Mark = (typeof drawn)[number];

  const floor = (own: Mark[]) =>
    lows(own.filter(({ promo }) => !promo), ({ x }) => x, ({ cells }) => cells[measure].value);
  const lines = groups.flatMap((group) => {
    // Its own prices alone, day after day: a line never turns back.
    const own = drawn.filter((p) => p.group === group && p.day);
    const latest = newest(own);
    if (!latest) return [];
    const still = own.filter(kept);
    const last = newest(still);
    if (!raw) return [{ ...group, path: floor(own), shown: floor(still), last }];
    // Up to the latest model, one corner a day: sorted by price, the last one, the dearest,
    // takes its place.
    const debuts = own.filter((p) => p.x <= latest.x && own.find(({ of }) => of === p.of)!.x === p.x);
    const path = [...new Map([...debuts, latest].map((p) => [p.x, p])).values()];
    return [{ ...group, path, shown: path.filter(kept), last }];
  });
  const corners = new Set(lines.flatMap(({ shown }) => shown));
  // What to name first on the plot: the landmarks, or the lowest price of each line.
  const milestones = new Set(
    raw ? drawn.filter((p) => p.landmark) : lines.flatMap(({ shown }) => shown.at(-1) ?? []),
  );
  // The latest model of each provider, whatever its line does. Its price is written at
  // its height, or as near as the others let it be, with the ones that have no day once
  // picked.
  const tags = lines.flatMap(({ last }) => last ?? []);
  const loose = all ? [] : drawn.filter((p) => !p.day && kept(p));
  const read = fit([...tags, ...loose], SHORT) ? [...tags, ...loose] : tags;
  const room = fit(read, TALL) ? TALL : SHORT;
  const left = (100 - room.floor - read.length * room.gap) / promos(read);
  const ends = spread(
    read.map(({ at }) => at.y),
    room.gap,
    room.floor,
    100,
    read.map(({ promo }) => (promo ? Math.min(PROMO.most, left) : 0)),
  );
  /** The lowest price of its line, under it, and the model that set it when it is another. */
  const second = (p: Mark) => {
    const low = !raw && room === TALL && lines.find(({ last }) => last === p)?.shown.at(-1);
    if (!low) return null;
    const [lead, least] = [fr ? "Plus bas : " : "Lowest: ", low.cells[measure].text];
    const by = low === p ? "" : `, ${plain(low.name)}`;
    return { lead, least, by: (lead + least + by).length > SECOND ? "" : by };
  };

  const order = sorted.filter(kept).map((p) => p.id);
  const marks = useMarks(order);
  // Picked, a generation has room to name its models: those above, the corners of its
  // line, then the latest ones.
  const isNamed = (p: Mark) =>
    kept(p) &&
    Boolean(p.day) &&
    !tags.includes(p) &&
    (!all || milestones.has(p) || (!raw && corners.has(p)));
  const rank = (p: Mark) => (milestones.has(p) ? 2 : Number(corners.has(p)));
  const named = drawn
    .filter(isNamed)
    .sort((a, b) => rank(b) - rank(a) || b.x - a.x)
    .map((p) => ({ id: p.id, ...p.rest, text: p.name, short: p.short, price: p.cells[measure].text }));
  // From the start only these and the corners of the lines stand out.
  const isFaint = (p: Mark) => all && !corners.has(p) && !milestones.has(p) && !tags.includes(p);
  // Names keep clear of the lines, of the rings, of the ticks, and of the marks that
  // carry none.
  const others = (ring: number, height: number) => [
    ...lines.flatMap(({ shown, last }) => [
      raw ? shown.map(({ rest }) => rest) : stairs(shown.map(({ rest }) => rest)),
      ...(last ? [[last.rest, { x: 100, y: last.rest.y }], [{ ...last.rest, r: ring }]] : []),
    ]),
    ...drawn
      .filter((p) => p.read && kept(p))
      .map(({ rest: { x, y } }) => [-1, 1].map((end) => ({ x, y: y + (end * 100 * TICK) / height }))),
    ...drawn
      .filter((p) => p.day && kept(p) && !isNamed(p))
      .map((p) => [{ ...p.rest, ...(isFaint(p) && { r: FAINT }) }]),
  ];
  const wide = placeLabels(
    named.map((p) => ({ ...p, text: `${p.text} ${p.price}` })),
    { ...WIDE, ...CLOSE, others: others(RING[0], WIDE.height) },
  );
  // A phone keeps the name: the price is one tap away. The wide letters of a short one,
  // as in "M4", count for one more.
  const narrow = placeLabels(
    named.map((p) => {
      const text = onPhone(p.text, p.short);
      return { ...p, text: text.length < 7 ? `${text} ` : text };
    }),
    { ...CLOSE, ...NARROW, others: others(RING[1], NARROW.height) },
  );
  // Without their prices, two steps of one model would read the same: it is named once.
  const said = new Set<string>();
  for (const { id, text, short } of named) {
    if (!narrow[id]) continue;
    const name = onPhone(text, short);
    if (said.has(name)) delete narrow[id];
    said.add(name);
  }
  const tip = (p: (typeof sorted)[number]): TipData => {
    // A current price says what its day is, and nothing when it has none.
    const day = p.current ? dayWords(p.row, fr) : p.day || noDay(fr);
    const archived = capture(fr);
    const what = p.current
      ? "Date"
      : p.row.dateIsCapture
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
        ...(p.promo
          ? [
              [
                fr ? "Tarif promotionnel (entrée / sortie)" : "Promotional price (input / output)",
                [p.row.valueInput!, p.row.valueOutput!].map(amount).join("\u00a0/\u00a0"),
              ] as TipRow,
            ]
          : []),
      ],
    };
  };
  const active = drawn.find((p) => p.id === marks.active);
  // Marks that share a spot hide each other: the reading names them all.
  const twins = drawn.filter(
    (p) =>
      active &&
      p.id !== active.id &&
      kept(p) &&
      p.x === active.x &&
      p.cells[measure].value === active.cells[measure].value,
  );
  const spot = ({ at }: Mark) => `${at.x} ${fromTop(at.y)}`;
  const steps = (path: Mark[]) =>
    path.map((p, i) => (i ? `H${p.at.x}V${fromTop(p.at.y)}` : `M${spot(p)}`)).join("") + "H100";

  return (
    <div className="dh-tool dh-history" data-picked={!all || undefined}>
      <div className="dh-tool-bar">
        <Segments
          label={fr ? "Tracé des lignes" : "Lines"}
          options={[
            { key: "lowest", label: fr ? "Prix le plus bas à date" : "Lowest price to date" },
            { key: "raw", label: fr ? "Prix bruts" : "Raw prices" },
          ]}
          value={raw ? "raw" : "lowest"}
          onChange={(key) => setRaw(key === "raw")}
        />
        <Segments
          label={fr ? "Sens" : "Direction"}
          options={measures.map((m, i) => ({ key: String(i), label: m.label }))}
          value={String(measure)}
          onChange={(key) => setMeasure(Number(key))}
        />
        <ScaleSwitch fr={fr} log={log} onChange={setLog} />
      </div>
      <Picks fr={fr} groups={groups} value={picked} onChange={setPicked} />
      <Plot
        className="dh-plot-tall"
        marks={marks}
        points={drawn.filter(kept).map((p) => ({ id: p.id, ...p.at }))}
        label={label}
        xLabel={fr ? "Date d’effet, de capture ou de relevé" : "Effective, capture or reading date"}
        yLabel={axis}
        xTicks={time.ticks}
        yTicks={y.ticks}
      >
        <Canvas>
          {/* What is not picked stays as a hairline: the course of the provider. */}
          {!all &&
            lines.map(({ key, tone, path }) => (
              <path
                key={key}
                data-tone={tone}
                data-back
                d={raw ? `M${path.map(spot).join("L")}H100` : steps(path)}
              />
            ))}
          {lines.map(({ key, tone, path, shown }) =>
            shown.length ? (
              <path
                key={key + " picked"}
                data-tone={tone}
                d={
                  raw
                    ? path.map((p, i) => (kept(p) ? (i && kept(path[i - 1]) ? "L" : "M") + spot(p) : "")).join("")
                    : steps(shown)
                }
              />
            ) : null,
          )}
          {/* From the latest model to its label: a line of its own on the steps, dotted. */}
          {tags.map((p) => (
            <path
              key={p.id}
              data-tone={p.group.tone}
              data-tie={!raw || !p.current || undefined}
              d={`M${spot(p)}H100`}
            />
          ))}
        </Canvas>
        <div aria-hidden className="dh-history-leads">
          <Canvas>
            {tags.map(({ id, at, group, current }, i) => {
              const [from, to] = [fromTop(at.y), fromTop(ends[i])];
              return (
                <path
                  key={id}
                  data-tone={group.tone}
                  data-tie={!current || undefined}
                  d={`M0 ${from}C50 ${from} 50 ${to} 100 ${to}`}
                />
              );
            })}
          </Canvas>
        </div>
        {drawn.some((p) => !p.day) && (
          <div className="dh-history-off">
            <span>{fr ? "Sans date" : "No date"}</span>
            {loose.length > 0 && (
              <Canvas>
                {read.map(({ id, day, at, group }, i) =>
                  day ? null : (
                    <path key={id} data-tone={group.tone} d={`M0 ${fromTop(ends[i])}L${at.x - 100} ${fromTop(at.y)}`} />
                  ),
                )}
              </Canvas>
            )}
          </div>
        )}
        {drawn.map((p) => (
          <Dot
            key={p.id}
            marks={marks}
            id={p.id}
            {...p.at}
            shape={p.group.shape}
            tone={p.group.tone}
            side={wide[p.id]}
            narrow={narrow[p.id]}
            text={<Cut name={p.name} to={onPhone(p.name, p.short)} />}
            value={p.cells[measure].text}
            label={describe(tip(p))}
            ring={tags.includes(p)}
            tick={p.read}
            faded={isFaint(p)}
            off={!kept(p)}
          />
        ))}
        {read.map((p, i) => {
          const low = second(p);
          return (
            <span
              key={p.id}
              aria-hidden
              className="dh-history-end"
              data-tone={p.group.tone}
              data-past={(p.day && !p.current) || undefined}
              data-loose={!p.day || undefined}
              style={{ "--y": ends[i] } as CSSProperties}
            >
              <b>
                <Glyph shape={p.group.shape} />
                {p.cells[measure].text}
              </b>
              <span>
                <Cut name={plain(p.name)} to={onPhone(p.name)} />
              </span>
              {p.promo && (
                <small data-promo>
                  <i>{fr ? "Promotionnel : " : "Promotional: "}</i>
                  <em>Promo </em>
                  {p.cells[measure].promo}
                </small>
              )}
              {low && (
                <small>
                  <i>{low.lead}</i>
                  <em>Min. </em>
                  {low.least}
                  {low.by && <i>{low.by}</i>}
                </small>
              )}
            </span>
          );
        })}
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
      <p className="dh-key dh-history-key">
        <span data-sign="ring">
          {fr
            ? `Dernier modèle du fournisseur${all ? "" : " parmi ceux choisis"}, par date de sortie, sinon d’effet, sinon de capture ou de relevé`
            : `Latest model of the provider${all ? "" : " among those picked"}, by release date, else effective date, else capture or reading date`}
        </span>
        {drawn.some((p) => p.read) && (
          <span data-sign="tick">
            {fr
              ? "Prix actuel, placé au jour de son relevé"
              : "Current price, set on the day it was read"}
          </span>
        )}
      </p>
    </div>
  );
}
