"use client";
import { useState } from "react";
import { placeLabels, project } from "@/lib/data-scale";
import {
  ScaleSwitch,
  Segments,
  describe,
  useGlide,
  useMarks,
  type TipData,
} from "./core";
import { Compare, togglePin } from "./Compare";
import { Crosshair, Dot, Plot, PlotTip } from "./plot";
import type { Scale } from "./Rows";

export type CloudPoint = {
  id: string;
  name: string;
  group: string;
  shape?: string;
  tone?: "focus" | "twin";
  /** Diameter of the bubble in pixels on a wide screen. */
  size: number;
  /** One published value per measure. */
  cells: { value: number; text: string }[];
  note?: string;
};
export type Measure = {
  key: string;
  label: string;
  /** Name of the axis, with its unit. */
  axis: string;
  /** One scale, or the log one then the linear one. */
  scales: Scale[];
};

/**
 * Bubbles against one fixed measure, the first. The reader picks what runs
 * along the other axis, and the bubbles travel to their new place.
 */
export function Cloud({
  fr,
  label,
  points,
  measures,
}: {
  fr: boolean;
  label: string;
  points: CloudPoint[];
  measures: Measure[];
}) {
  const [measure, setMeasure] = useState(1);
  const [log, setLog] = useState(true);
  const [pins, setPins] = useState<string[]>([]);
  const [rise, run] = [measures[0], measures[measure]];
  const x = run.scales[log ? 0 : run.scales.length - 1];
  const y = rise.scales[0];
  const at = new Map(
    points.map((p) => [
      p.id,
      {
        x: project(p.cells[measure].value, x.domain),
        y: project(p.cells[0].value, y.domain),
      },
    ]),
  );
  const order = [...points]
    .sort((a, b) => at.get(a.id)!.x - at.get(b.id)!.x)
    .map((p) => p.id);
  const marks = useMarks(order, (id) => setPins((now) => togglePin(now, id)));
  const glide = useGlide(points.flatMap((p) => Object.values(at.get(p.id)!)));
  const pos = (id: string) => {
    const i = points.findIndex((p) => p.id === id) * 2;
    return { x: glide[i], y: glide[i + 1] };
  };
  const names = points.map((p) => ({
    id: p.id,
    text: p.name,
    r: p.size / 2,
    ...at.get(p.id)!,
  }));
  const wide = placeLabels(names, { width: 940, height: 470 });
  const narrow = placeLabels(
    names.map((name) => ({ ...name, r: name.r * SHRINK })),
    { width: 250, height: 400, char: 6.3 },
  );
  const active = points.find((p) => p.id === marks.active);
  const tip = (p: CloudPoint): TipData => ({
    title: p.name,
    group: p.group,
    rows: measures.map((m, i) => [m.label, p.cells[i].text]),
    note: p.note,
  });

  return (
    <div className="dh-tool">
      <div className="dh-tool-bar">
        <Segments
          label={fr ? "Axe horizontal" : "Horizontal axis"}
          options={measures
            .slice(1)
            .map((m, i) => ({ key: String(i + 1), label: m.label }))}
          value={String(measure)}
          onChange={(key) => setMeasure(Number(key))}
        />
        {run.scales.length > 1 && (
          <ScaleSwitch fr={fr} log={log} onChange={setLog} />
        )}
      </div>
      <Plot
        className="dh-plot-tall dh-cloud"
        marks={marks}
        points={order.map((id) => ({ id, ...at.get(id)! }))}
        label={label}
        xLabel={run.axis}
        yLabel={rise.axis}
        xTicks={x.ticks}
        yTicks={y.ticks}
      >
        {points.map((p) => (
          <Dot
            key={p.id}
            marks={marks}
            id={p.id}
            {...pos(p.id)}
            size={p.size}
            tone={p.tone}
            side={wide[p.id]}
            narrow={narrow[p.id]}
            text={p.name}
            label={describe(tip(p))}
            picked={pins.includes(p.id)}
          />
        ))}
        {active && (
          <>
            <Crosshair
              {...pos(active.id)}
              xText={active.cells[measure].text}
              yText={active.cells[0].text}
            />
            <PlotTip tip={tip(active)} {...pos(active.id)} />
          </>
        )}
      </Plot>
      <Compare
        fr={fr}
        hint={
          fr
            ? "Cliquez sur une bulle pour l’épingler, puis sur une deuxième ou une troisième pour les comparer."
            : "Click a bubble to pin it, then a second or a third to compare them."
        }
        labels={measures.map((m) => m.label)}
        maxima={measures.map((_, i) =>
          Math.max(...points.map((p) => p.cells[i].value)),
        )}
        items={pins.map((id) => points.find((p) => p.id === id)!)}
        onRemove={(id) => setPins((now) => now.filter((pin) => pin !== id))}
      />
    </div>
  );
}

/** Bubbles are smaller on a phone, as set in the style sheet. */
const SHRINK = 0.6;
