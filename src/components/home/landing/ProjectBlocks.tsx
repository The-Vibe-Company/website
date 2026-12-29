import { DX, DY, FACES, UNIT, facePath, type Point } from "./OfferBlocks";

/**
 * The AI work, which has no screen to show, drawn in the same blocks as the
 * three offers (OfferBlocks.tsx), one idea each: an open catalogue read by an
 * orange bar that ticks each correction as it passes (Coup de Pâtes), a
 * newspaper page with a piece coming down into place (AFP), a conversation
 * whose last reply is being written (Zapa), a keyboard with its orange key
 * (Theodo). They stand for the work, never for a screen. The orange parts
 * move (globals.css), still with reduced motion.
 */

const TONES = { ...FACES, stone: ["#cdc6b8", "#b1a999", "#a0988a"] } as const;

type Box = { x: number; y: number; z?: number; w: number; d: number; h: number; tone: keyof typeof TONES };

const at = (x: number, y: number, z: number): Point => [(x - y) * DX, (x + y) * DY - z * UNIT];

/** A block of any size; boxes are listed back to front by the drawings. */
function Block({ x, y, z = 0, w, d, h, tone }: Box) {
  const [top, left, right] = TONES[tone];
  const up = z + h;
  const faces: [string, Point[]][] = [
    [left, [at(x, y + d, up), at(x + w, y + d, up), at(x + w, y + d, z), at(x, y + d, z)]],
    [right, [at(x + w, y, up), at(x + w, y + d, up), at(x + w, y + d, z), at(x + w, y, z)]],
    [top, [at(x, y, up), at(x + w, y, up), at(x + w, y + d, up), at(x, y + d, up)]],
  ];
  return faces.map(([fill, points], i) => (
    <path key={i} d={facePath(points)} fill={fill} stroke={fill} strokeWidth={0.5} strokeLinejoin="round" />
  ));
}

const Blocks = ({ boxes }: { boxes: Box[] }) => boxes.map((box, i) => <Block key={i} {...box} />);

/** Lines of text: thin bars, the last one shorter. */
const lines = (count: number, { x, y, z, w, step, tone }: { x: number; y: number; z: number; w: number; step: number; tone: Box["tone"] }): Box[] =>
  Array.from({ length: count }, (_, i) => ({ x, y: y + i * step, z, w: i === count - 1 ? w * 0.6 : w, d: step * 0.42, h: 0.08, tone }));

function Catalogue() {
  const right = 4.9;
  const product = (x: number, y: number, tone: Box["tone"]): Box[] => [
    { x, y, z: 0.28, w: 1.5, d: 1.5, h: 0.3, tone },
    ...lines(2, { x, y: y + 1.68, z: 0.28, w: 1.5, step: 0.32, tone: "stone" }),
  ];
  const page = (x: number): Box[] => [
    { x, y: 0, w: 4.6, d: 6.6, h: 0.28, tone: "paper" },
    { x: x + 0.5, y: 0.45, z: 0.28, w: 2.4, d: 0.4, h: 0.1, tone: "ink" },
    ...product(x + 0.5, 1.25, "ink"),
    ...product(x + 2.6, 1.25, "stone"),
    ...product(x + 0.5, 3.95, "stone"),
    ...product(x + 2.6, 3.95, "ink"),
  ];
  // Ticked in the order the bar reaches them, one keyframe each.
  const ticks = [
    [0.5, 3.95],
    [2.6, 1.25],
    [right + 0.5, 1.25],
    [right + 2.6, 3.95],
  ];
  const bar = 4.6;
  return (
    <>
      <Blocks boxes={[...page(0), ...page(right)]} />
      {ticks.map(([x, y], i) => (
        <g key={i} className={`project-tick-${i + 1}`}>
          <Block x={x} y={y} z={0.58} w={1.5} d={1.5} h={0.14} tone="orange" />
          <path
            d={facePath([at(x + 0.32, y + 0.72, 0.72), at(x + 0.62, y + 1.08, 0.72), at(x + 1.2, y + 0.42, 0.72)]).replace("Z", "")}
            fill="none"
            stroke="#ffffff"
            strokeWidth={5}
          />
        </g>
      ))}
      <g className="project-scan">
        <path d={facePath([at(bar, -0.3, 1.5), at(bar, 6.9, 1.5), at(bar, 6.9, 0.3), at(bar, -0.3, 0.3)])} fill={FACES.orange[1]} opacity={0.22} />
        <Block x={bar - 0.15} y={-0.3} z={1.5} w={0.3} d={7.2} h={0.3} tone="orange" />
      </g>
    </>
  );
}

