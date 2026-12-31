"use client";
import { useState, type CSSProperties } from "react";
import { project, type Domain } from "@/lib/data-scale";
import {
  Chips,
  Glyph,
  ScaleSwitch,
  Segments,
  Tip,
  describe,
  room,
  useMarks,
  wraps,
  type Legend,
  type TipData,
} from "./core";
import { Compare, togglePin, type Compared } from "./Compare";
import type { Tick } from "./plot";

export type Row = {
  id: string;
  name: string;
  sub?: string;
  /** Provider or family, for the filters and the marker. */
  group?: string;
  shape?: string;
  /** The value of the row, and where it comes from when it has a before. */
  v: number;
  text: string;
  w?: number;
  wText?: string;
  /** Bounds: a margin of error around the value, or the span itself. */
  lo?: number;
  hi?: number;
  tone?: "focus" | "twin" | "peer";
  tip: TipData;
  compare?: Compared["cells"];
};
export type Scale = { domain: Domain; ticks: Tick[] };
export type RowsView = {
  key: string;
  label: string;
  rows: Row[];
  /** One scale, or the log one then the linear one. */
  scales: Scale[];
  axis: string;
  /** Bars start from zero; points can live on a log scale. */
  mark: "bar" | "dot" | "span";
  legend?: { tone: "focus" | "twin" | "peer"; label: string }[];
  note?: string;
};

type Sort = { key: "given" | "v" | "w" | "name"; label: string };

/**
 * Rows on one shared axis: rankings, before and after, margins, spans. Rows
 * keep their place in the DOM and glide to their rank, so the eye can follow
 * one when the view, the sort or the filter changes.
 */
