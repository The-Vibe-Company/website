import { teamAvatar, type TeamMemberKey } from "@/lib/team";

/**
 * The careers drawn as lines on one time axis, meeting at The Vibe Company:
 * Stan's and Antoine's join at Quivr in 2023, Victor's and Baptiste's come in
 * later. Paper lines while the paths are apart, orange once they are shared.
 * Jobs are named above a line, studies below it. Decorative for assistive
 * tech beyond its label: every step is written out in the cards that follow.
 */

const FIRST_YEAR = 2016;
const LAST_YEAR = 2027;
const x = (year: number) => 60 + (year - FIRST_YEAR) * 106;

const QUIVR_Y = 136;
const VIBE_Y = 214;

/** `bare`: named beside the portrait that opens the line. `undated`: the CV
 *  gives no start year, so the label sits on the line with no mark. */
type Stop = { year: number; label: string; study?: boolean; bare?: boolean; undated?: boolean };
type Lane = { key: TeamMemberKey; name: string; y: number; start: number; d: string; stops: Stop[] };

export function TeamMap({ t }: { t: (key: string) => string }) {
  const lanes: Lane[] = [
    {
      key: "stan",
      name: "Stan",
      y: 92,
      start: 2017,
      d: `M${x(2017)} 92 H${x(2022.4)} C ${x(2022.75)} 92, ${x(2022.7)} ${QUIVR_Y}, ${x(2023)} ${QUIVR_Y}`,
      stops: [
        { year: 2017, label: "Natixis", bare: true },
        { year: 2021, label: t("padok"), undated: true },
        { year: 2020, label: "EPITA", study: true },
      ],
    },
    {
      key: "antoine",
      name: "Antoine",
      y: 180,
      start: 2016,
      d: `M${x(2016)} 180 H${x(2022.4)} C ${x(2022.75)} 180, ${x(2022.7)} ${QUIVR_Y}, ${x(2023)} ${QUIVR_Y}`,
      stops: [
        { year: 2016, label: t("sorbonne"), study: true, bare: true },
        { year: 2018, label: "IBM" },
        { year: 2021, label: "Stockly" },
        { year: 2021, label: "EPITA", study: true },
      ],
    },
    {
      key: "victor",
      name: "Victor",
      y: 292,
      start: 2019,
      d: `M${x(2019)} 292 H${x(2025.4)} C ${x(2025.8)} 292, ${x(2025.65)} ${VIBE_Y}, ${x(2026)} ${VIBE_Y}`,
      stops: [
        { year: 2019, label: "Kedge Business School", study: true, bare: true },
        { year: 2023, label: "Stockly" },
        { year: 2025, label: "CMR" },
      ],
    },
    {
      key: "baptiste",
      name: "Baptiste",
      y: 384,
      start: 2016,
      d: `M${x(2016)} 384 H${x(2026.3)} C ${x(2026.8)} 384, ${x(2026.6)} ${VIBE_Y}, ${x(2027)} ${VIBE_Y}`,
      stops: [
        { year: 2016, label: "ESTP", study: true, bare: true },
        { year: 2019, label: "KPMG" },
        { year: 2023, label: "Engel & Völkers" },
        { year: 2025, label: "MEOGROUP" },
      ],
    },
  ];
  const years = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
  const shared = `M${x(2023)} ${QUIVR_Y} H${x(2025.4)} C ${x(2025.8)} ${QUIVR_Y}, ${x(2025.65)} ${VIBE_Y}, ${x(2026)} ${VIBE_Y} H1300`;

  return (
    <svg viewBox="0 0 1312 440" role="img" aria-label={t("alt")} className="block h-auto w-full">
      {years.map((year) => (
        <g key={year}>
          <path d={`M${x(year)} 36 V428`} className="stroke-border" strokeWidth={1} />
          <text x={x(year)} y={20} textAnchor="middle" className="fill-muted-foreground font-mono text-[12px] tracking-[0.1em]">
            {year}
          </text>
        </g>
      ))}

      {lanes.map((lane) => (
        <path key={lane.key} d={lane.d} className="fill-none stroke-muted-foreground" strokeWidth={2} />
      ))}
      <path d={shared} pathLength={100} className="fill-none stroke-brand" strokeWidth={5} />
      <path d={shared} pathLength={100} className="team-map-spark fill-none stroke-foreground" strokeWidth={5} />

      {lanes.map((lane) => (
        <g key={lane.key}>
          {lane.stops.map((stop) => (
            <g key={stop.label}>
              {stop.bare || stop.undated ? null : (
                <rect x={x(stop.year) - 5} y={lane.y - 5} width={10} height={10} className="fill-foreground" />
              )}
              <text
                x={x(stop.year) + (stop.bare ? 34 : 0)}
                y={lane.y + (stop.study ? 26 : -16)}
                className={stop.study ? "fill-muted-foreground text-[13px]" : "fill-foreground text-[15px] font-semibold"}
              >
                {stop.label}
              </text>
            </g>
          ))}
          <clipPath id={`team-map-${lane.key}`}>
            <circle cx={x(lane.start)} cy={lane.y} r={24} />
          </clipPath>
          <image
            href={teamAvatar(lane.key)}
            x={x(lane.start) - 24}
            y={lane.y - 24}
            width={48}
            height={48}
            clipPath={`url(#team-map-${lane.key})`}
          />
          <circle cx={x(lane.start)} cy={lane.y} r={24} className="fill-none stroke-border-strong" strokeWidth={1.5} />
          <text x={x(lane.start)} y={lane.y + 42} textAnchor="middle" className="fill-foreground text-[13px] font-semibold">
            {lane.name}
          </text>
        </g>
      ))}

      <rect x={x(2023) - 7} y={QUIVR_Y - 7} width={14} height={14} className="fill-brand" />
      <text x={x(2023) + 4} y={QUIVR_Y - 18} className="fill-foreground text-[18px] font-bold">
        Quivr
      </text>
      <rect x={x(2024.1) - 6} y={QUIVR_Y - 6} width={12} height={12} className="fill-brand" />
      <text x={x(2024.1)} y={QUIVR_Y - 18} className="fill-foreground text-[15px] font-semibold">
        Y Combinator
      </text>
      <rect x={x(2026) - 9} y={VIBE_Y - 9} width={18} height={18} className="fill-brand" />
      <text x={x(2026) + 6} y={VIBE_Y - 22} className="fill-foreground text-[20px] font-bold tracking-[-0.02em]">
        The Vibe Company
      </text>
      <rect x={x(2027) - 6} y={VIBE_Y - 6} width={12} height={12} className="fill-brand" />
    </svg>
  );
}
