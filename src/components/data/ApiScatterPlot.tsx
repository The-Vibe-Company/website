"use client";
import { useState, useSyncExternalStore } from "react";
import { orbit, scale, providerStyle, type ApiPrice } from "@/lib/data-viz";
import { Marker, Pin, ScaleSwitch } from "./Controls";

const mobileQuery = "(max-width:639px)";
function subscribe(change: () => void) {
  const query = matchMedia(mobileQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}
export function ApiScatterPlot({
  stats,
  batch,
  fr,
  highlight,
}: {
  stats: ApiPrice[];
  batch?: ApiPrice;
  fr: boolean;
  highlight: string;
}) {
  const [log, setLog] = useState(true),
    [include, setInclude] = useState(false),
    [id, setId] = useState("");
  const mobile = useSyncExternalStore(
    subscribe,
    () => matchMedia(mobileQuery).matches,
    () => false,
  );
  const w = mobile ? 480 : 1080,
    h = mobile ? 360 : 390;
  const x = (v: number) => 52 + (w - 82) * scale(v, 0.1, 8, log);
  const y = (v: number) => h - 44 - (h - 88) * scale(v, 0.5, 40, log);
  const points = include && batch ? [...stats, batch] : stats;
  const selected = points.find((s) => s.id === id) ?? points[0];
  if (!selected) return null;
  const groups = new Map<string, ApiPrice[]>();
  for (const s of points) {
    const key = s.valueInput + "/" + s.valueOutput;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  // Fixed label lanes keep text independent of the active axis transform.
  const labels: Record<string, [number, number]> = {
    "prix-01": [w - 158, 23],
    "prix-03": [log ? w - 228 : w * 0.34, log ? 65 : 90],
    "prix-07": [w - 103, h - 69],
    "prix-10": [63, h - 102],
    ...(!mobile
      ? { "prix-15": [log ? 540 : 190, h - 45] as [number, number] }
      : {}),
  };
  return (
    <>
      <div className="dh-row">
        <ScaleSwitch fr={fr} log={log} set={setLog} />
        <label>
          <input
            type="checkbox"
            className="accent-brand"
            disabled={!batch}
            checked={!!batch && include}
            onChange={(e) => setInclude(e.target.checked)}
          />{" "}
          {fr ? "Inclure Batch" : "Include Batch"}
        </label>
      </div>
      <div className="dh-row dh-caption">
        <span>↑ {fr ? "Sortie" : "Output"} · USD / 1M tokens</span>
        <span>{fr ? "Entrée" : "Input"} · USD / 1M tokens →</span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full aspect-[4/3] sm:aspect-[1080/390] font-mono"
        fill="#c9c7c1"
        fontSize={mobile ? 15 : 14}
        aria-label={fr ? "Carte des prix API" : "API price map"}
      >
        {[0.1, 0.5, 2].map((v, i) => (
          <rect
            key={v}
            x={x(v)}
            y={29}
            width={x([0.5, 2, 8][i]) - x(v)}
            height={h - 58}
            fill={["#34D399", "#60A5FA", "#F27313"][i]}
            opacity=".05"
          />
        ))}
        {(log ? [0.1, 0.3, 1, 2, 4, 8] : [0.1, 2, 4, 6, 8]).map((v) => (
          <g key={v}>
            <path d={`M${x(v)} 29V${h - 29}`} stroke="#343435" />
            <text textAnchor="middle" x={x(v)} y={h - 7}>
              {v.toLocaleString(fr ? "fr" : "en")}
            </text>
          </g>
        ))}
        {(log ? [0.5, 1, 2, 5, 10, 20, 40] : [0.5, 10, 20, 30, 40]).map((v) => (
          <g key={v}>
            <path d={`M37 ${y(v)}H${w - 16}`} stroke="#343435" />
            <text textAnchor="end" x="28" y={y(v) + 4}>
              {v.toLocaleString(fr ? "fr" : "en")}
            </text>
          </g>
        ))}
        <path
          d={`M52 ${y(0.5)}L${x(8)} ${y(40)}`}
          stroke="#2C2C2D"
          strokeDasharray="6 4"
          strokeWidth="3"
        />
        {points.map((s) => {
          const label = labels[s.id];
          return (
            label && (
              <g key={s.id} pointerEvents="none">
                <path
                  d={`M${label[0] + 28} ${label[1] + (label[1] > y(s.valueOutput) ? -16 : 4)}L${x(s.valueInput)} ${y(s.valueOutput)}`}
                  stroke="#777"
                  fill="none"
                />
                <text
                  x={label[0]}
                  y={label[1]}
                  fill={providerStyle(s.provider).ink}
                >
                  {s.model}
                </text>
              </g>
            )
          );
        })}
        {[...groups.values()].map((group) => {
          const cx = x(group[0].valueInput),
            cy = y(group[0].valueOutput);
          return (
            <g key={group[0].id} transform={`translate(${cx} ${cy})`}>
              {group.length > 1 && <circle r="2" />}
              {group.map((s, i) => {
                const [dx, dy] = orbit(i, group.length);
                // Separate near-neighbours at the linear origin while preserving the exact tick.
                const offset =
                  !log && s.id === "prix-16"
                    ? -24
                    : !log && mobile && s.id === "prix-17"
                      ? 12
                      : 0;
                return (
                  <g
                    key={s.id}
                    opacity={highlight && highlight !== s.provider ? 0.22 : 1}
                  >
                    {offset !== 0 && (
                      <path d={`M0 0V${offset}`} stroke="#999" />
                    )}
                    <g
                      role="button"
                      aria-label={s.model + " " + s.figure}
                      tabIndex={0}
                      aria-pressed={selected === s}
                      transform={`translate(${dx} ${dy + offset})`}
                      onFocus={() => setId(s.id)}
                      onMouseEnter={() => setId(s.id)}
                      onClick={() => setId(s.id)}
                      onKeyDown={(e) => {
                        if (["Enter", " "].includes(e.key)) {
                          e.preventDefault();
                          setId(s.id);
                        }
                      }}
                    >
                      <circle
                        r="9"
                        fill="transparent"
                        stroke={
                          s === batch || s === selected
                            ? "currentColor"
                            : "none"
                        }
                        strokeDasharray={s === batch ? "2 2" : undefined}
                      />
                      <Marker provider={s.provider} />
                    </g>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <div className="dh-row dh-caption">
        <span className="text-[#34D399]">
          {fr ? "Économique ≤ 0,50 $" : "Budget ≤ $0.50"}
        </span>
        <span className="text-[#60A5FA]">
          {fr ? "Production 0,50 à 2 $" : "Production $0.50 to $2"}
        </span>
        <span className="text-brand">
          {fr ? "Frontière > 2 $" : "Frontier > $2"}
        </span>
        <span>{fr ? "Diagonale" : "Diagonal"} · 5x</span>
      </div>
      <div className="dh-row border-t border-border pt-3" aria-live="polite">
        <span style={{ color: providerStyle(selected.provider).ink }}>
          {selected.model}
        </span>
        <span>
          {selected.figure} ·{" "}
          {+(selected.valueOutput / selected.valueInput).toFixed(2)}x
        </span>
        <a href={selected.url}>Source ↗</a>
        <Pin stat={selected} />
      </div>
    </>
  );
}
