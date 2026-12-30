import type { CSSProperties, ReactNode } from "react";

/** One whole, and the part taken off it: a grant, the time saved on a task. */
export function Cut({
  whole,
  off,
  left,
}: {
  whole: { text: ReactNode; label: ReactNode };
  /** Share taken off, in percent. */
  off: { share: number; text: ReactNode; label: ReactNode };
  left: { text?: ReactNode; label: ReactNode };
}) {
  return (
    <dl className="dh-cut" style={{ "--off": off.share } as CSSProperties}>
      <div>
        <dt>{whole.label}</dt>
        <dd>{whole.text}</dd>
      </div>
      <div>
        <dt>{left.label}</dt>
        {left.text && <dd>{left.text}</dd>}
      </div>
      <div>
        <dt>{off.label}</dt>
        <dd>{off.text}</dd>
      </div>
    </dl>
  );
}
