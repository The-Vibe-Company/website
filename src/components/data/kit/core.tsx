"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { ExplorerRow } from "@/lib/data-explorer";
import { Glyph } from "./Glyph";

export { Glyph };
export type { Shape } from "./Glyph";

/** One line of a tooltip: what is measured, and the figure as published. */
export type TipRow = [label: string, value: string];
export type TipData =
  | { title: string; group?: string; rows: TipRow[]; note?: string }
  /** In the words of a row the tables hold too: the page then carries them once. */
  | { row: ExplorerRow; says: "label" | "note"; rows: TipRow[] };

const words = (tip: TipData) =>
  "row" in tip
    ? {
        title: tip.row.model,
        group: tip.row.provider,
        rows: tip.rows,
        note: tip.row[tip.says],
      }
    : tip;

export function describe(tip: TipData) {
  const { title, group, rows, note } = words(tip);
  return [
    group ? `${title} (${group})` : title,
    ...rows.map(([label, value]) => `${label}: ${value}`),
    ...(note ? [note] : []),
  ].join(", ");
}

/**
 * Shared behaviour of every chart: one tab stop, arrow keys to walk from mark
 * to mark in reading order, Escape to dismiss, hover on a mouse, tap on a
 * touch screen. `order` is the visual order of the marks.
 */
export function useMarks(order: string[], onPick?: (id: string) => void) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [stop, setStop] = useState(order[0]);
  const current = order.includes(stop) ? stop : order[0];
  const shown = active && order.includes(active) ? active : null;

  // A tooltip that would run off the screen, or under the bars at the top of
  // it, moves to the other side of its mark. It never covers its mark either.
  useLayoutEffect(() => {
    const find = (selector: string) =>
      root.current?.querySelector<HTMLElement>(selector);
    const tip = find(".dh-tip");
    const mark = shown && find(`[data-mark="${CSS.escape(shown)}"]`);
    if (!tip || !mark) return;
    tip.style.translate = "";
    const [t, m] = [tip.getBoundingClientRect(), mark.getBoundingClientRect()];
    const bars = parseFloat(getComputedStyle(mark).scrollMarginTop);
    const up = m.top - 8 - t.bottom;
    const down = m.bottom + 8 - t.top;
    const covers =
      t.left < m.right && t.right > m.left && t.top < m.bottom && t.bottom > m.top;
    const by =
      t.bottom > innerHeight && t.top + up > bars
        ? up
        : t.top < bars && t.bottom + down < innerHeight
          ? down
          : covers && (t.top < m.top ? up : down);
    if (by) tip.style.translate = `0 ${by}px`;
  }, [shown]);

  const focus = useCallback((id: string | undefined) => {
    if (!id) return;
    root.current
      ?.querySelector<HTMLElement>(`[data-mark="${CSS.escape(id)}"]`)
      ?.focus();
  }, []);

  return {
    active: shown,
    setActive,
    group: {
      ref: root,
      onPointerLeave: (e: PointerEvent) => {
        if (e.pointerType === "mouse") setActive(null);
      },
      onKeyDown: (e: KeyboardEvent) => {
        const mark = (e.target as HTMLElement).dataset?.mark;
        if (!mark) return;
        const at = order.indexOf(mark);
        const next = {
          ArrowRight: at + 1,
          ArrowDown: at + 1,
          ArrowLeft: at - 1,
          ArrowUp: at - 1,
          Home: 0,
          End: order.length - 1,
        }[e.key];
        if (e.key === "Escape") setActive(null);
        if (next === undefined) return;
        e.preventDefault();
        focus(order[Math.max(0, Math.min(order.length - 1, next))]);
      },
    },
    mark: (id: string) => ({
      type: "button" as const,
      "data-mark": id,
      tabIndex: id === current ? 0 : -1,
      onPointerEnter: (e: PointerEvent) => {
        if (e.pointerType === "mouse") setActive(id);
      },
      onFocus: () => {
        setStop(id);
        setActive(id);
      },
      onBlur: () => setActive((now) => (now === id ? null : now)),
      onClick: () => {
        setActive(id);
        onPick?.(id);
      },
    }),
  };
}

