"use client";
import { useState, type CSSProperties } from "react";
import { num, price, type Currency } from "@/lib/data-format";
import { closest, monthlyCost, readings } from "@/lib/data-viz";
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
const volumes = (min: number, max: number) =>
  readings(60, (part) => {
    const raw = min * Math.pow(max / min, part);
    const unit = raw < 10 ? 0.5 : raw < 50 ? 1 : raw < 200 ? 5 : 10;
    return Math.max(min, Math.min(max, Math.round(raw / unit) * unit));
  });
const DIAL = { input: volumes(1, 1000), output: volumes(0.5, 250) };

/**
 * A scenario, not data: published rates times the volume the reader sets.
 * Rows glide to their new rank as the dials turn; one model can be followed.
 */
export function Bill({
  fr,
  currency,
  models,
  presets,
  caveat,
}: {
  fr: boolean;
  /** Of the published rates, hence of the bill. */
  currency: Currency;
  models: Model[];
  presets: Preset[];
  caveat: React.ReactNode;
}) {
  const [use, setUse] = useState({ input: presets[1].input, output: presets[1].output });
  const [followed, setFollowed] = useState(models[0].id);
  const cost = (m: Model) => monthlyCost(m, use);
  const money = (v: number) => price(v, fr, { currency });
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
      [fr ? "Lecture" : "Reading", money(use.input * m.input)],
      [fr ? "Écriture" : "Writing", money(use.output * m.output)],
      [fr ? "Total simulé" : "Simulated total", money(cost(m))],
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
            max={DIAL[key].length - 1}
            step={1}
            value={closest(DIAL[key], use[key])}
            text={tokens(use[key])}
            onChange={(at) => setUse({ ...use, [key]: DIAL[key][at] })}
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
                  <b>{money(cost(m))}</b> {month}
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
