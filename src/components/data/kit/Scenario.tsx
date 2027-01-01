"use client";
import { useMemo, useState, type CSSProperties } from "react";
import { inWords, num, price, type Money } from "@/lib/data-format";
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
  /**
   * Currency of this offer when a simulation holds several currencies. No conversion:
   * an offer is compared with those that share its own, and says when none does.
   */
  currency?: Money;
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
  /** Hours, or money. By the million: thousands below one, billions from a thousand. */
  unit: Money | "h";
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
    if (!unit.scale || (v >= 1 && v < 1000)) return price(v, fr, { ...unit, min: 0 });
    return v < 1
      ? price(v * 1000, fr, { ...unit, scale: "k", min: 0, max: 0 })
      : price(v / 1000, fr, { ...unit, scale: "B", min: 0 });
  };
  const amount = (item: ScenarioItem) => {
    const [flat, counted] = [item.flat ?? 0, (item.rate ?? 0) * size];
    if (mode === "sum") return flat + counted;
    return low ? Math.min(flat, counted) : Math.max(flat, counted);
  };
  const inside = (item: ScenarioItem) => !item.max || size <= item.max;
  const most = Math.max(...items.filter(inside).map(amount));
  const mainCurrency = unit === "h" ? "h" : unit.currency;
  const currencyKey = (item: ScenarioItem) =>
    item.currency ? item.currency.currency : mainCurrency;
  const mixed = items.some((item) => currencyKey(item) !== mainCurrency);
  const order = [...items].sort(
    (a, b) =>
      Number(inside(b)) - Number(inside(a)) ||
      (mixed
        ? Number(currencyKey(a) !== mainCurrency) -
            Number(currencyKey(b) !== mainCurrency) ||
          currencyKey(a).localeCompare(currencyKey(b))
        : 0) ||
      amount(a) - amount(b),
  );
  const peers = (item: ScenarioItem) =>
    mixed ? items.filter((other) => currencyKey(other) === currencyKey(item)) : items;
  const itemMoney = (item: ScenarioItem, v: number) => {
    if (!mixed || !item.currency || unit === "h" || currencyKey(item) === mainCurrency)
      return money(v);
    const own = item.currency;
    if (!own.scale || (v >= 1 && v < 1000)) return price(v, fr, { ...own, min: 0 });
    return v < 1
      ? price(v * 1000, fr, { ...own, scale: "k", min: 0, max: 0 })
      : price(v / 1000, fr, { ...own, scale: "B", min: 0 });
  };
  // With no unit of its own, the dial is turned in the same money.
  const text = dial.unit ? `${num(size, fr, 0, 0)} ${dial.unit}` : money(size);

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
            const group = peers(item).filter(inside);
            const lowest = mixed
              ? group.length
                ? Math.min(...group.map(amount))
                : amount(item)
              : amount(order[0]);
            const scale = mixed && group.length ? Math.max(...group.map(amount)) : most;
            const own = currencyKey(item);
            const alone = own !== "h" && mixed && peers(item).length === 1;
            const lit = focus
              ? item.id === focus
              : !alone && amount(item) === lowest && (!mixed || ok);
            return (
              <li
                key={item.id}
                className="dh-row"
                data-tone={ok && lit ? "focus" : "peer"}
                style={
                  {
                    "--i": i,
                    "--v": ok && !alone ? (100 * amount(item)) / scale : 0,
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
                {alone ? (
                  <div className="dh-track">
                    <small>
                      {fr
                        ? `seule offre ${inWords(own, fr)}, non comparée`
                        : `only offer ${inWords(own, fr)}, not compared`}
                    </small>
                  </div>
                ) : (
                  <div aria-hidden className="dh-track">
                    <i className="dh-bar" />
                  </div>
                )}
                <p className="dh-value">
                  {ok ? (
                    <>
                      <b>{itemMoney(item, amount(item))}</b> {after}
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
      <p className="dh-hint">
        {note}
        {mixed &&
          (fr
            ? " Montants dans la devise de chaque offre, sans conversion. Tri, barres et minimum calculés séparément pour chaque devise."
            : " Amounts in the currency of each offer, without conversion. Sorting, bars and minimums are separate for each currency.")}
      </p>
    </div>
  );
}

/** Round values on a log dial, finer at the low end, and never half a unit. */
function tidy(v: number, min: number, max: number) {
  const unit = Math.max(1, Math.pow(10, Math.floor(Math.log10(v)) - 1) * 5);
  return Math.max(min, Math.min(max, Math.round(v / unit) * unit));
}
