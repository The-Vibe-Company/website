"use client";
import { useState, type CSSProperties } from "react";
import { num, price, type Currency } from "@/lib/data-format";
import { project, type Domain } from "@/lib/data-scale";
import type { Tick } from "./plot";

export type Range = {
  id: string;
  name: string;
  sub?: string;
  tone?: "focus" | "twin";
  /** Windows of the row, each with what is published about it. */
  spans: { from: number; to: number; text: string }[];
  /** What to say while the cursor is short of, inside, and past the windows. */
  states: [before: string, inside: string, after: string];
};

const STEPS = 200;

/**
 * Published windows on one axis, and a cursor the reader moves along it: a
 * budget, a number of months. Each row answers for the position chosen.
 */
export function Ranges({
  fr,
  label,
  axis,
  cursor,
  items,
}: {
  fr: boolean;
  label: string;
  axis: { domain: Domain; ticks: Tick[] };
  cursor: { label: string; unit: Currency | "month"; start: number; step: number };
  items: Range[];
}) {
  const { domain, ticks } = axis;
  const at = (v: number) => project(v, domain);
  const [x, setX] = useState(() => at(cursor.start));
  const raw = domain.log
    ? domain.min * Math.pow(domain.max / domain.min, x / 100)
    : domain.min + ((domain.max - domain.min) * x) / 100;
  // Two significant digits on a log axis, whole steps on a linear one.
  const grain = domain.log
    ? Math.max(cursor.step, Math.pow(10, Math.floor(Math.log10(raw)) - 1))
    : cursor.step;
  const value = Math.round(raw / grain) * grain;
  const text =
    cursor.unit === "month"
      ? `${num(value, fr, 0, 0)} ${fr ? "mois" : value === 1 ? "month" : "months"}`
      : price(value, fr, { currency: cursor.unit, min: 0, max: 0 });
  return (
    <div className="dh-ranges" role="group" aria-label={label}>
      <div className="dh-ranges-axis" data-simulated>
        <div>
          <span
            data-flip={x < 14 ? "right" : x > 86 ? "left" : undefined}
            style={{ "--at": x } as CSSProperties}
          >
            {text}
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={100 / STEPS}
            value={x}
            aria-label={cursor.label}
            aria-valuetext={text}
            onChange={(e) => setX(e.target.valueAsNumber)}
          />
        </div>
      </div>
      <ul style={{ "--x": x } as CSSProperties}>
        {items.map((item) => {
          const first = item.spans[0].from;
          const last = item.spans[item.spans.length - 1].to;
          const state = value < first ? 0 : value <= last ? 1 : 2;
          return (
            <li key={item.id} data-tone={item.tone ?? "peer"} data-state={state}>
              <p>
                {item.name}
                {item.sub && <small>{item.sub}</small>}
              </p>
              <div>
                {ticks.map((tick) => (
                  <s key={tick.at} style={{ "--at": tick.at } as CSSProperties} />
                ))}
                {item.spans.map((span) => (
                  <i
                    key={span.from}
                    data-on={(value >= span.from && value <= span.to) || undefined}
                    data-out={at(span.to) - at(span.from) < 20 || undefined}
                    style={
                      { "--lo": at(span.from), "--hi": at(span.to) } as CSSProperties
                    }
                  >
                    <span>{span.text}</span>
                  </i>
                ))}
              </div>
              <p aria-live="polite">{item.states[state]}</p>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="dh-ranges-ticks">
        <div>
          {ticks.map((tick) => (
            <span
              key={tick.at}
              data-minor={tick.minor || undefined}
              data-edge={tick.at < 4 ? "start" : tick.at > 96 ? "end" : undefined}
              style={{ "--at": tick.at } as CSSProperties}
            >
              {tick.text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
