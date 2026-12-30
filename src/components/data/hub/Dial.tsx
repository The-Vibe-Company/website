"use client";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ArrowUpRight, Shuffle } from "lucide-react";
import { ARROW } from "@/lib/data-disc";
import { Reading, ruler, type Room } from "./Reading";
import { useHub, type Ray } from "./state";

/**
 * Radii of the dial, in a 1000 x 1000 drawing. The core holds a whole reading on
 * the smallest phone, inside a ring that keeps it off the rays.
 */
const CORE = 300;
const RING = CORE - 12;
const RIM = 428;
/** Feet of the two lines of a name, over the dial and under it. */
const OVER = [480, 452];
const UNDER = [471, 499];
/** Degrees left empty between two datasets. */
const GAP = 4;
/** Pixels left between a reading and the ring. */
const CLEAR = 2;

const at = (angle: number, radius: number) => {
  const a = (angle * Math.PI) / 180;
  return `${(500 + radius * Math.sin(a)).toFixed(1)} ${(500 - radius * Math.cos(a)).toFixed(1)}`;
};
const ray = (angle: number, h: number) =>
  `M${at(angle, CORE)}L${at(angle, CORE + (h / 100) * (RIM - CORE))}`;
const arc = (from: number, to: number, radius: number) =>
  to > from
    ? `M${at(from, radius)}A${radius} ${radius} 0 0 1 ${at(to, radius)}`
    : `M${at(from, radius)}A${radius} ${radius} 0 0 0 ${at(to, radius)}`;

/** A name on two lines, cut where the longest is the shortest. */
function halves(name: string) {
  const words = name.split(" ");
  const cuts = words
    .slice(1)
    .map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length));
  return cuts.sort((a, b) => longest(a) - longest(b))[0] ?? [name];
}

/** Angle of every ray: equal sectors, one per dataset, clockwise from the top. */
function layout(rays: Ray[], sets: { count: number }[]) {
  const sector = 360 / sets.length;
  const seen = sets.map(() => 0);
  return rays.map(({ set }) => {
    const i = seen[set]++;
    return (
      set * sector + GAP / 2 + ((i + 0.5) / sets[set].count) * (sector - GAP)
    );
  });
}

/**
 * Every figure of the hub on one dial: a sector per dataset, a ray per figure,
 * the same lengths as the spectrum of each page. A mouse reads the ray under
 * it, a finger the nearest one, the arrow keys go through them all.
 */
