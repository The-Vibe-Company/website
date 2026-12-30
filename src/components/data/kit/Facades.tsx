"use client";
import { useState, type CSSProperties } from "react";
import { project, shuffled } from "@/lib/data-scale";
import type { Scale } from "./Rows";

export type Place = {
  id: string;
  name: string;
  /** Share out of a hundred. */
  v: number;
  text: string;
  note: string;
};

const ORDER = shuffled(100);

/**
 * Two buildings of a hundred windows, one window per company out of a hundred.
 * The strip underneath places every territory on one axis and picks the two.
 */
export function Facades({
  fr,
  label,
  places,
  start,
  scale,
  unit,
}: {
  fr: boolean;
  label: string;
  places: Place[];
  start: [string, string];
  scale: Scale;
  /** What a lit window stands for. */
  unit: string;
}) {
  const [picked, setPicked] = useState(start);
  const [turn, setTurn] = useState(0);
  const at = (id: string) => places.find((p) => p.id === id)!;
  const tone = (id: string) =>
    picked[0] === id ? "focus" : picked[1] === id ? "twin" : undefined;
  function pick(id: string) {
    if (picked.includes(id)) return;
    setPicked((now) => (turn ? [now[0], id] : [id, now[1]]));
    setTurn(1 - turn);
  }
  return (
    <div className="dh-tool">
      <div className="dh-facades">
        {picked.map((id, i) => {
          const place = at(id);
          return (
            <article key={i} data-tone={i ? "twin" : "focus"}>
              <header aria-live="polite">
                <h4>{place.name}</h4>
                <b>{place.text}</b>
              </header>
              <div
                role="img"
                aria-label={`${place.name}: ${place.text}, ${unit}`}
                className="dh-facade"
              >
                {ORDER.map((rank, k) => (
                  <i
                    key={k}
                    style={
                      {
                        "--on": Math.max(0, Math.min(1, place.v - rank)).toFixed(2),
                        "--r": rank,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
              <p>{place.note}</p>
            </article>
          );
        })}
      </div>
      <div className="dh-strip" role="group" aria-label={label}>
        <div className="dh-strip-axis" aria-hidden>
          {scale.ticks.map((tick) => (
            <span
              key={tick.at}
              data-minor={tick.minor || undefined}
              style={{ "--at": tick.at } as CSSProperties}
            >
              {tick.text}
            </span>
          ))}
          {places.map((place) => (
            <i
              key={place.id}
              data-tone={tone(place.id)}
              style={{ "--at": project(place.v, scale.domain) } as CSSProperties}
            />
          ))}
        </div>
        <p className="dh-hint">
          {fr
            ? "Choisissez un territoire : il prend la place du bâtiment orange, puis du bleu."
            : "Pick a territory: it takes the orange building, then the blue one."}
        </p>
        <div className="dh-chips">
          {places.map((place) => (
            <button
              key={place.id}
              type="button"
              className="dh-chip"
              data-tone={tone(place.id)}
              aria-pressed={picked.includes(place.id)}
              onClick={() => pick(place.id)}
            >
              {place.name}
              <small>{place.text}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
