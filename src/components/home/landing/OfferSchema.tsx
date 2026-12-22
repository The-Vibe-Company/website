import { cn } from "@/lib/design-system";

/**
 * One small line drawing per offer, in the deck's language: ink outlines,
 * orange curves, one word per part. They say how the offer works (a mockup
 * becomes code, then a live product; a product kept in a loop of care; one
 * skill shared by a whole team) and never stand in for a real screen. A
 * short orange dash runs along each curve, still with reduced motion.
 */

export type OfferKey = "build" | "maintain" | "train";

const INK = "fill-none stroke-foreground";
const SOFT = "fill-none stroke-border-strong";
const LABEL = "fill-muted-foreground font-mono text-[11.5px] tracking-[0.04em]";

/** An orange curve, with the dash that travels along it. */
function Flow({ d, delay = 0 }: { d: string; delay?: number }) {
  return (
    <>
      <path d={d} pathLength={100} className="schema-line fill-none stroke-brand" strokeWidth={1.75} />
      <path
        d={d}
        pathLength={100}
        className="schema-flow fill-none stroke-brand"
        strokeWidth={3.5}
        style={{ animationDelay: `${delay}s` }}
      />
    </>
  );
}

function Label({ x, y, anchor = "middle", children }: { x: number; y: number; anchor?: "start" | "middle" | "end"; children: string }) {
  return (
    <text x={x} y={y} textAnchor={anchor} className={LABEL}>
      {children}
    </text>
  );
}

/** Mockup, code, live: the same screen three times, more finished each time. */
function Build({ label }: { label: (key: string) => string }) {
  return (
    <>
      <Flow d="M88 62 C 100 22, 124 22, 136 62" />
      <Flow d="M224 62 C 236 22, 260 22, 272 62" delay={1.2} />

      <g strokeWidth={1.5}>
        <rect x={4} y={62} width={84} height={66} rx={3} className={INK} strokeDasharray="4 4" />
        <path d="M14 76h30M14 92h64v26H14z M14 92l64 26 M78 92l-64 26" className={SOFT} />

        <rect x={138} y={62} width={84} height={66} rx={3} className={cn(INK, "fill-card")} />
        <path d="M166 84l-11 11 11 11 M194 84l11 11-11 11" className={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M185 80l-10 30" className="fill-none stroke-brand" strokeWidth={2} strokeLinecap="round" />

        <rect x={272} y={62} width={84} height={66} rx={3} className="fill-foreground stroke-foreground" />
        <path d="M282 76h26" className="fill-none stroke-card" strokeWidth={3} />
        <rect x={282} y={88} width={36} height={30} className="fill-brand" />
        <path d="M326 91h20 M326 101h20 M326 111h12" className="fill-none stroke-card" strokeOpacity={0.55} strokeWidth={3} />
      </g>

      <Label x={46} y={154}>{label("mockup")}</Label>
      <Label x={180} y={154}>{label("code")}</Label>
      <Label x={314} y={154}>{label("live")}</Label>
    </>
  );
}

/** The product in the middle of a loop: watched, improved, fixed. */
function Maintain({ label }: { label: (key: string) => string }) {
  return (
    <>
      <Flow d="M180 34 C 232 34, 266 62, 266 94 C 266 126, 232 152, 180 152 C 128 152, 94 126, 94 94 C 94 62, 128 34, 180 34" />

      <g strokeWidth={1.5}>
        <rect x={142} y={66} width={76} height={56} rx={3} className="fill-foreground stroke-foreground" />
        <path d="M151 78h20" className="fill-none stroke-card" strokeWidth={3} />
        <rect x={151} y={88} width={26} height={25} className="fill-brand" />
        <path d="M185 91h24 M185 101h24 M185 111h14" className="fill-none stroke-card" strokeOpacity={0.55} strokeWidth={3} />

        {[
          { x: 180, y: 34, icon: "M-8 1h4l3-7 4 12 3-5h3" },
          { x: 266, y: 94, icon: "M0 -7v14 M-7 0h14" },
          { x: 94, y: 94, icon: "M-7 0l5 5 9-10" },
        ].map(({ x, y, icon }) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <rect x={-15} y={-15} width={30} height={30} rx={3} className={cn(INK, "fill-card")} />
            <path d={icon} className={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
      </g>

      <Label x={204} y={18} anchor="start">{label("watch")}</Label>
      <Label x={290} y={98} anchor="start">{label("improve")}</Label>
      <Label x={70} y={98} anchor="end">{label("fix")}</Label>
    </>
  );
}

/** One skill, written once, used by everyone. */
function Train({ label }: { label: (key: string) => string }) {
  const people = [30, 77, 124];
  return (
    <>
      {people.map((y, i) => (
        <Flow key={y} d={`M108 78 C 190 78, 196 ${y}, 280 ${y}`} delay={i * 0.5} />
      ))}

      <g strokeWidth={1.5}>
        <path d="M28 34h58l20 20v74H28z" className={cn(INK, "fill-card")} strokeLinejoin="round" />
        <path d="M86 34v20h20" className={INK} strokeLinejoin="round" />
        <rect x={40} y={50} width={12} height={12} className="fill-brand" />
        <path d="M40 78h54 M40 91h54 M40 104h54 M40 117h32" className={SOFT} strokeWidth={3} />

        {people.map((y) => (
          <g key={y} transform={`translate(300 ${y})`}>
            <circle r={19} className={cn(INK, "fill-card")} />
            <circle cy={-4.5} r={5} className="fill-foreground" />
            <path d="M-9.5 10.5a9.5 8.5 0 0 1 19 0z" className="fill-foreground" />
          </g>
        ))}
      </g>

      <Label x={67} y={154}>{label("skill")}</Label>
      <Label x={300} y={163}>{label("team")}</Label>
    </>
  );
}

const DRAWINGS = { build: Build, maintain: Maintain, train: Train };

export function OfferSchema({ offer, label, className }: { offer: OfferKey; label: (key: string) => string; className?: string }) {
  const Drawing = DRAWINGS[offer];
  return (
    <svg viewBox="0 0 360 170" aria-hidden="true" className={cn("block h-auto w-full max-w-[420px]", className)}>
      <Drawing label={label} />
    </svg>
  );
}
