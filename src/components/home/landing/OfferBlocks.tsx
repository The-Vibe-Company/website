/**
 * The three offers told with one construction in blocks: a building going up,
 * its orange block coming down into place (development); the finished building,
 * one block drawn out to be replaced (maintenance); one orange tower whose
 * colour spreads to every block around it, the nearest first (training). Decorative: the card's
 * text says it all. The orange block moves a little, still with reduced motion.
 *
 * Everything is computed from a grid of unit cubes in isometric view, painted
 * back to front. Colours are fixed: it is an illustration, not a surface.
 */

export type OfferKey = "build" | "maintain" | "train";

export const UNIT = 30;
export const DX = 0.866 * UNIT;
export const DY = 0.5 * UNIT;
/** Faces lit from above, then the left, the right in shadow. */
export const FACES = {
  paper: ["#ffffff", "#d8d1c4", "#bfb7a8"],
  ink: ["#3a3937", "#0c0c0d", "#1d1c1b"],
  orange: ["#ff9d55", "#f27313", "#c4560a"],
} as const;

type Tone = keyof typeof FACES;
type Cube = { x: number; y: number; z: number; tone: Tone; h?: number };
export type Point = readonly [number, number];
type Origin = Point;

export const facePath = (points: Point[]) => `M${points.map(([a, b]) => `${a.toFixed(2)} ${b.toFixed(2)}`).join("L")}Z`;

function CubeFaces({ cube, origin }: { cube: Cube; origin: Origin }) {
  const { x, y, z, tone, h = 1 } = cube;
  const cx = origin[0] + (x - y) * DX;
  const cy = origin[1] + (x + y) * DY - z * UNIT;
  const e = UNIT * h;
  const [top, left, right] = FACES[tone];
  const faces: [string, Point[]][] = [
    [left, [[cx - DX, cy + DY - e], [cx, cy + 2 * DY - e], [cx, cy + 2 * DY], [cx - DX, cy + DY]]],
    [right, [[cx + DX, cy + DY - e], [cx, cy + 2 * DY - e], [cx, cy + 2 * DY], [cx + DX, cy + DY]]],
    [top, [[cx, cy - e], [cx + DX, cy + DY - e], [cx, cy + 2 * DY - e], [cx - DX, cy + DY - e]]],
  ];
  // The hair of stroke closes the seams between neighbouring faces.
  return faces.map(([fill, points]) => <path key={fill} d={facePath(points)} fill={fill} stroke={fill} strokeWidth={0.5} strokeLinejoin="round" />);
}

function Cubes({ cubes, origin }: { cubes: Cube[]; origin: Origin }) {
  const sorted = [...cubes].sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
  return sorted.map((cube) => <CubeFaces key={`${cube.x}-${cube.y}-${cube.z}`} cube={cube} origin={origin} />);
}

const BASE = 0.28;
const slab: Cube[] = [0, 1, 2].flatMap((x) => [0, 1, 2].map((y) => ({ x, y, z: 0, tone: "paper" as const, h: BASE })));
const tower = (heights: number[][]): Cube[] =>
  heights.flatMap((row, x) =>
    row.flatMap((height, y) =>
      Array.from({ length: height }, (_, z) => ({ x, y, z: z + BASE, tone: (x + y + z) % 3 === 0 ? ("ink" as const) : ("paper" as const) })),
    ),
  );

function Build() {
  const origin: Origin = [190, 128];
  const x = origin[0];
  const floor = origin[1] + 4 * DY - BASE * UNIT;
  return (
    <>
      <Cubes cubes={[...slab, ...tower([[3, 2, 1], [2, 2, 1], [1, 1, 0]])]} origin={origin} />
      <path
        d={`M${x - DX} ${floor + DY}V${floor - 70}M${x + DX} ${floor + DY}V${floor - 70}M${x} ${floor + 2 * DY}V${floor - 56}`}
        fill="none"
        stroke={FACES.orange[1]}
        strokeWidth={1.6}
        strokeDasharray="3 5"
      />
      <g className="offer-block-drop">
        <CubeFaces cube={{ x: 2, y: 2, z: 3.55, tone: "orange" }} origin={origin} />
      </g>
    </>
  );
}

function Maintain() {
  const origin: Origin = [170, 128];
  const gone = { x: 2, y: 1, z: 1 + BASE };
  const cubes = tower([[3, 3, 3], [3, 3, 3], [3, 3, 3]]).filter((c) => !(c.x === gone.x && c.y === gone.y && c.z === gone.z));
  const cx = origin[0] + (gone.x - gone.y) * DX;
  const cy = origin[1] + (gone.x + gone.y) * DY - gone.z * UNIT;
  return (
    <>
      <Cubes cubes={[...slab, ...cubes]} origin={origin} />
      {/* The opening it leaves in the wall. */}
      <path d={facePath([[cx + DX, cy + DY - UNIT], [cx, cy + 2 * DY - UNIT], [cx, cy + 2 * DY], [cx + DX, cy + DY]])} fill="#4a2408" />
      <g className="offer-block-slide">
        <CubeFaces cube={{ x: 3.6, y: gone.y, z: gone.z, tone: "orange" }} origin={origin} />
      </g>
    </>
  );
}

function Train() {
  const origin: Origin = [190, 78];
  const heights = [0, 1, 0.45];
  const cells = [0, 1, 2, 3, 4]
    .flatMap((x) => [0, 1, 2, 3, 4].map((y) => ({ x, y, away: Math.abs(x - 2) + Math.abs(y - 2) })))
    .sort((a, b) => a.x + a.y - (b.x + b.y));
  return cells.map(({ x, y, away }) => {
    if (away === 0) {
      return (
        <g key="tower" className="offer-block-lift">
          {[0, 1, 2].map((z) => (
            <CubeFaces key={z} cube={{ x, y, z, tone: "orange", h: z === 2 ? 0.6 : 1 }} origin={origin} />
          ))}
        </g>
      );
    }
    const height = heights[Math.max(Math.abs(x - 2), Math.abs(y - 2))];
    return (
      <g key={`${x}-${y}`}>
        <CubeFaces cube={{ x, y, z: 0, tone: "ink", h: height }} origin={origin} />
        {/* The colour it takes from the tower: the nearest blocks first. */}
        <g className={`offer-block-spread-${away}`}>
          <CubeFaces cube={{ x, y, z: height, tone: "orange", h: 0.12 }} origin={origin} />
        </g>
      </g>
    );
  });
}

const DRAWINGS = { build: Build, maintain: Maintain, train: Train };

export function OfferBlocks({ offer }: { offer: OfferKey }) {
  const Drawing = DRAWINGS[offer];
  return (
    <svg viewBox="20 10 340 232" aria-hidden="true" className="block h-auto w-full">
      <Drawing />
    </svg>
  );
}
