import type { CSSProperties } from "react";

/** The steps of a frontier: what each extra budget buys. Static on purpose. */
export function Stairs({
  steps,
  max,
}: {
  steps: { id: string; name: string; group: string; value: number; text: string; cost: string }[];
  max: number;
}) {
  return (
    <ol className="dh-stairs">
      {steps.map((step) => (
        <li key={step.id} style={{ "--h": step.value / max } as CSSProperties}>
          <a href={"#" + step.id}>
            <b>{step.text}</b>
            <i aria-hidden />
            <strong>{step.cost}</strong>
            <span>{step.name}</span>
            <small>{step.group}</small>
          </a>
        </li>
      ))}
    </ol>
  );
}
