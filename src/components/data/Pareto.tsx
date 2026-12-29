"use client";

import { useState } from "react";
import type { ParetoStat } from "@/lib/data-hub";
import { scale } from "@/lib/data-viz";

type Point = Pick<
  ParetoStat,
  "id" | "model" | "blendedPrice" | "intelligenceIndex" | "paretoFrontierWeak"
>;
type Props<T extends Point> = { stats: T[]; fr: boolean };

const x = (price: number) => 38 + 302 * scale(price, 0.2, 16, true);
const y = (score: number) => 214 - 4 * (score - 20);

export function ParetoPlot<T extends Point>({
  stats,
  fr,
  active,
  select,
}: Props<T> & { active?: T; select?: (s: T) => void }) {
  const frontier = stats
    .filter((s) => s.paretoFrontierWeak)
    .sort((a, b) => a.blendedPrice - b.blendedPrice);
  // Limit marker and hit area radii when scores at the same price are close.
  const crowded = (point: Point) =>
    stats.some(
      (other) =>
        point !== other &&
        point.blendedPrice === other.blendedPrice &&
        Math.abs(point.intelligenceIndex - other.intelligenceIndex) < 2,
    );
  const label = fr ? "Prix blendé" : "Blended price";
  return (
    <div className="text-xs">
      <p className="font-mono">↑ Intelligence Index · Artificial Analysis</p>
      <svg
        className="w-full"
        viewBox="0 0 360 242"
        fill="currentColor"
        fontSize="12"
        role={select ? "group" : "img"}
        aria-label={label + " / Intelligence Index"}
      >
        {[20, 30, 40, 50, 60, 70].map((score) => (
          <g key={score}>
            <text x="20" y={y(score) + 4} textAnchor="end">
              {score}
            </text>
            <path
              d={`M30 ${y(score)}H350`}
              stroke="currentColor"
              opacity=".18"
            />
          </g>
        ))}
        {[0.2, 0.5, 1, 2, 4, 8, 16].map((price) => (
          <g key={price}>
            <text x={x(price)} y="234" textAnchor="middle">
              {price.toLocaleString(fr ? "fr" : "en")}
            </text>
            <path
              d={`M${x(price)} 14V214`}
              stroke="currentColor"
              opacity=".1"
            />
          </g>
        ))}
        <polyline
          fill="none"
          stroke="var(--brand)"
          strokeWidth="2"
          points={frontier
            .map((s) => [x(s.blendedPrice), y(s.intelligenceIndex)].join(","))
            .join(" ")}
        />
        {stats.map((s) => (
          <g
            key={s.id}
            transform={`translate(${x(s.blendedPrice)} ${y(s.intelligenceIndex)})`}
            {...(select && {
              role: "button",
              tabIndex: 0,
              "aria-label": s.model,
              "aria-pressed": active === s,
              onFocus: () => select(s),
              onMouseEnter: () => select(s),
              onClick: () => select(s),
              onKeyDown: (event: React.KeyboardEvent) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  select(s);
                }
              },
            })}
          >
            {active === s && (
              <circle
                r="8"
                fill="none"
                stroke="currentColor"
                pointerEvents="none"
              />
            )}
            {s.paretoFrontierWeak ? (
              <path d="M0 -6L6 0 0 6 -6 0Z" fill="var(--brand)" />
            ) : (
              <circle r={crowded(s) ? 1.6 : 3.5} />
            )}
            {select && <circle r={crowded(s) ? 2 : 7} fill="transparent" />}
          </g>
        ))}
      </svg>
      <p className="text-right font-mono">{label} · USD / 1M tokens (log) →</p>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
        <span>
          <span className="text-brand">◆</span>{" "}
          {fr ? "Frontière de Pareto" : "Pareto frontier"} ({frontier.length})
        </span>
        <span>
          ● {fr ? "Hors frontière" : "Off frontier"} (
          {stats.length - frontier.length})
        </span>
      </div>
    </div>
  );
}

export function ParetoStudio({ stats, fr }: Props<ParetoStat>) {
  const [active, select] = useState(stats[0]);
  const locale = fr ? "fr" : "en";
  const scores = [
    ["HLE-Diamond", active.hleDiamond],
    ["Terminal-Bench 4.1", active.terminalBench41],
    ["ARC-AGI-2", active.arcAgi2],
  ] as const;
  return (
    <section className="dh-panel">
      <h2>Studio Data-Viz · Pareto</h2>
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <ParetoPlot stats={stats} fr={fr} active={active} select={select} />
        <div className="min-w-0 border border-border bg-card p-4">
          <select
            className="w-full"
            aria-label={fr ? "Modèle" : "Model"}
            value={active.id}
            onChange={(event) =>
              select(stats.find((s) => s.id === event.target.value)!)
            }
          >
            {stats.map((s) => (
              <option key={s.id} value={s.id}>
                {s.model}
              </option>
            ))}
          </select>
          <div aria-live="polite" aria-atomic="true">
            <h3 className="mt-4 text-xl">{active.model}</h3>
            <p className="text-soft-foreground">
              {active.provider} ·{" "}
              {active.paretoFrontierWeak
                ? "◆ Pareto"
                : fr
                  ? "Hors frontière"
                  : "Off frontier"}
            </p>
            <dl className="my-4">
              <div className="dh-row">
                <dt>{fr ? "Prix blendé" : "Blended price"}</dt>
                <dd>
                  {active.blendedPrice.toLocaleString(locale, {
                    maximumFractionDigits: 6,
                  })}{" "}
                  USD / 1M tokens
                </dd>
              </div>
              <div className="dh-row">
                <dt>Intelligence Index</dt>
                <dd>{active.intelligenceIndex}</dd>
              </div>
              {scores.map(
                ([name, score]) =>
                  score != null && (
                    <div key={name} className="dh-row">
                      <dt>{name}</dt>
                      <dd>{score.toLocaleString(locale)} %</dd>
                    </div>
                  ),
              )}
            </dl>
            <p className="font-mono text-xs">
              {fr ? "(3 x entrée + sortie) / 4" : active.blendedFormula}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
