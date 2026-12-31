import { QUIVR_STARS } from "@/lib/quivr-stars";

/**
 * Quivr's real star history on GitHub (src/lib/quivr-stars.ts) as one thick
 * orange line, with the moments of the story numbered on it. The numbers are
 * HTML laid over the drawing, so they keep their size while the curve
 * stretches to any width; the story itself is told by the list below.
 */

const DAY = 86_400_000;
const START = Date.parse("2023-04-20");
const END = Date.parse("2026-12-31");
const TOP = 42_000;

const left = (day: string) => ((Date.parse(day) - START) / (END - START)) * 100;
const top = (stars: number) => 100 - (stars / TOP) * 100;

/** The count on a given day, read between the two nearest samples. */
function starsOn(day: string): number {
  const at = Date.parse(day);
  const next = QUIVR_STARS.findIndex(([d]) => Date.parse(d) >= at);
  if (next <= 0) return next === 0 ? QUIVR_STARS[0][1] : QUIVR_STARS[QUIVR_STARS.length - 1][1];
  const [d0, s0] = QUIVR_STARS[next - 1];
  const [d1, s1] = QUIVR_STARS[next];
  const span = Math.max(DAY, Date.parse(d1) - Date.parse(d0));
  return s0 + ((at - Date.parse(d0)) / span) * (s1 - s0);
}

export function StarCurve({ moments, alt, unit }: { moments: readonly string[]; alt: string; unit: string }) {
  const line = QUIVR_STARS.map(([day, stars], i) => `${i ? "L" : "M"}${left(day).toFixed(3)} ${top(stars).toFixed(3)}`).join(" ");

  return (
    <div role="img" aria-label={alt} className="relative h-[210px] sm:h-[260px] lg:h-[300px]">
      {[20_000, 40_000].map((stars) => (
        <div key={stars} className="absolute inset-x-0 border-t border-border" style={{ top: `${top(stars)}%` }}>
          {/* Each label on the side the curve leaves free. */}
          <span className={`absolute top-2 font-mono text-[11px] tracking-[0.06em] text-muted-foreground ${stars === 20_000 ? "right-0" : "left-0"}`}>
            {stars / 1000}k {unit}
          </span>
        </div>
      ))}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={line} className="fill-none stroke-brand" strokeWidth={5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 border-t border-border-strong" />
      {moments.map((day, i) => (
        <span
          key={day}
          className="absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[2px] bg-foreground font-mono text-[13px] font-semibold text-background"
          style={{ left: `${left(day)}%`, top: `${top(starsOn(day))}%` }}
        >
          {i + 1}
        </span>
      ))}
    </div>
  );
}