export function Dial() {
  const { fr, rays, sets, lit, narrowed } = useHub();
  const [active, setActive] = useState<number | null>(null);
  /** The sweep on arrival is over: its mask can go. */
  const [swept, setSwept] = useState(false);
  const dial = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  /** The disc as the screen shows it, and whether the link has its place there. */
  const [room, setRoom] = useState<(Room & { linked: boolean }) | null>(null);
  useEffect(() => {
    const look = () =>
      setRoom({
        radius: ring.current!.getBoundingClientRect().width / 2 - CLEAR,
        measure: ruler(caption.current!),
        linked: getComputedStyle(caption.current!).display === "none",
      });
    const observer = new ResizeObserver(look);
    observer.observe(dial.current!);
    document.fonts.addEventListener("loadingdone", look);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", look);
    };
  }, []);
  const angles = useMemo(() => layout(rays, sets), [rays, sets]);
  const sector = 360 / sets.length;
  const kept = useMemo(() => rays.flatMap((_, i) => (lit[i] ? [i] : [])), [rays, lit]);
  const paths = useMemo(() => {
    const draw = (keep: (ray: Ray, i: number) => boolean) =>
      rays.map((r, i) => (keep(r, i) ? ray(angles[i], r.h) : "")).join("");
    return {
      off: draw((_, i) => !lit[i]),
      on: draw((r, i) => lit[i] && !r.top),
      top: draw((r, i) => lit[i] && r.top),
    };
  }, [rays, angles, lit]);

  const shown = active !== null && lit[active] ? active : null;
  const current = shown === null ? undefined : rays[shown];
  const link = current && `${sets[current.set].url}#${current.id}`;

  function nearest(e: PointerEvent<HTMLElement>) {
    const box = ring.current!.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    const radius = (Math.hypot(x, y) / box.width) * 2 * RING;
    if (radius < RING || radius > 500 || !kept.length) return null;
    const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
    const away = (i: number) => {
      const d = Math.abs(angles[i] - angle);
      return Math.min(d, 360 - d);
    };
    return kept.reduce((best, i) => (away(i) < away(best) ? i : best));
  }
  function onKeyDown(e: KeyboardEvent) {
    if (!kept.length) return;
    if (e.key === "Enter" && link) {
      location.href = link;
      return;
    }
    if (e.key === "Escape") setActive(null);
    const now = shown === null ? -1 : kept.indexOf(shown);
    const jump = (step: number) => {
      const set = current ? current.set : step > 0 ? -1 : 0;
      for (let s = set + step; s >= 0 && s < sets.length; s += step) {
        const first = kept.findIndex((i) => rays[i].set === s);
        if (first >= 0) return first;
      }
      return now;
    };
    const next = {
      ArrowRight: now + 1,
      ArrowUp: now + 1,
      ArrowLeft: now < 0 ? kept.length - 1 : now - 1,
      ArrowDown: now < 0 ? kept.length - 1 : now - 1,
      PageUp: jump(1),
      PageDown: jump(-1),
      Home: 0,
      End: kept.length - 1,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActive(kept[(next + kept.length) % kept.length]);
  }

  const total = rays.length;
  const figures = fr ? "chiffres vérifiés" : "verified figures";
  const more = {
    text: fr ? "Voir la ligne" : "See the row",
    draw: (text: string) => (
      <a href={link}>
        {text}
        <ArrowUpRight size={ARROW.size} aria-hidden />
      </a>
    ),
  };

  return (
    <div className="dh-orb" data-live={current ? "" : undefined}>
      <div
        ref={dial}
        className="dh-orb-dial"
        role="slider"
        tabIndex={0}
        aria-label={fr ? "Parcourir tous les chiffres" : "Browse every figure"}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={(shown ?? 0) + 1}
        aria-valuetext={
          current
            ? `${current.figure}. ${current.label}. ${sets[current.set].title}`
            : `${total} ${figures}`
        }
        onKeyDown={onKeyDown}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const near = nearest(e);
          if (near !== null) setActive(near);
        }}
        onClick={(e) => {
          const near = nearest(e as unknown as PointerEvent<HTMLElement>);
          if (near === null) return;
          // A mouse has already read the ray: the click opens it.
          if ((e.nativeEvent as globalThis.PointerEvent).pointerType === "mouse")
            location.href = `${sets[rays[near].set].url}#${rays[near].id}`;
          else setActive(near);
        }}
      >
        <svg
          viewBox="0 0 1000 1000"
          aria-hidden
          data-sweep={swept ? undefined : ""}
          onAnimationEnd={() => setSwept(true)}
        >
          <circle ref={ring} className="dh-orb-ring" cx="500" cy="500" r={RING} />
          {[1 / 3, 2 / 3, 1].map((k) => (
            <circle
              key={k}
              className="dh-orb-ring"
              cx="500"
              cy="500"
              r={(CORE + k * (RIM - CORE)).toFixed(1)}
            />
          ))}
          <circle className="dh-orb-limb" cx="500" cy="500" r={RIM + 11} />
          {sets.map((set, i) => {
            const [from, to] = [i * sector + GAP / 2, (i + 1) * sector - GAP / 2];
            const middle = (from + to) / 2;
            // Names read from left to right, all the way round.
            const under = middle > 95 && middle < 265;
            return (
              <g key={set.url} data-on={current?.set === i || undefined}>
                <path className="dh-orb-arc" d={arc(from, to, RIM + 11)} />
                {halves(set.title).map((line, k) => (
                  <Fragment key={k}>
                    <path
                      id={`dh-arc-${i}-${k}`}
                      fill="none"
                      d={under ? arc(to, from, UNDER[k]) : arc(from, to, OVER[k])}
                    />
                    <text>
                      <textPath href={`#dh-arc-${i}-${k}`} startOffset="50%">
                        {line}
                      </textPath>
                    </text>
                  </Fragment>
                ))}
              </g>
            );
          })}
          <path className="dh-orb-off" d={paths.off} />
          <path className="dh-orb-on" d={paths.on} data-narrowed={narrowed || undefined} />
          <path className="dh-orb-glow" d={paths.top} />
          <path className="dh-orb-top" d={paths.top} />
          {shown !== null && current && (
            <g
              className="dh-orb-needle"
              style={{ transform: `rotate(${angles[shown].toFixed(2)}deg)` } as CSSProperties}
            >
              <path d={`M500 ${500 - RING}V${500 - RIM - 18}`} />
              <circle
                cx="500"
                cy={(500 - CORE - (current.h / 100) * (RIM - CORE)).toFixed(1)}
                r="7"
              />
            </g>
          )}
        </svg>
      </div>
      <div className="dh-orb-core">
        <div data-total>
          <strong>{total}</strong>
          <span>{figures}</span>
        </div>
        {current && room && (
          <Reading
            figure={current.figure}
            label={current.label}
            link={room.linked ? more : undefined}
            room={room}
          />
        )}
      </div>
      {/* A small dial names nothing on its rim: what the reading is about goes here. */}
      <div ref={caption} className="dh-orb-read">
        {current ? (
          <>
            <small>{sets[current.set].title}</small>
            {more.draw(more.text)}
          </>
        ) : (
          <p>
            {fr
              ? "Touchez une raie, ou tirez un chiffre au hasard."
              : "Tap a ray, or draw a figure at random."}
          </p>
        )}
      </div>
      <button
        type="button"
        className="dh-btn"
        data-small
        disabled={!kept.length}
        onClick={() => {
          const others = kept.filter((i) => i !== shown);
          const from = others.length ? others : kept;
          setActive(from[Math.floor(Math.random() * from.length)]);
        }}
      >
        <Shuffle size={14} aria-hidden />
        {fr ? "Un chiffre au hasard" : "A figure at random"}
      </button>
    </div>
  );
}
