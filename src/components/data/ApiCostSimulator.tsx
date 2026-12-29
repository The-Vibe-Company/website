"use client";
import { useState } from "react";
import { money, monthlyCost, presets, type ApiPrice } from "@/lib/data-viz";
import { Bars, Pin, Segments } from "./Controls";
export function ApiCostSimulator({
  stats,
  fr,
}: {
  stats: ApiPrice[];
  fr: boolean;
}) {
  const [volume, set] = useState({
    input: presets[1].input,
    output: presets[1].output,
  });
  const cost = (s: ApiPrice) => monthlyCost(s, volume.input, volume.output);
  const sorted = [...stats].sort((a, b) => cost(a) - cost(b));
  const last = sorted.at(-1);
  if (!last) return null;
  const max = cost(last);
  return (
    <>
      <Segments
        labels={presets.map((p) => (fr ? p.fr : p.en))}
        index={presets.findIndex(
          (p) => p.input === volume.input && p.output === volume.output,
        )}
        change={(i) => set(presets[i])}
      />
      <div className="grid gap-5 md:grid-cols-2 my-5">
        {(["input", "output"] as const).map((key) => {
          const input = key === "input",
            min = input ? 1 : 0.5,
            max = input ? 1000 : 250;
          const label =
            (input ? (fr ? "Entrée" : "Input") : fr ? "Sortie" : "Output") +
            " (M tokens)";
          const props = {
            min,
            max,
            step: min,
            value: volume[key],
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
              const v = e.target.valueAsNumber;
              set({
                ...volume,
                [key]: Number.isFinite(v)
                  ? Math.max(min, Math.min(max, v))
                  : min,
              });
            },
          };
          return (
            <div
              className="grid grid-cols-[1fr_6rem] items-center gap-x-4"
              key={key}
            >
              <span>{label}</span>
              <input type="number" aria-label={label} {...props} />
              <input
                className="col-span-2 w-full accent-brand"
                type="range"
                aria-label={label}
                {...props}
              />
            </div>
          );
        })}
      </div>
      {sorted.map((s) => (
        <div key={s.id} className="dh-rank">
          <span>{s.model}</span>
          <div>
            <Bars s={s} values={[cost(s) / max]} />
            <small>
              {money(volume.input * s.valueInput, fr)} +{" "}
              {money(volume.output * s.valueOutput, fr)}
            </small>
          </div>
          <div>
            {money(cost(s), fr)}
            {fr ? " / mois" : " / month"} · {money(cost(s) * 12, fr)}
            {fr ? " / an" : " / year"}
            <small className="block">
              {((cost(s) / max - 1) * 100).toLocaleString(fr ? "fr" : "en", {
                maximumFractionDigits: 1,
              })}{" "}
              % vs {last.model}
            </small>
          </div>
          <Pin stat={s} />
        </div>
      ))}
      <p className="dh-caption">
        {fr
          ? "Tarifs Standard vérifiés le 28 décembre 2026, hors remises cache et Batch et hors contexte long. OpenAI GPT-6.3 Astra, Anthropic Claude et Google Gemini proposent -50 % en Batch (voir Remises). DeepSeek V4 Pro et V4.1 Flash au tarif heures creuses, prix doublés en heures pleines."
          : "Standard rates verified December 28, 2026. Excludes cache and Batch discounts and long context. OpenAI GPT-6.3 Astra, Anthropic Claude and Google Gemini offer -50% for Batch (see Discounts). DeepSeek V4 Pro and V4.1 Flash use off-peak pricing. Peak rates are double."}{" "}
        <a
          className="underline"
          href="https://api-docs.deepseek.com/quick_start/pricing"
        >
          {fr ? "Note officielle" : "Official note"}
        </a>
      </p>
    </>
  );
}
