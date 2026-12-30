"use client";
import { useState, type CSSProperties } from "react";
import { magnitude, num, price, type Currency } from "@/lib/data-format";
import { Dial, Glyph, room, wraps } from "./core";

export type ScenarioItem = {
  id: string;
  name: string;
  sub?: string;
  shape?: string;
  /** Amount before counting, and amount per unit of the dial. */
  flat?: number;
  rate?: number;
  /** Largest size the offer covers, and what to say beyond it. */
  max?: number;
  beyond?: string;
};

const STEPS = 120;

/**
 * One dial, a few published rates, and what they come to. The result is a
 * scenario of the reader's making, and says so.
 */
export function Scenario({
  fr,
  dial,
  items,
  mode = "sum",
  unit,
  after,
  focus,
  note,
}: {
  fr: boolean;
  dial: {
    label: string;
    unit: string;
    min: number;
    max: number;
    start: number;
    /** Even steps on a log scale, for ranges over several magnitudes. */
    log?: boolean;
  };
  items: ScenarioItem[];
  /** `sum`: flat + rate x size. `max`: the higher of the two. */
  mode?: "sum" | "max";
  /** `M€` counts in millions and moves on to billions. */
  unit: Currency | "M€" | "h";
  after?: string;
  /** Item drawn in orange; the lowest amount when left out. */
  focus?: string;
  note: React.ReactNode;
}) {
  const [step, setStep] = useState(() =>
    Math.round(
      (STEPS * scale(dial.start, dial.log) - STEPS * scale(dial.min, dial.log)) /
        (scale(dial.max, dial.log) - scale(dial.min, dial.log)),
    ),
  );
  const size = tidy(
    dial.log
      ? dial.min * Math.pow(dial.max / dial.min, step / STEPS)
      : dial.min + ((dial.max - dial.min) * step) / STEPS,
    dial,
  );
  const money = (v: number) => {
    if (unit === "h") return num(v, fr, 0, 0) + " h";
    if (unit !== "M€") return price(v, fr, { min: 0, sign: unit });
    return v < 1000
      ? price(v, fr, { min: 0, max: 1, sign: "€", suffix: "M" })
      : price(v / 1000, fr, {
          min: 0,
          max: 2,
          sign: "€",
          suffix: magnitude("B", fr),
        });
  };
  const amount = (item: ScenarioItem) => {
    const [flat, counted] = [item.flat ?? 0, (item.rate ?? 0) * size];
    return mode === "max" ? Math.max(flat, counted) : flat + counted;
  };
  const inside = (item: ScenarioItem) => !item.max || size <= item.max;
  const most = Math.max(...items.filter(inside).map(amount));
  const order = [...items].sort(
    (a, b) =>
      Number(inside(b)) - Number(inside(a)) || amount(a) - amount(b),
  );
  const text = unit === "M€" ? money(size) : `${num(size, fr, 0, 0)} ${dial.unit}`;

  return (
    <div className="dh-tool" data-simulated>
      <Dial
        label={dial.label}
        min={0}
        max={STEPS}
        step={1}
        value={step}
        text={text}
        onChange={setStep}
      />
      <div
        className="dh-rows dh-bill"
        data-sub={items.some((item) => item.sub) || undefined}
        data-long={wraps(items.map((item) => item.name))}
        style={
          {
            "--n": items.length,
            "--name": `${(room(items.map((item) => item.name)) + 1.7).toFixed(1)}rem`,
            "--value": "9.5rem",
          } as CSSProperties
        }
      >
        <ul className="dh-rows-list" aria-live="polite">
          {items.map((item) => {
            const i = mode === "max" ? items.indexOf(item) : order.indexOf(item);
            const ok = inside(item);
            const lit = focus
              ? item.id === focus
              : amount(item) === amount(order[0]);
            return (
              <li
                key={item.id}
                className="dh-row"
                data-tone={ok && lit ? "focus" : "peer"}
                style={
                  {
                    "--i": i,
                    "--v": ok ? (100 * amount(item)) / most : 0,
                  } as CSSProperties
                }
              >
                <p>
                  {item.shape && <Glyph shape={item.shape} />}
                  <span>
                    {item.name}
                    {item.sub && <small>{item.sub}</small>}
                  </span>
                </p>
                <div aria-hidden className="dh-track">
                  <i className="dh-bar" />
                </div>
                <p className="dh-value">
                  {ok ? (
                    <>
                      <b>{money(amount(item))}</b> {after}
                    </>
                  ) : (
                    item.beyond
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="dh-hint">{note}</p>
    </div>
  );
}

const scale = (v: number, log?: boolean) => (log ? Math.log10(v) : v);

/** Round values on the dial, finer at the low end. */
function tidy(v: number, { min, max, log }: { min: number; max: number; log?: boolean }) {
  const unit = log ? Math.pow(10, Math.floor(Math.log10(v)) - 1) * 5 : 1;
  return Math.max(min, Math.min(max, Math.round(v / unit) * unit));
}