export function Tip({
  tip,
  x,
  y,
  children,
}: {
  tip: TipData;
  /** Position of the mark in the plot, in percent from the bottom left. */
  x?: number;
  y?: number;
  children?: ReactNode;
}) {
  const plotted = x !== undefined && y !== undefined;
  const { title, group, rows, note } = words(tip);
  return (
    <div
      className="dh-tip"
      aria-hidden
      data-h={plotted ? (x > 54 ? "left" : "right") : undefined}
      data-v={plotted ? (y > 50 ? "below" : "above") : undefined}
      data-beyond={(plotted && x > 100) || undefined}
      style={
        plotted ? ({ "--x": x, "--y": y } as CSSProperties) : undefined
      }
    >
      <p className="dh-tip-title">{title}</p>
      {group && <p className="dh-tip-group">{group}</p>}
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="dh-tip-note">{note}</p>}
      {children}
    </div>
  );
}

/** Tabs of a chart: metric, scale, period. */
export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
  end,
}: {
  label: string;
  options: { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
  /** Sits at the end of its toolbar, even alone. */
  end?: boolean;
}) {
  return (
    <div
      className="dh-seg"
      role="group"
      aria-label={label}
      data-end={end || undefined}
    >
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          aria-pressed={option.key === value}
          onClick={() => onChange(option.key)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function ScaleSwitch({
  fr,
  log,
  onChange,
}: {
  fr: boolean;
  log: boolean;
  onChange: (log: boolean) => void;
}) {
  return (
    <Segments
      end
      label={fr ? "Échelle" : "Scale"}
      options={[
        { key: "log", label: "Log" },
        { key: "linear", label: fr ? "Linéaire" : "Linear" },
      ]}
      value={log ? "log" : "linear"}
      onChange={(key) => onChange(key === "log")}
    />
  );
}

/** Width of a column that holds these texts on one line, in rem. */
export const room = (texts: (string | undefined)[], rem = 0.5) =>
  rem * Math.max(...texts.map((text) => text?.length ?? 0));

/** Whether some of these names need a second line on a phone. */
export const wraps = (names: string[]) =>
  names.some((name) => name.length > 25) || undefined;

export type Legend = { key: string; label: string; shape?: string; count?: number };

/**
 * A legend that filters: pressing a name brings it forward, pressing it again
 * lets it go. Nothing pressed means everything shows.
 */
export function Chips({
  label,
  items,
  value,
  onChange,
  reset,
}: {
  label: string;
  items: Legend[];
  value: string[];
  onChange: (value: string[]) => void;
  reset: string;
}) {
  return (
    <div className="dh-chips" role="group" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className="dh-chip"
          aria-pressed={value.includes(item.key)}
          onClick={() =>
            onChange(
              value.includes(item.key)
                ? value.filter((key) => key !== item.key)
                : [...value, item.key],
            )
          }
        >
          {item.shape && <Glyph shape={item.shape} />}
          {item.label}
          {item.count !== undefined && <small>{item.count}</small>}
        </button>
      ))}
      {value.length > 0 && (
        <button
          type="button"
          className="dh-chip dh-chip-reset"
          onClick={() => onChange([])}
        >
          {reset} ×
        </button>
      )}
    </div>
  );
}

/**
 * Eases a set of numbers towards their new value, so marks, lines and labels
 * all glide together when a control changes the view. Jumps straight there
 * when the reader asked for less motion.
 */
export function useGlide(target: number[], duration = 520) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  const key = target.join();
  useEffect(() => {
    const to = key.split(",").map(Number);
    const start = from.current;
    const same = start.length === to.length;
    if (same && start.every((v, i) => v === to[i])) return;
    const jump =
      !same || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = jump ? 1 : Math.min(1, Math.max(0, now - began) / duration);
      const ease = 1 - Math.pow(1 - t, 4);
      const next =
        t === 1 ? to : to.map((v, i) => start[i] + (v - start[i]) * ease);
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [key, duration]);
  return shown.length === target.length ? shown : target;
}

/** Slider with its reading, drawn as an instrument control. */
export function Dial({
  label,
  value,
  min,
  max,
  step,
  text,
  onChange,
  marks,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** The reading, also announced to assistive technology. */
  text: string;
  onChange: (value: number) => void;
  marks?: ReactNode;
}) {
  return (
    <label className="dh-dial">
      <span>{label}</span>
      <output>{text}</output>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        style={
          { "--fill": `${(100 * (value - min)) / (max - min)}%` } as CSSProperties
        }
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
      {marks}
    </label>
  );
}
