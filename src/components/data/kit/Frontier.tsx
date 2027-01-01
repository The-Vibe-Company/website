"use client";
import { useState, type CSSProperties } from "react";
import { num, percent, price, type Currency } from "@/lib/data-format";
import { axis } from "@/lib/data-axis";
import { calibrate, frame, placeLabels, project, type Side } from "@/lib/data-scale";
import {
  Chips,
  ScaleSwitch,
  Segments,
  describe,
  useGlide,
  useMarks,
  type Legend,
  type TipData,
} from "./core";
import { Compare, togglePin } from "./Compare";
import { Canvas, Crosshair, Dot, Plot, PlotTip } from "./plot";

export type FrontierModel = {
  id: string;
  name: string;
  provider: string;
  shape: string;
  price: number;
  input: number;
  output: number;
  /** One score per metric, null when the model was not measured on it. */
  scores: (number | null)[];
  frontier: boolean;
  /** Models at least as cheap and at least as good, from the dataset. */
  beatenBy: string[];
};

type Metric = { key: string; label: string; points?: boolean };

const WIDE = { width: 720, height: 500 };
const NARROW = { width: 246, height: 400, char: 6.3 };
/** The handle stands just past its price, so the models at that price stay clear. */
const PAST = 1.7;
/** Its tag hangs over the top left of the model it opens on: where that name can stand. */
const CLEAR: Side[] = ["e", "w", "se", "s"];

/**
 * Price against intelligence. The orange line joins the models nobody beats
 * on both; the budget handle runs along the price axis and stops on real
 * prices only.
 */
