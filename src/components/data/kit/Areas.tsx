"use client";
import type { CSSProperties } from "react";
import { pack } from "@/lib/data-scale";
import { Tip, describe, room, useMarks, type TipData } from "./core";

export type Area = {
  id: string;
  name: string;
  sub?: string;
  v: number;
  text: string;
  tone?: "focus" | "twin" | "peer";
  tip: TipData;
};

/**
 * Amounts as areas, with their list: squares sharing one corner, or circles
 * packed around the largest. Sizes a bar chart would flatten to nothing keep a
 * visible place next to the giants.
 */
export function Areas({
  label,
  items,
  round,
}: {
  label: string;
  items: Area[];
  round?: boolean;
}) {
  const sorted = [...items].sort((a, b) => b.v - a.v);
  const marks = useMarks(sorted.map((s) => s.id));
  const circles = round ? pack(sorted.map((s) => s.v)) : [];
  // The packing is as wide as its box; the box is only as tall as the packing.
  const tall = round ? Math.max(...circles.map((c) => c.y + c.r)) : 100;
  const place = (s: Area, i: number) => {
    if (!round) {
      const side = 100 * Math.sqrt(s.v / sorted[0].v);
      return { x: 0, y: 0, w: side };
    }
    const { x, y, r } = circles[i];
    return { x: x - r, y: (100 * (y - r)) / tall, w: 2 * r };
  };
  return (
    <div
      {...marks.group}
      role="group"
      aria-label={label}
      className="dh-areas"
      style={
        { "--chars": room(sorted.map((s) => s.text)) } as CSSProperties
      }
    >
      <div
        aria-hidden
        className="dh-areas-box"
        data-round={round || undefined}
        style={{ aspectRatio: (100 / tall).toFixed(4) }}
      >
        {sorted.map((s, i) => {
          const { x, y, w } = place(s, i);
          return (
            <i
              key={s.id}
              data-tone={s.tone ?? "peer"}
              data-active={marks.active === s.id || undefined}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") marks.setActive(s.id);
              }}
              onPointerDown={() => marks.setActive(s.id)}
              style={
                {
                  "--x": x.toFixed(3),
                  "--y": y.toFixed(3),
                  "--w": w.toFixed(3),
                } as CSSProperties
              }
            >
              {round && w > 13 && (
                <b style={{ "--chars": room([s.text]) } as CSSProperties}>{s.text}</b>
              )}
            </i>
          );
        })}
      </div>
      <ul>
        {sorted.map((s) => (
          <li
            key={s.id}
            data-tone={s.tone ?? "peer"}
            data-active={marks.active === s.id || undefined}
          >
            <button {...marks.mark(s.id)} aria-label={describe(s.tip)}>
              <b>{s.text}</b>
              <span>
                {s.name}
                {s.sub && <small>{s.sub}</small>}
              </span>
            </button>
            {marks.active === s.id && <Tip tip={s.tip} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
