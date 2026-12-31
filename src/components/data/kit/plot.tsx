"use client";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import type { useMarks } from "./core";
import { Glyph, Tip, type TipData } from "./core";
import type { Side } from "@/lib/data-scale";

export type Tick = { at: number; text: string; minor?: boolean };
type Marks = ReturnType<typeof useMarks>;

/** How close, in pixels, the pointer has to be to pick a mark. */
const REACH = 64;

/**
 * The mark nearest to the pointer. `flip` reads x from the top, y from the left. A
 * mark past the end of the axis has a column to itself: it says where it stands.
 */
export function nearest(
  e: PointerEvent<HTMLElement>,
  points: { id: string; x: number; y: number }[],
  flip = false,
) {
  const box = e.currentTarget.getBoundingClientRect();
  let best: string | null = null;
  let reach = REACH;
  for (const { id, x, y } of points) {
    const own =
      x > 100 &&
      e.currentTarget.querySelector(`[data-mark="${CSS.escape(id)}"]`)?.getBoundingClientRect();
    const distance = Math.hypot(
      (own ? own.left + own.width / 2 : box.left + ((flip ? y : x) / 100) * box.width) - e.clientX,
      box.top + ((flip ? x : 100 - y) / 100) * box.height - e.clientY,
    );
    if (distance < reach) {
      reach = distance;
      best = id;
    }
  }
  return best;
}

/**
 * A plot sized by CSS and drawn in percentages: it is laid out on the server,
 * follows its container without measuring it, and keeps its text as text.
 * The pointer picks the nearest mark, so nobody has to aim at a dot.
 */
export function Plot({
  marks,
  points,
  xTicks,
  yTicks,
  xLabel,
  yLabel,
  label,
  className = "",
  children,
}: {
  marks: Marks;
  points: { id: string; x: number; y: number }[];
  xTicks: Tick[];
  yTicks: Tick[];
  xLabel: string;
  yLabel: string;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={"dh-plot " + className}>
      <p className="dh-axis-name">↑ {yLabel}</p>
      <div
        {...marks.group}
        role="group"
        aria-label={label}
        className="dh-plot-box"
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" && !e.buttons) marks.setActive(nearest(e, points));
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") marks.setActive(nearest(e, points));
        }}
      >
        {yTicks.map((tick) => (
          <span
            key={tick.at}
            className="dh-tick-y"
            data-minor={tick.minor || undefined}
            style={{ "--at": tick.at } as CSSProperties}
          >
            {tick.text}
          </span>
        ))}
        {xTicks.map((tick) => (
          <span
            key={tick.at}
            className="dh-tick-x"
            data-minor={tick.minor || undefined}
            style={{ "--at": tick.at } as CSSProperties}
          >
            {tick.text}
          </span>
        ))}
        {children}
      </div>
      <p className="dh-axis-name" data-end>
        {xLabel} →
      </p>
    </div>
  );
}

/** Lines, areas and links, in the same percentages as the marks. */
export function Canvas({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      className="dh-canvas"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {children}
    </svg>
  );
}

/**
 * The two hairlines from a mark to its axes, with the reading at each end. A mark
 * that stands off the horizontal axis has nothing to read there.
 */
export function Crosshair({
  x,
  y,
  xText,
  yText,
}: {
  x: number;
  y: number;
  xText?: string;
  yText: string;
}) {
  return (
    <div
      aria-hidden
      className="dh-cross"
      data-beyond={x > 100 || undefined}
      style={{ "--x": x, "--y": y } as CSSProperties}
    >
      <i hidden={!xText} />
      <i />
      <b hidden={!xText}>{xText}</b>
      <b>{yText}</b>
    </div>
  );
}

export function Dot({
  marks,
  id,
  x,
  y,
  size,
  shape,
  tone,
  side,
  narrow,
  text,
  value,
  label,
  off,
  faded,
  picked,
  ring,
  tick,
}: {
  marks: Marks;
  id: string;
  x: number;
  y: number;
  /** Diameter in pixels, for bubbles. */
  size?: number;
  shape?: string;
  /** Focus, twin, or a lab: a tone of data.css. */
  tone?: string;
  /** Where the name goes, on a wide and on a narrow plot. */
  side?: Side;
  narrow?: Side;
  text: ReactNode;
  /** Its figure, when the name carries one. */
  value?: string;
  label: string;
  off?: boolean;
  faded?: boolean;
  picked?: boolean;
  /** The latest of its line: a halo sets it apart. */
  ring?: boolean;
  /** Stands on the day it was read: a small vertical tick says so. */
  tick?: boolean;
}) {
  return (
    <button
      {...marks.mark(id)}
      className="dh-dot"
      aria-label={label}
      aria-pressed={picked}
      disabled={off}
      data-tone={tone}
      data-off={off || undefined}
      data-faded={faded || undefined}
      data-active={marks.active === id || undefined}
      data-ring={ring || undefined}
      data-tick={tick || undefined}
      data-beyond={x > 100 || undefined}
      data-side={side ?? "none"}
      data-narrow={narrow ?? "none"}
      style={
        {
          "--x": x,
          "--y": y,
          ...(size && { "--wide": `${size}px` }),
        } as CSSProperties
      }
    >
      {size ? <i className="dh-bubble" /> : <Glyph shape={shape} />}
      {(side || narrow) && (
        <span>
          {text}
          {value && <b>{value}</b>}
        </span>
      )}
    </button>
  );
}

export function PlotTip({
  tip,
  x,
  y,
}: {
  tip: TipData;
  x: number;
  y: number;
}) {
  return <Tip tip={tip} x={x} y={y} />;
}
