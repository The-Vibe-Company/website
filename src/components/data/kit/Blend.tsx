"use client";
import { useState, type CSSProperties } from "react";
import { price, type Currency } from "@/lib/data-format";

type Model = { id: string; name: string; input: number; output: number; blend: number };

/** The 3:1 blend, one block per million tokens: three read, one written. */
export function Blend({
  fr,
  currency,
  models,
  weight,
}: {
  fr: boolean;
  /** Of every rate shown. */
  currency: Currency;
  models: Model[];
  /** Input tokens for one output token, as the dataset states it. */
  weight: number;
}) {
  const [id, setId] = useState(models[0].id);
  const model = models.find((m) => m.id === id)!;
  const money = (v: number) => price(v, fr, { currency, max: 4 });
  const most = Math.max(model.input, model.output);
  const blocks = [
    ...Array.from({ length: weight }, () => ({
      name: fr ? "Entrée" : "Input",
      value: model.input,
      out: false,
    })),
    { name: fr ? "Sortie" : "Output", value: model.output, out: true },
  ];
  return (
    <div className="dh-tool">
      <label className="dh-pick">
        <span>{fr ? "Modèle" : "Model"}</span>
        <select value={id} onChange={(e) => setId(e.target.value)}>
          {models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <div
        className="dh-blend"
        style={{ "--level": model.blend / most } as CSSProperties}
      >
        {blocks.map((block, i) => (
          <div key={i} data-out={block.out || undefined}>
            <i
              aria-hidden
              style={{ "--h": block.value / most } as CSSProperties}
            />
            <b>{money(block.value)}</b>
            <span>{block.name}</span>
          </div>
        ))}
        <p aria-hidden />
      </div>
      <p className="dh-formula" aria-live="polite">
        ({weight} × {money(model.input)} + {money(model.output)}) / {blocks.length} ={" "}
        <b>{money(model.blend)}</b>
      </p>
    </div>
  );
}
