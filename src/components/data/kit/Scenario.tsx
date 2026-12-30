"use client";
import { useMemo, useState, type CSSProperties } from "react";
import { magnitude, num, price, type Currency } from "@/lib/data-format";
import { closest, readings } from "@/lib/data-viz";
import { Dial, Glyph, Segments, room, wraps } from "./core";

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

/**
 * One dial, a few published rates, and what they come to. The result is a
 * scenario of the reader's making, and says so.
 */
export function Scenario({
  fr,
  dial,
  items,
  mode = "sum",
  lower,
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
  /** With `max`, a switch for the readers who owe the lower of the two. */
  lower?: { label: string; options: [usual: string, lower: string] };
  /** `M€` counts in millions: thousands below, billions above. */
  unit: Currency | "M€" | "h";
  after?: string;
  /** Item drawn in orange; the lowest amount when left out. */
  focus?: string;
  note: React.ReactNode;
}) {
  const { min, max, start, log } = dial;
  const sizes = useMemo(
    () =>
      log
        ? readings(120, (part) => tidy(min * Math.pow(max / min, part), min, max))
        : readings(max - min, (part) => Math.round(min + (max - min) * part)),
    [min, max, log],
  );
  const [at, setAt] = useState(() => closest(sizes, start));
  const [low, setLow] = useState(false);
  const size = sizes[at];
  const money = (v: number) => {
    if (unit === "h") return num(v, fr, 0, 0) + " h";
    if (unit !== "M€") return price(v, fr, { min: 0, sign: unit });
    if (v < 1)
      return price(v * 1000, fr, { min: 0, max: 0, sign: "€", suffix: "k" });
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
    if (mode === "sum") return flat + counted;
    return low ? Math.min(flat, counted) : Math.max(flat, counted);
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
      {lower && (
        <Segments
          label={lower.label}
          options={[
            { key: "usual", label: lower.options[0] },
            { key: "lower", label: lower.options[1] },
          ]}
          value={low ? "lower" : "usual"}
          onChange={(key) => setLow(key === "lower")}
        />
      )}
      <Dial
        label={dial.label}
        min={0}
        max={sizes.length - 1}
        step={1}
        value={at}
        text={text}
        onChange={setAt}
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

/** Round values on a log dial, finer at the low end, and never half a unit. */
function tidy(v: number, min: number, max: number) {
  const unit = Math.max(1, Math.pow(10, Math.floor(Math.log10(v)) - 1) * 5);
  return Math.max(min, Math.min(max, Math.round(v / unit) * unit));
}