function Newspaper() {
  const slot = { x: 3.2, y: 5.3, w: 2.3, d: 2.2 };
  const guides = [
    [slot.x, slot.y + slot.d],
    [slot.x + slot.w, slot.y + slot.d],
    [slot.x + slot.w, slot.y],
  ];
  return (
    <>
      <Blocks
        boxes={[
          { x: 0.5, y: -0.35, z: -0.62, w: 6, d: 8, h: 0.24, tone: "stone" },
          { x: -0.25, y: 0.3, z: -0.31, w: 6, d: 8, h: 0.24, tone: "paper" },
          { x: 0, y: 0, w: 6, d: 8, h: 0.26, tone: "paper" },
          { x: 0.5, y: 0.5, z: 0.26, w: 5, d: 0.95, h: 0.22, tone: "ink" },
          { x: 0.5, y: 1.8, z: 0.26, w: 5, d: 0.12, h: 0.06, tone: "stone" },
          { x: 0.5, y: 2.3, z: 0.26, w: 2.9, d: 2.5, h: 0.3, tone: "ink" },
          ...lines(5, { x: 3.8, y: 2.3, z: 0.26, w: 1.7, step: 0.54, tone: "stone" }),
          ...lines(5, { x: 0.5, y: 5.3, z: 0.26, w: 2.3, step: 0.48, tone: "stone" }),
          { ...slot, z: 0.26, h: 0.02, tone: "stone" },
        ]}
      />
      <path
        d={guides.map(([x, y]) => facePath([at(x, y, 0.28), at(x, y, 1.7)]).replace("Z", "")).join("")}
        fill="none"
        stroke={FACES.orange[1]}
        strokeWidth={1.8}
        strokeDasharray="3 5"
      />
      <g className="project-land">
        <Blocks
          boxes={[
            { ...slot, z: 1.7, h: 0.5, tone: "orange" },
            ...lines(3, { x: slot.x + 0.35, y: slot.y + 0.4, z: 2.2, w: 1.6, step: 0.55, tone: "paper" }),
          ]}
        />
      </g>
    </>
  );
}

function Conversation() {
  const message = (y: number): Box[] => [
    { x: 0.5, y, z: 0.28, w: 4.3, d: 1.55, h: 0.5, tone: "ink" },
    { x: 0.5, y: y + 1.55, z: 0.28, w: 0.5, d: 0.38, h: 0.5, tone: "ink" },
    ...lines(2, { x: 0.95, y: y + 0.42, z: 0.78, w: 3.4, step: 0.5, tone: "paper" }),
  ];
  const reply = (y: number): Box[] => [
    { x: 2.2, y, z: 0.28, w: 4.3, d: 1.55, h: 0.5, tone: "orange" },
    { x: 6, y: y + 1.55, z: 0.28, w: 0.5, d: 0.38, h: 0.5, tone: "orange" },
  ];
  return (
    <>
      <Blocks
        boxes={[
          { x: 0, y: 0, w: 7, d: 9.3, h: 0.28, tone: "paper" },
          ...message(0.5),
          ...reply(2.7),
          ...lines(2, { x: 2.65, y: 3.12, z: 0.78, w: 3.4, step: 0.5, tone: "paper" }),
          ...message(4.9),
        ]}
      />
      <g className="offer-block-lift">
        <Blocks boxes={reply(7.05)} />
        {[3.35, 4.1, 4.85].map((x, i) => (
          <g key={x} className={`project-dot-${i + 1}`}>
            <Block x={x} y={7.6} z={0.78} w={0.4} d={0.4} h={0.16} tone="paper" />
          </g>
        ))}
      </g>
    </>
  );
}

function Keyboard() {
  const key = (x: number, y: number, w: number, tone: Box["tone"]): Box => ({ x, y, z: 0.45, w, d: 0.82, h: 0.42, tone });
  const row = (y: number, start: number, count: number) => Array.from({ length: count }, (_, i) => key(start + i, y, 0.82, "paper"));
  return (
    <>
      <Blocks
        boxes={[
          { x: 0, y: 0, w: 11.38, d: 5.38, h: 0.45, tone: "ink" },
          ...row(0.28, 0.28, 10),
          key(10.28, 0.28, 0.82, "stone"),
          key(0.28, 1.28, 1.32, "stone"),
          ...row(1.28, 1.78, 9),
          key(10.78, 1.28, 0.32, "stone"),
          key(0.28, 2.28, 1.82, "stone"),
          ...row(2.28, 2.28, 7),
        ]}
      />
      <g className="offer-block-drop">
        <Blocks boxes={[{ x: 9.28, y: 2.28, z: 0.85, w: 1.82, d: 0.82, h: 0.62, tone: "orange" }]} />
      </g>
      <Blocks
        boxes={[
          key(0.28, 3.28, 1.32, "stone"),
          ...row(3.28, 1.78, 8),
          key(9.78, 3.28, 1.32, "stone"),
          key(0.28, 4.28, 0.82, "stone"),
          key(1.28, 4.28, 0.82, "stone"),
          key(2.28, 4.28, 5.82, "paper"),
          key(8.28, 4.28, 0.82, "stone"),
          key(9.28, 4.28, 0.82, "stone"),
          key(10.28, 4.28, 0.82, "stone"),
        ]}
      />
    </>
  );
}

const DRAWINGS = {
  catalogue: { Drawing: Catalogue, viewBox: "-188 -60 444 304" },
  afp: { Drawing: Newspaper, viewBox: "-226 -34 408 266" },
  zapa: { Drawing: Conversation, viewBox: "-247 -26 434 288" },
  theodo: { Drawing: Keyboard, viewBox: "-146 -34 448 300" },
} as const;

export type ProjectBlocksKey = keyof typeof DRAWINGS;

export function ProjectBlocks({ project, cover = false }: { project: ProjectBlocksKey; cover?: boolean }) {
  const { Drawing, viewBox } = DRAWINGS[project];
  return (
    <svg viewBox={viewBox} preserveAspectRatio={cover ? "xMidYMid slice" : "xMidYMid meet"} aria-hidden="true" className="block h-full w-full">
      <Drawing />
    </svg>
  );
}
