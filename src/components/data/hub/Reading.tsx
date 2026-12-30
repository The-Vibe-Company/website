"use client";
import { Fragment, useMemo, type ReactNode } from "react";
import { inDisc, TYPE, type Measure } from "@/lib/data-disc";

/** Measures words in the fonts a node inherits, whichever of them has loaded. */
export function ruler(node: Element): Measure {
  const style = getComputedStyle(node);
  const [sans, mono] = [style.fontFamily, style.getPropertyValue("--mono")];
  const context = document.createElement("canvas").getContext("2d")!;
  return (part, words, size) => {
    const { mono: fixed, weight, tracking, spacing } = TYPE[part];
    context.font = `${weight} ${size}px ${fixed ? mono : sans}`;
    return words.map((word) => {
      const spaces = word.match(/[ \u00a0]/g)?.length ?? 0;
      return context.measureText(word).width + size * (tracking * word.length + spacing * spaces);
    });
  };
}

/** The disc a reading has to itself, and what its words are measured with. */
export type Room = { radius: number; measure: Measure };

/** A figure and what it measures, whole, line by line inside the disc. */
export function Reading({
  figure,
  label,
  link,
  room,
}: {
  figure: string;
  label: string;
  /** The words of the link that closes the reading, and the link itself. */
  link?: { text: string; draw: (text: string) => ReactNode };
  room: Room;
}) {
  const words = link?.text;
  const set = useMemo(
    () => inDisc({ figure, label, link: words }, room.radius, room.measure),
    [figure, label, words, room],
  );
  if (!set) return null;
  return (
    <div className="dh-orb-say">
      {set.map(({ part, size, lines, over }) => {
        const { weight, leading, tracking, spacing } = TYPE[part];
        return (
          <p
            key={part}
            data-part={part}
            style={{
              marginTop: over,
              fontSize: size,
              fontWeight: weight,
              lineHeight: leading,
              letterSpacing: `${tracking}em`,
              wordSpacing: `${spacing}em`,
            }}
          >
            {part === "link"
              ? link!.draw(lines[0])
              : lines.map((line, i) => (
                  <Fragment key={i}>
                    {i > 0 && <br />}
                    {line}
                  </Fragment>
                ))}
          </p>
        );
      })}
    </div>
  );
}
