"use client";
import { useState, type CSSProperties } from "react";
import { frame, project } from "@/lib/data-scale";
import { Glyph, Tip, describe, useMarks, type TipData } from "./core";
import { nearest } from "./plot";

export type PathModel = {
  id: string;
  name: string;
  shape: string;
  /** One published score per axis, null when the model was not measured. */
  cells: ({ id: string; v: number; text: string; tip: TipData } | null)[];
};

type Point = { id: string; x: number; y: number };

/** A smooth link between two axes, for upright axes or for lying ones. */
const bend = (a: Point, b: Point, flip: boolean) => {
  const mid = (a.x + b.x) / 2;
  return flip
    ? `M${a.y},${a.x}C${a.y},${mid} ${b.y},${mid} ${b.y},${b.x}`
    : `M${a.x},${100 - a.y}C${mid},${100 - a.y} ${mid},${100 - b.y} ${b.x},${100 - b.y}`;
};

/**
 * Parallel coordinates: one axis per test, each on its own scale, one path per
 * model. A dashed stretch jumps over a test the model has no score for. On a
 * narrow screen the axes lie down and the paths run from top to bottom.
 */
export function Paths({
  fr,
  label,
  axes,
  models,
  start,
}: {
  fr: boolean;
  label: string;
  axes: { key: string; label: string; sub: string }[];
  models: PathModel[];
  /** The two models drawn in colour at first. */
  start: [string, string];
}) {
  const [picked, setPicked] = useState<string[]>(start);
  const domains = axes.map((_, i) =>
    frame(
      models.flatMap((m) => m.cells[i]?.v ?? []),
      false,
      0.08,
    ),
  );
  const step = 100 / (axes.length - 1);
  const drawn = models.map((model) => ({
    model,
    points: model.cells.flatMap((cell, i) =>
      cell ? [{ id: cell.id, x: i * step, y: project(cell.v, domains[i]) }] : [],
    ),
  }));
  const points = drawn.flatMap((d) => d.points);
  const owner = (id: string | null) =>
    models.find((m) => m.cells.some((cell) => cell?.id === id));
  function toggle(id: string) {
    setPicked((now) =>
      now.includes(id)
        ? now.filter((other) => other !== id)
        : [...now.slice(0, 1), id],
    );
  }
  const marks = useMarks(
    points.map((p) => p.id),
    (id) => toggle(owner(id)!.id),
  );
  const over = owner(marks.active);
  const tone = (id: string) =>
    picked[0] === id ? "focus" : picked[1] === id ? "twin" : undefined;
  const lit = drawn.filter(
    ({ model }) => tone(model.id) || model.id === over?.id,
  );
  const active = points.find((p) => p.id === marks.active);
  // On every axis the highest lit score is written above, the lowest below.
  const shown = axes.map((_, i) =>
    lit
      .flatMap(({ model }) => model.cells[i] ?? [])
      .sort((a, b) => b.v - a.v),
  );
  const side = (axis: number, id: string) => {
    const at = shown[axis].findIndex((cell) => cell.id === id);
    return at === 0 ? "n" : at === shown[axis].length - 1 ? "s" : "e";
  };

  const lines = (flip: boolean) => (
    <svg
      aria-hidden
      className="dh-canvas"
      data-flip={flip || undefined}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {[drawn, lit].map((layer, k) =>
        layer.map(({ model, points: p }) => (
          <g
            key={k + model.id}
            data-tone={k ? tone(model.id) : undefined}
            data-lit={k || undefined}
          >
            {p.slice(1).map((b, i) => (
              <path
                key={b.id}
                d={bend(p[i], b, flip)}
                data-gap={b.x - p[i].x > step * 1.5 || undefined}
              />
            ))}
          </g>
        )),
      )}
    </svg>
  );

  return (
    <div className="dh-tool">
      <div
        className="dh-chips"
        role="group"
        aria-label={fr ? "Modèles à suivre" : "Models to follow"}
      >
        {models.map((m) => (
          <button
            key={m.id}
            type="button"
            className="dh-chip"
            data-tone={tone(m.id)}
            aria-pressed={picked.includes(m.id)}
            onClick={() => toggle(m.id)}
          >
            <Glyph shape={m.shape} />
            {m.name}
          </button>
        ))}
      </div>
      <div className="dh-paths">
        <div
          {...marks.group}
          role="group"
          aria-label={label}
          className="dh-paths-box"
          onPointerMove={(e) => {
            if (e.pointerType === "mouse")
              marks.setActive(nearest(e, points, FLIP(e.currentTarget)));
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse")
              marks.setActive(nearest(e, points, FLIP(e.currentTarget)));
          }}
        >
          {axes.map((axis, i) => {
            const cells = models.flatMap((m) => m.cells[i] ?? []);
            const by = [...cells].sort((a, b) => b.v - a.v);
            return (
              <div
                key={axis.key}
                className="dh-paths-axis"
                data-edge={i === 0 ? "start" : i === axes.length - 1 ? "end" : undefined}
                style={{ "--x": i * step } as CSSProperties}
              >
                <p>
                  <b>{axis.label}</b>
                  <small>{axis.sub}</small>
                </p>
                {[by[0], by[by.length - 1]].map((cell, k) => (
                  <span
                    key={k}
                    data-end={k ? "low" : "high"}
                    hidden={shown[i].some((lit) => lit.v === cell.v)}
                  >
                    {cell.text}
                  </span>
                ))}
              </div>
            );
          })}
          {lines(false)}
          {lines(true)}
          {drawn.map(({ model, points: p }) => {
            const on = tone(model.id) ?? (model.id === over?.id ? "over" : undefined);
            return p.map((point) => {
              const axis = model.cells.findIndex((c) => c?.id === point.id);
              const cell = model.cells[axis]!;
              return (
                <button
                  key={point.id}
                  {...marks.mark(point.id)}
                  className="dh-paths-mark"
                  aria-label={describe(cell.tip)}
                  aria-pressed={picked.includes(model.id)}
                  data-tone={on}
                  data-side={on && side(axis, cell.id)}
                  data-active={marks.active === point.id || undefined}
                  style={{ "--x": point.x, "--y": point.y } as CSSProperties}
                >
                  <Glyph shape={model.shape} />
                  {on && <span>{cell.text}</span>}
                </button>
              );
            });
          })}
          {active && over && (
            <div
              className="dh-paths-tip"
              data-h={active.x > 54 ? "left" : "right"}
              data-v={active.y > 50 ? "below" : "above"}
              data-low={active.x > 50 || undefined}
              style={{ "--x": active.x, "--y": active.y } as CSSProperties}
            >
              <Tip tip={over.cells.find((c) => c?.id === active.id)!.tip} />
            </div>
          )}
        </div>
      </div>
      <p className="dh-hint">
        {fr
          ? "Chaque axe a sa propre échelle, du plus bas au plus haut score publié. En pointillé, le tracé saute une épreuve sans score. Choisissez deux modèles pour les opposer."
          : "Each axis has its own scale, from the lowest to the highest published score. Where the path is dashed, it skips a test with no score. Pick two models to set them against each other."}
      </p>
    </div>
  );
}

/** Whether the style sheet has laid the axes down. */
const FLIP = (box: HTMLElement) =>
  getComputedStyle(box).getPropertyValue("--flip").trim() === "1";