export function Rows({
  fr,
  label,
  views,
  tabs,
  filters,
  sorts,
  cast,
  compare,
}: {
  fr: boolean;
  label: string;
  views: RowsView[];
  /** What the views are: tests, prices, periods. */
  tabs?: string;
  filters?: Legend[];
  sorts?: Sort[];
  /** Extends the margin of the active row over all the others. */
  cast?: boolean;
  /** Turns on pinning, with the measures of the side by side panel. */
  compare?: { labels: string[]; maxima: number[] };
}) {
  const [viewKey, setView] = useState(views[0].key);
  const [log, setLog] = useState(true);
  const [groups, setGroups] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort["key"]>(sorts?.[0].key ?? "given");
  const [pins, setPins] = useState<string[]>([]);
  const view = views.find((v) => v.key === viewKey)!;
  const { domain, ticks } = view.scales[log ? 0 : view.scales.length - 1];
  const at = (v: number) => project(v, domain);

  const visible = view.rows.filter(
    (row) => !groups.length || groups.includes(row.group!),
  );
  if (sort !== "given")
    visible.sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name, "en", { numeric: true })
        : (b[sort] ?? 0) - (a[sort] ?? 0),
    );
  const order = visible.map((row) => row.id);
  const marks = useMarks(order, (id) => {
    if (compare) setPins((now) => togglePin(now, id));
  });
  // Side columns as wide as their longest text, the same in every view.
  const all = views.flatMap((v) => v.rows);
  const names = Math.max(
    room(all.map((row) => row.name)),
    room(all.map((row) => row.sub), 0.42),
    5,
  );
  const values = all.map((row) => (row.wText ? `${row.wText} > ` : "") + row.text);
  const columns = {
    "--name": `${Math.min(19, names + (all[0].shape ? 1.7 : 0.4)).toFixed(1)}rem`,
    "--value": `${room(values, 0.52).toFixed(1)}rem`,
  };
  // The last row looked at keeps its margin drawn, the first one to begin with.
  const [seen, setSeen] = useState(all[0].id);
  if (marks.active && marks.active !== seen) setSeen(marks.active);
  const beam = cast ? view.rows.find((row) => row.id === seen) : undefined;
  const known = new Map(all.map((row) => [row.id, row]));

  return (
    <div className="dh-tool">
      {(views.length > 1 || view.scales.length > 1 || sorts) && (
        <div className="dh-tool-bar">
          {views.length > 1 && (
            <Segments
              label={tabs ?? label}
              options={views}
              value={viewKey}
              onChange={setView}
            />
          )}
          {sorts && (
            <Segments
              label={fr ? "Trier par" : "Sort by"}
              options={sorts}
              value={sort}
              onChange={setSort}
            />
          )}
          {view.scales.length > 1 && (
            <ScaleSwitch fr={fr} log={log} onChange={setLog} />
          )}
        </div>
      )}
      {filters && (
        <Chips
          label={fr ? "Filtrer" : "Filter"}
          items={filters}
          value={groups}
          onChange={setGroups}
          reset={fr ? "Tout afficher" : "Show all"}
        />
      )}
      {view.legend && (
        <p className="dh-key">
          {view.legend.map((item) => (
            <span key={item.label} data-tone={item.tone}>
              {item.label}
            </span>
          ))}
        </p>
      )}
      <div
        className="dh-rows"
        data-mark-kind={view.mark}
        data-cast={cast || undefined}
        data-sub={view.rows.some((row) => row.sub) || undefined}
        data-long={wraps(view.rows.map((row) => row.name))}
        data-few={view.rows.length < 4 || undefined}
        style={{ "--n": visible.length, ...columns } as CSSProperties}
      >
        <div aria-hidden className="dh-rows-axis">
          <p>{view.axis}</p>
          <div className="dh-track">
            {ticks.map((tick) => (
              <span
                key={tick.at}
                data-minor={tick.minor || undefined}
                data-edge={tick.at < 6 ? "start" : tick.at > 94 ? "end" : undefined}
                style={{ "--at": tick.at } as CSSProperties}
              >
                {tick.text}
              </span>
            ))}
          </div>
        </div>
        <div {...marks.group} role="group" aria-label={label} className="dh-rows-list">
          <div aria-hidden className="dh-rows-grid">
            <div>
              {ticks.map((tick) => (
                <s key={tick.at} style={{ "--at": tick.at } as CSSProperties} />
              ))}
              {beam && (
                <i
                  className="dh-rows-cast"
                  style={
                    { "--lo": at(beam.lo!), "--hi": at(beam.hi!) } as CSSProperties
                  }
                />
              )}
            </div>
          </div>
          {view.rows.map((row) => {
            const i = order.indexOf(row.id);
            const v = at(row.v);
            const w = row.w === undefined ? undefined : at(row.w);
            const style = {
              "--i": Math.max(0, i),
              "--v": v,
              "--w": w,
              "--lo": row.lo === undefined ? Math.min(v, w ?? v) : at(row.lo),
              "--hi": row.hi === undefined ? Math.max(v, w ?? v) : at(row.hi),
            } as CSSProperties;
            const active = marks.active === row.id;
            return (
              <div
                key={row.id}
                className="dh-row"
                data-off={i < 0 || undefined}
                data-active={active || undefined}
                data-tone={row.tone ?? "focus"}
                data-up={(i > visible.length - 4 && i > 2) || undefined}
                style={style}
              >
                <button
                  {...marks.mark(row.id)}
                  disabled={i < 0}
                  aria-pressed={compare ? pins.includes(row.id) : undefined}
                  aria-label={describe(row.tip)}
                />
                <p>
                  {row.shape && <Glyph shape={row.shape} />}
                  <span>
                    {row.name}
                    {row.sub && <small>{row.sub}</small>}
                  </span>
                </p>
                <div aria-hidden className="dh-track">
                  {view.mark === "bar" ? (
                    <i className="dh-bar" />
                  ) : (
                    <>
                      {(row.w !== undefined || row.lo !== undefined) && (
                        <i
                          className="dh-stem"
                          data-margin={
                            (row.w === undefined && view.mark === "dot") || undefined
                          }
                        />
                      )}
                      {row.w !== undefined && <i className="dh-start" />}
                      {view.mark === "dot" && <i className="dh-end" />}
                    </>
                  )}
                </div>
                <p className="dh-value">
                  {row.wText && (
                    <>
                      {row.wText} <span aria-hidden>→</span>{" "}
                    </>
                  )}
                  <b>{row.text}</b>
                </p>
                {active && <Tip tip={row.tip} />}
              </div>
            );
          })}
        </div>
      </div>
      {view.note && <p className="dh-hint">{view.note}</p>}
      {compare && (
        <Compare
          fr={fr}
          labels={compare.labels}
          maxima={compare.maxima}
          hint={
            fr
              ? "Cliquez sur une ligne pour l’épingler, puis sur une deuxième ou une troisième pour les comparer."
              : "Click a row to pin it, then a second or a third to compare them."
          }
          items={pins
            .map((id) => known.get(id)!)
            .map((row) => ({
              id: row.id,
              name: row.name,
              group: row.group ?? "",
              shape: row.shape,
              cells: row.compare!,
            }))}
          onRemove={(id) => setPins((now) => now.filter((pin) => pin !== id))}
        />
      )}
    </div>
  );
}
