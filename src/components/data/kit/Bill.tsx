"use client";
import { useState, type CSSProperties } from "react";
import { num, price } from "@/lib/data-format";
import { monthlyCost } from "@/lib/data-viz";
import { Dial, Glyph, Segments, Tip, describe, useMarks, type TipData } from "./core";

type Model = {
  id: string;
  name: string;
  provider: string;
  shape: string;
  input: number;
  output: number;
};
type Preset = { label: string; input: number; output: number };

/** The dials are logarithmic: a prototype and a support desk share them. */
const STEPS = 60;
const RANGE = { input: [1, 1000], output: [0.5, 250] } as const;
const volume = (step: number, [min, max]: readonly [number, number]) => {
  const raw = min * Math.pow(max / min, step / STEPS);
  const unit = raw < 10 ? 0.5 : raw < 50 ? 1 : raw < 200 ? 5 : 10;
  return Math.max(min, Math.min(max, Math.round(raw / unit) * unit));
};
const step = (v: number, [min, max]: readonly [number, number]) =>
  Math.round((STEPS * Math.log(v / min)) / Math.log(max / min));

/**
 * A scenario, not data: published rates times the volume the reader sets.
 * Rows glide to their new rank as the dials turn; one model can be followed.
 */
export function Bill({
  fr,
  models,
  presets,
  caveat,
}: {
  fr: boolean;
  models: Model[];
  presets: Preset[];
  caveat: React.ReactNode;
}) {
  const [use, setUse] = useState({ input: presets[1].input, output: presets[1].output });
  const [followed, setFollowed] = useState(models[0].id);
  const cost = (m: Model) => monthlyCost(m, use);
  const usd = (v: number) => price(v, fr, { min: 2 });
  const sorted = [...models].sort((a, b) => cost(a) - cost(b));
  const order = sorted.map((m) => m.id);
  const most = cost(sorted[sorted.length - 1]);
  const marks = useMarks(order, setFollowed);
  const tokens = (v: number) => num(v, fr) + (fr ? " M tokens" : "M tokens");
  const month = fr ? "/ mois" : "/ month";
  const preset = presets.findIndex(
    (p) => p.input === use.input && p.output === use.output,
  );
  const tip = (m: Model): TipData => ({
    title: m.name,
    group: m.provider,
    rows: [
      [fr ? "Lecture" : "Reading", usd(use.input * m.input)],
      [fr ? "Écriture" : "Writing", usd(use.output * m.output)],
      [fr ? "Total simulé" : "Simulated total", usd(cost(m))],
    ],
  });
  return (
    <div className="dh-tool" data-simulated>
      <Segments
        label={fr ? "Scénarios" : "Scenarios"}
        options={presets.map((p, i) => ({ key: String(i), label: p.label }))}
        value={String(preset)}
        onChange={(key) => {
          const { input, output } = presets[Number(key)];
          setUse({ input, output });
        }}
      />
      <div className="dh-dials">
        {(["input", "output"] as const).map((key) => (
          <Dial
            key={key}
            label={
              key === "input"
                ? fr
                  ? "Le modèle lit, par mois"
                  : "The model reads, per month"
                : fr
                  ? "Le modèle écrit, par mois"
                  : "The model writes, per month"
            }
            min={0}
            max={STEPS}
            step={1}
            value={step(use[key], RANGE[key])}
            text={tokens(use[key])}
            onChange={(s) => setUse({ ...use, [key]: volume(s, RANGE[key]) })}
          />
        ))}
      </div>
      <div
        {...marks.group}
        role="group"
        aria-label={
          fr
            ? "Facture mensuelle simulée par modèle"
            : "Simulated monthly bill per model"
        }
        className="dh-rows dh-bill"
        style={{ "--n": models.length } as CSSProperties}
      >
        <div className="dh-rows-list">
          {models.map((m) => {
            const i = order.indexOf(m.id);
            const active = marks.active === m.id;
            return (
              <div
                key={m.id}
                className="dh-row"
                data-tone={m.id === followed ? "focus" : "peer"}
                data-active={active || undefined}
                data-up={i > models.length - 5 || undefined}
                style={
                  {
                    "--i": i,
                    "--v": (100 * cost(m)) / most,
                  } as CSSProperties
                }
              >
                <button
                  {...marks.mark(m.id)}
                  aria-pressed={m.id === followed}
                  aria-label={describe(tip(m))}
                />
                <p>
                  <Glyph shape={m.shape} />
                  <span>{m.name}</span>
                </p>
                <div aria-hidden className="dh-track">
                  <i className="dh-bar" />
                </div>
                <p className="dh-value">
                  <b>{usd(cost(m))}</b> {month}
                </p>
                {active && <Tip tip={tip(m)} />}
              </div>
            );
          })}
        </div>
      </div>
      <p className="dh-hint">{caveat}</p>
    </div>
  );
}