export function Frontier({
  fr,
  currency,
  models,
  metrics,
  providers,
}: {
  fr: boolean;
  /** Of every price on the axis. */
  currency: Currency;
  models: FrontierModel[];
  metrics: Metric[];
  providers: Legend[];
}) {
  const [metric, setMetric] = useState(0);
  const [log, setLog] = useState(true);
  const [shown, setShown] = useState<string[]>([]);
  // Opens on the price of the best model: whatever costs more is in the shade.
  const opening = models.reduce((a, b) => (b.scores[0]! > a.scores[0]! ? b : a));
  const [budget, setBudget] = useState(opening.price);
  const [pins, setPins] = useState<string[]>([]);

  const money = (v: number) => price(v, fr, { currency, max: 4 });
  const score = (v: number | null, i = metric) =>
    v === null ? "-" : metrics[i].points ? num(v, fr) : percent(v, fr, 1);

  const measured = models.filter((m) => m.scores[metric] !== null);
  const missing = models.filter((m) => m.scores[metric] === null);
  const kept = (m: FrontierModel) =>
    !shown.length || shown.includes(m.provider);
  const prices = [...new Set(models.map((m) => m.price))].sort((a, b) => a - b);
  const xDomain = frame(prices, log, log ? 0.05 : 0.06);
  const values = measured.map((m) => m.scores[metric]!);
  const yDomain = frame(values, false, 0.08);
  const at = new Map(
    measured.map((m) => [
      m.id,
      {
        x: project(m.price, xDomain),
        y: project(m.scores[metric]!, yDomain),
      },
    ]),
  );
  const order = measured
    .filter(kept)
    .sort((a, b) => a.price - b.price || a.scores[metric]! - b.scores[metric]!)
    .map((m) => m.id);
  const marks = useMarks(order, (id) => setPins((now) => togglePin(now, id)));

  // Every model keeps a slot, so positions glide when the view changes.
  const flat = models.flatMap((m) => {
    const p = at.get(m.id) ?? { x: project(m.price, xDomain), y: 0 };
    return [p.x, p.y];
  });
  const glide = useGlide([...flat, project(budget, xDomain) + PAST]);
  const pos = (id: string) => {
    const i = models.findIndex((m) => m.id === id) * 2;
    return { x: glide[i], y: glide[i + 1] };
  };
  const cut = glide[glide.length - 1];

  const line = models
    .filter((m) => m.frontier)
    .sort((a, b) => a.price - b.price)
    .map((m) => pos(m.id));
  const path = line.map((p) => `${p.x},${100 - p.y}`).join(" ");
  const names = [...measured]
    .sort(
      (a, b) =>
        Number(b.frontier) - Number(a.frontier) ||
        b.scores[metric]! - a.scores[metric]!,
    )
    .map((m) => ({
      id: m.id,
      text: m.name,
      ...at.get(m.id)!,
      ...(m === opening && { must: true, sides: CLEAR }),
    }));
  const ridge =
    metric === 0
      ? models
          .filter((m) => m.frontier)
          .sort((a, b) => a.price - b.price)
          .map((m) => at.get(m.id)!)
      : [];
  const wide = placeLabels(names, { ...WIDE, path: ridge });
  const narrow = placeLabels(names, { ...NARROW, path: ridge });

  const affordable = measured.filter((m) => m.price <= budget);
  const top = Math.max(...affordable.map((m) => m.scores[metric]!));
  const best = affordable
    .filter((m) => m.scores[metric] === top)
    .sort((a, b) => a.price - b.price);

  const tip = (m: FrontierModel): TipData => ({
    title: m.name,
    group: m.provider,
    rows: [
      [metrics[metric].label, score(m.scores[metric])],
      [fr ? "Prix blendé" : "Blended price", money(m.price)],
      [
        fr ? "Entrée / sortie" : "Input / output",
        `${money(m.input)} / ${money(m.output)}`,
      ],
    ],
    note: m.frontier
      ? fr
        ? "Sur la frontière prix / indice"
        : "On the price / index frontier"
      : (fr ? "Battu ou égalé par " : "Beaten or matched by ") +
        m.beatenBy
          .map((id) => models.find((other) => other.id === id)!.name)
          .join(", "),
  });
  const active = models.find((m) => m.id === marks.active);
  const linked = active && metric === 0 ? active.beatenBy : [];

  function snap(handle: number) {
    const at = handle - PAST;
    const closest = prices.reduce((best, p) =>
      Math.abs(project(p, xDomain) - at) < Math.abs(project(best, xDomain) - at)
        ? p
        : best,
    );
    setBudget(closest);
  }

  return (
    <div className="dh-tool">
      <div className="dh-tool-bar">
        <Segments
          label={fr ? "Épreuve" : "Test"}
          options={metrics.map((m, i) => ({ key: String(i), label: m.label }))}
          value={String(metric)}
          onChange={(key) => setMetric(Number(key))}
        />
        <ScaleSwitch fr={fr} log={log} onChange={setLog} />
      </div>
      <Chips
        label={fr ? "Fournisseurs" : "Providers"}
        items={providers}
        value={shown}
        onChange={setShown}
        reset={fr ? "Tout afficher" : "Show all"}
      />
      <div className="dh-tool-split">
        <div>
          <Plot
            className="dh-plot-tall"
            marks={marks}
            points={order.map((id) => ({ id, ...at.get(id)! }))}
            label={
              fr
                ? "Prix blendé et score des modèles. Flèches pour parcourir, Entrée pour épingler."
                : "Blended price and score of each model. Arrow keys to browse, Enter to pin."
            }
            xLabel={
              fr
                ? "Prix blendé, par million de tokens"
                : "Blended price, per million tokens"
            }
            yLabel={metrics[metric].label}
            xTicks={axis(prices, money, xDomain, 11).ticks}
            yTicks={calibrate(values, yDomain, 13).map((v) => ({
              at: project(v, yDomain),
              text: score(v),
            }))}
          >
            <div
              aria-hidden
              className="dh-veil"
              style={{ "--x": cut } as CSSProperties}
            />
            <Canvas>
              {metric === 0 && (
                <>
                  <polygon
                    className="dh-line-area"
                    points={`${line[0].x},100 ${path} ${line[line.length - 1].x},100`}
                  />
                  <polyline className="dh-line" points={path} />
                </>
              )}
              {active &&
                linked.map((id) => (
                  <line
                    key={id}
                    className="dh-tie"
                    x1={pos(active.id).x}
                    y1={100 - pos(active.id).y}
                    x2={pos(id).x}
                    y2={100 - pos(id).y}
                  />
                ))}
            </Canvas>
            {models.map((m) => {
              const p = pos(m.id);
              const off = !kept(m) || m.scores[metric] === null;
              return (
                <Dot
                  key={m.id}
                  marks={marks}
                  id={m.id}
                  x={p.x}
                  y={p.y}
                  shape={m.shape}
                  tone={m.frontier ? "focus" : undefined}
                  side={wide[m.id]}
                  narrow={narrow[m.id]}
                  text={m.name}
                  label={describe(tip(m))}
                  off={off}
                  faded={m.price > budget}
                  picked={pins.includes(m.id)}
                />
              );
            })}
            {active && (
              <>
                <Crosshair
                  {...pos(active.id)}
                  xText={money(active.price)}
                  yText={score(active.scores[metric])}
                />
                <PlotTip tip={tip(active)} {...pos(active.id)} />
              </>
            )}
            <div
              className="dh-budget"
              style={{ "--x": cut } as CSSProperties}
            >
              <span data-flip={cut < 22 ? "right" : undefined}>
                {fr ? "Budget" : "Budget"} {money(budget)}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={project(budget, xDomain) + PAST}
                aria-label={fr ? "Budget maximum" : "Maximum budget"}
                aria-valuetext={money(budget)}
                onChange={(e) => snap(e.target.valueAsNumber)}
                onKeyDown={(e) => {
                  const step = {
                    ArrowRight: 1,
                    ArrowUp: 1,
                    ArrowLeft: -1,
                    ArrowDown: -1,
                  }[e.key];
                  if (!step) return;
                  e.preventDefault();
                  const next = prices.indexOf(budget) + step;
                  setBudget(prices[Math.max(0, Math.min(prices.length - 1, next))]);
                }}
              />
            </div>
          </Plot>
        </div>
        <div className="dh-readout" aria-live="polite">
          <p className="dh-kick">
            {fr ? "Meilleur score jusqu’à" : "Best score up to"} {money(budget)}
          </p>
          <strong>{score(top)}</strong>
          {best.map((m) => (
            <p key={m.id}>
              {m.name}
              <span>
                {m.provider}, {money(m.price)}
              </span>
            </p>
          ))}
          <small>
            {fr
              ? "Déplacez la poignée orange sur l’axe des prix."
              : "Move the orange handle along the price axis."}
          </small>
        </div>
      </div>
      {missing.length > 0 && (
        <p className="dh-hint">
          {(fr ? "Sans score publié sur " : "No published score on ") +
            metrics[metric].label +
            (fr ? " : " : ": ") +
            missing.map((m) => m.name).join(", ")}
        </p>
      )}
      <Compare
        fr={fr}
        hint={
          fr
            ? "Cliquez sur un modèle pour l’épingler, puis sur un deuxième ou un troisième pour les comparer."
            : "Click a model to pin it, then a second or a third to compare them."
        }
        labels={[
          fr ? "Prix blendé" : "Blended price",
          fr ? "Entrée" : "Input",
          fr ? "Sortie" : "Output",
          ...metrics.map((m) => m.label),
        ]}
        maxima={[
          Math.max(...prices),
          Math.max(...models.map((m) => m.input)),
          Math.max(...models.map((m) => m.output)),
          ...metrics.map((m, i) =>
            m.points ? Math.max(...models.map((x) => x.scores[i] ?? 0)) : 100,
          ),
        ]}
        items={pins.map((id) => {
          const m = models.find((model) => model.id === id)!;
          return {
            id,
            name: m.name,
            group: m.provider,
            shape: m.shape,
            cells: [
              { value: m.price, text: money(m.price) },
              { value: m.input, text: money(m.input) },
              { value: m.output, text: money(m.output) },
              ...m.scores.map((v, i) => ({ value: v, text: score(v, i) })),
            ],
          };
        })}
        onRemove={(id) => setPins((now) => now.filter((pin) => pin !== id))}
      />
    </div>
  );
}
