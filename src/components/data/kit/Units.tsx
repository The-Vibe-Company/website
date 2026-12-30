"use client";
import { useId, type CSSProperties, type ReactNode } from "react";
import { useGlide } from "./core";

export type UnitSet = {
  id: string;
  /** Squares lit, out of `total`. */
  value: number;
  total: number;
  /** A second, wider group drawn behind the first one. */
  behind?: number;
  figure: ReactNode;
  label: ReactNode;
  text: string;
  note?: ReactNode;
  tone?: "focus" | "twin";
};

/** The outline of the first `n` squares of a grid, filled row after row. */
const area = (n: number, cols: number) => {
  const full = Math.floor(n / cols);
  const rest = n % cols;
  return `M0 0H${cols}V${full}${rest ? `H${rest}V${full + 1}` : ""}H0Z`;
};

/**
 * One square per unit, so a share can be counted. Two patterns and two
 * outlines draw any number of squares.
 */
export function Units({ sets, cols }: { sets: UnitSet[]; cols: number }) {
  return (
    <dl
      className="dh-units"
      data-square={cols <= 10 || undefined}
      style={{ "--n": sets.length } as CSSProperties}
    >
      {sets.map((set) => (
        <div key={set.id}>
          <dt>
            <b>{set.figure}</b>
            <span>{set.label}</span>
          </dt>
          <dd>
            <Grid set={set} cols={cols} />
            {set.note && <p>{set.note}</p>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Grid({ set, cols }: { set: UnitSet; cols: number }) {
  const id = useId();
  const [value, behind] = useGlide([set.value, set.behind ?? 0], 700);
  const rows = Math.ceil(set.total / cols);
  const patterns = ["off", "half", "on"];
  return (
    <svg
      role="img"
      aria-label={set.text}
      viewBox={`0 0 ${cols} ${rows}`}
      data-tone={set.tone ?? "focus"}
    >
      <defs>
        {patterns.map((kind) => (
          <pattern
            key={kind}
            id={id + kind}
            width="1"
            height="1"
            patternUnits="userSpaceOnUse"
          >
            <rect
              x="0.09"
              y="0.09"
              width="0.82"
              height="0.82"
              {...{ ["data-" + kind]: true }}
            />
          </pattern>
        ))}
      </defs>
      <path d={area(set.total, cols)} fill={`url(#${id}off)`} />
      {behind > 0 && (
        <path d={area(Math.round(behind), cols)} fill={`url(#${id}half)`} />
      )}
      <path d={area(Math.round(value), cols)} fill={`url(#${id}on)`} />
    </svg>
  );
}
