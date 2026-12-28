"use client";
import { useState } from "react";
import { money, scale, type ApiPrice } from "@/lib/data-viz";
import { Bars, Pin, ScaleSwitch } from "./Controls";
export function ApiBarComparison({
  stats,
  fr,
}: {
  stats: ApiPrice[];
  fr: boolean;
}) {
  const [sort, setSort] = useState(0),
    [log, setLog] = useState(true);
  const key = (s: ApiPrice) =>
    [
      -s.valueOutput,
      s.valueOutput,
      s.valueInput,
      -s.valueOutput / s.valueInput,
    ][sort];
  return (
    <>
      <div className="dh-row">
        <select
          aria-label={fr ? "Tri" : "Sort"}
          value={sort}
          onChange={(e) => setSort(+e.target.value)}
        >
          {(fr
            ? [
                "Sortie (décroissant)",
                "Sortie (croissant)",
                "Entrée (croissant)",
                "Ratio sortie/entrée",
              ]
            : [
                "Output (descending)",
                "Output (ascending)",
                "Input (ascending)",
                "Output/input ratio",
              ]
          ).map((label, i) => (
            <option key={i} value={i}>
              {label}
            </option>
          ))}
        </select>
        <ScaleSwitch fr={fr} log={log} set={setLog} />
      </div>
      <p className="dh-caption">
        {fr
          ? "Entrée / Sortie par million de tokens"
          : "Input / Output per million tokens"}
      </p>
      {[...stats]
        .sort((a, b) => key(a) - key(b))
        .map((s) => (
          <div key={s.id} className="dh-rank">
            <span>{s.model}</span>
            <Bars
              s={s}
              values={[s.valueInput, s.valueOutput].map((v) =>
                scale(v, log ? 0.05 : 0, 40, log),
              )}
            />
            <span>
              {money(s.valueInput, fr)} / {money(s.valueOutput, fr)} ·{" "}
              {+(s.valueOutput / s.valueInput).toFixed(2)}x
            </span>
            <Pin stat={s} />
          </div>
        ))}
    </>
  );
}
