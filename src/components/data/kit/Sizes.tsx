"use client";
import { useState, type CSSProperties } from "react";
import { Segments, Tip, describe, useMarks, type TipData } from "./core";

export type Size = {
  id: string;
  name: string;
  total: number;
  /** Part of the total at work, drawn as the inner square. */
  part: number;
  text: string;
  tip: TipData;
};

/**
 * One square per model, its area for the whole and an inner square for the
 * part at work. On one scale the giants dwarf the rest; each to its own size,
 * the working share becomes comparable.
 */
export function Sizes({
  fr,
  label,
  items,
}: {
  fr: boolean;
  label: string;
  items: Size[];
}) {
  const [own, setOwn] = useState(false);
  const marks = useMarks(items.map((item) => item.id));
  const most = Math.max(...items.map((item) => item.total));
  const side = (v: number, of: number) => (100 * Math.sqrt(v / of)).toFixed(2);
  return (
    <div className="dh-tool">
      <div className="dh-tool-bar">
        <Segments
          label={fr ? "Échelle des carrés" : "Scale of the squares"}
          options={[
            { key: "one", label: fr ? "Même échelle" : "Same scale" },
            { key: "own", label: fr ? "Part active" : "Active share" },
          ]}
          value={own ? "own" : "one"}
          onChange={(key) => setOwn(key === "own")}
        />
      </div>
      <div {...marks.group} role="group" aria-label={label} className="dh-sizes">
        {items.map((item) => {
          const scale = own ? item.total : most;
          const active = marks.active === item.id;
          return (
            <div key={item.id} data-active={active || undefined}>
              <button {...marks.mark(item.id)} aria-label={describe(item.tip)}>
                <span
                  aria-hidden
                  style={
                    {
                      "--total": side(item.total, scale),
                      "--part": side(item.part, item.total),
                    } as CSSProperties
                  }
                >
                  <i />
                </span>
                <b>{item.name}</b>
                <small>{item.text}</small>
              </button>
              {active && <Tip tip={item.tip} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
