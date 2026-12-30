"use client";
import type { CSSProperties } from "react";
import { Glyph } from "./core";

export type Compared = {
  id: string;
  name: string;
  group: string;
  shape?: string;
  cells: { value: number | null; text: string }[];
};

/** Two or three items side by side, every measure on its own scale. */
export function Compare({
  fr,
  labels,
  maxima,
  items,
  onRemove,
  hint,
}: {
  fr: boolean;
  labels: string[];
  /** Largest value of each measure in the whole dataset. */
  maxima: number[];
  items: Compared[];
  onRemove: (id: string) => void;
  hint: string;
}) {
  if (!items.length) return <p className="dh-hint">{hint}</p>;
  return (
    <div
      className="dh-compare"
      role="region"
      aria-label={fr ? "Comparaison" : "Comparison"}
      style={{ "--n": items.length } as CSSProperties}
    >
      {items.map((item) => (
        <article key={item.id}>
          <header>
            <Glyph shape={item.shape} />
            <h4>{item.name}</h4>
            <button
              type="button"
              aria-label={(fr ? "Retirer " : "Remove ") + item.name}
              onClick={() => onRemove(item.id)}
            >
              ×
            </button>
          </header>
          <p>{item.group}</p>
          <dl>
            {labels.map((label, i) => {
              const { value, text } = item.cells[i];
              return (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{text}</dd>
                  <i
                    aria-hidden
                    style={
                      {
                        "--w": value === null ? 0 : value / maxima[i],
                      } as CSSProperties
                    }
                  />
                </div>
              );
            })}
          </dl>
        </article>
      ))}
    </div>
  );
}

/** Pin or unpin an item; the oldest pin leaves when a fourth one comes in. */
export function togglePin(pins: string[], id: string, limit = 3) {
  return pins.includes(id)
    ? pins.filter((pin) => pin !== id)
    : [...pins, id].slice(-limit);
}
