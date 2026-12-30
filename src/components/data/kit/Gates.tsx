"use client";
import { useState, type CSSProperties } from "react";
import { magnitude, num } from "@/lib/data-format";
import { project } from "@/lib/data-scale";
import { Dial, Glyph } from "./core";

export type Gate = {
  id: string;
  name: string;
  licence: string;
  shape?: string;
  /** Audience beyond which the clause applies, in millions. */
  from?: number;
  /** What the clause asks, or why there is none. */
  text: string;
  /** A condition that does not depend on the audience. */
  other?: boolean;
};

const STEPS = 100;

/**
 * Licences as lanes along an audience axis: free to run, until a gate. The
 * cursor tells which clauses a product of that size would meet.
 */
export function Gates({
  fr,
  gates,
  axis,
}: {
  fr: boolean;
  gates: Gate[];
  axis: { min: number; max: number; label: string };
}) {
  const [step, setStep] = useState(40);
  const domain = { min: axis.min, max: axis.max, log: true };
  const raw = axis.min * Math.pow(axis.max / axis.min, step / STEPS);
  const unit = Math.pow(10, Math.floor(Math.log10(raw)) - 1) * 5;
  const size = Math.min(axis.max, Math.round(raw / unit) * unit);
  const at = project(size, domain);
  const million = (v: number) =>
    (v < 1000 ? num(v, fr) : num(v / 1000, fr)) +
    (fr ? "\u00a0" : "") +
    magnitude(v < 1000 ? "M" : "B", fr);
  return (
    <div className="dh-tool">
      <div data-simulated>
        <Dial
          label={axis.label}
          min={0}
          max={STEPS}
          step={1}
          value={step}
          text={million(size)}
          onChange={setStep}
        />
      </div>
      <ul className="dh-gates" style={{ "--x": at } as CSSProperties}>
        {gates.map((gate) => {
          const met = gate.from !== undefined && size > gate.from;
          return (
            <li
              key={gate.id}
              data-met={met || undefined}
              data-other={gate.other || undefined}
            >
              <p>
                <Glyph shape={gate.shape} />
                <span>
                  <b>{gate.name}</b>
                  <small>{gate.licence}</small>
                </span>
              </p>
              <div aria-hidden className="dh-track">
                <i style={{ "--to": gate.from ? project(gate.from, domain) : 100 } as CSSProperties} />
                {gate.from !== undefined && (
                  <s
                    data-flip={project(gate.from, domain) > 85 || undefined}
                    style={{ "--at": project(gate.from, domain) } as CSSProperties}
                  >
                    {million(gate.from)}
                  </s>
                )}
              </div>
              <p>
                <b>
                  {met
                    ? fr
                      ? "Clause"
                      : "Clause applies"
                    : gate.other
                      ? fr
                        ? "Selon l’activité"
                        : "Depends on use"
                      : fr
                        ? "Libre"
                        : "Free"}
                </b>
                <small>{gate.text}</small>
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
