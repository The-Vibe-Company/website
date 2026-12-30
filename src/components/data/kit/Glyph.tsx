export type Shape =
  | "circle"
  | "square"
  | "diamond"
  | "up"
  | "down"
  | "ring"
  | "star"
  | "cross"
  | "outline-square"
  | "outline-diamond"
  | "outline-up"
  | "outline-down";

/** The marker of a provider. The shape names it, so colour never has to. */
export function Glyph({ shape = "circle" }: { shape?: Shape | string }) {
  const outline = shape === "ring" || shape.startsWith("outline");
  return (
    <svg
      aria-hidden
      className="dh-glyph"
      viewBox="-8 -8 16 16"
      width="16"
      height="16"
      data-outline={outline || undefined}
    >
      {shape.includes("square") ? (
        <rect x="-4.6" y="-4.6" width="9.2" height="9.2" />
      ) : shape.includes("diamond") ? (
        <path d="M0-6.6 6.6 0 0 6.6-6.6 0Z" />
      ) : shape.includes("up") ? (
        <path d="M0-6 5.8 4.6H-5.8Z" />
      ) : shape.includes("down") ? (
        <path d="M0 6 5.8-4.6H-5.8Z" />
      ) : shape === "star" ? (
        <path d="M0-7.4 2-2 7.4 0 2 2 0 7.4-2 2-7.4 0-2-2Z" />
      ) : shape === "cross" ? (
        <path d="M-5.6-3.4-3.4-5.6 0-2.2 3.4-5.6 5.6-3.4 2.2 0 5.6 3.4 3.4 5.6 0 2.2-3.4 5.6-5.6 3.4-2.2 0Z" />
      ) : (
        <circle r="5.2" />
      )}
    </svg>
  );
}
