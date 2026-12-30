"use client";
import type { CSSProperties } from "react";
import { Tip, describe, useMarks, type TipData } from "./core";

export type Share = {
  id: string;
  name: string;
  v: number;
  text: string;
  tip: TipData;
};

/** One whole, cut into its published parts, each named under the bar. */
export function Shares({
  label,
  parts,
  rest,
}: {
  label: string;
  parts: Share[];
  /** What the published parts leave out of the whole, named but not counted. */
  rest?: { of: number; name: string };
}) {
  const marks = useMarks(parts.map((part) => part.id));
  const sum = parts.reduce((all, part) => all + part.v, 0);
  const total = rest?.of ?? sum;
  const cuts = parts.map((part, i) => {
    const before = parts.slice(0, i).reduce((all, { v }) => all + v, 0);
    return { part, at: (100 * before) / total };
  });
  const active = cuts.find(({ part }) => part.id === marks.active);
  return (
    <div {...marks.group} role="group" aria-label={label} className="dh-shares">
      <div className="dh-shares-bar">
        {parts.map((part, i) => (
          <button
            key={part.id}
            {...marks.mark(part.id)}
            aria-label={describe(part.tip)}
            data-active={part.id === marks.active || undefined}
            style={{ "--v": part.v, "--i": i } as CSSProperties}
          />
        ))}
        {rest && (
          <i aria-hidden style={{ "--v": total - sum } as CSSProperties} />
        )}
        {active && (
          <div
            data-h={active.at > 55 ? "left" : "right"}
            style={{ "--x": active.at } as CSSProperties}
          >
            <Tip tip={active.part.tip} />
          </div>
        )}
      </div>
      <ol>
        {parts.map((part, i) => (
          <li
            key={part.id}
            data-active={part.id === marks.active || undefined}
            style={{ "--i": i } as CSSProperties}
          >
            <b>{part.text}</b>
            <span>{part.name}</span>
          </li>
        ))}
        {rest && (
          <li data-rest>
            <span>{rest.name}</span>
          </li>
        )}
      </ol>
    </div>
  );
}
