"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { MoveHorizontal } from "lucide-react";
import { project } from "@/lib/data-scale";
import {
  Chips,
  Glyph,
  ScaleSwitch,
  Segments,
  Tip,
  describe,
  useMarks,
  type Legend,
  type TipData,
} from "./core";
import type { Scale } from "./Rows";

export type LaneMark = {
  id: string;
  x: number;
  text: string;
  /** Family used by the filters. */
  group?: string;
  shape?: string;
  tone?: "focus" | "twin";
  tip: TipData;
};
export type Lane = {
  key: string;
  name: string;
  note?: string;
  marks: LaneMark[];
  /** A lab keeps its colour and its sign from one drawing to the next. */
  tone?: string;
  shape?: string;
};

/** Width the labels are laid out for; narrower screens scroll the lanes. */
const WIDTH = 760;
const CHAR = 6.9;

/**
 * Gives every label of a lane a line of its own when it would run into the
 * previous one, and turns it to the left of its mark near the right edge.
 */
function layout(marks: LaneMark[], at: (x: number) => number) {
  const ends: number[] = [];
  const placed = [...marks]
    .sort((a, b) => a.x - b.x)
    .map((mark) => {
      const x = (at(mark.x) / 100) * WIDTH;
      const width = mark.text.length * CHAR + 20;
      const flip = x + width > WIDTH;
      const [from, to] = flip ? [x - width, x + 10] : [x - 8, x + width];
      let level = ends.findIndex((end) => end <= from);
      if (level < 0) level = ends.length;
      ends[level] = to;
      return { mark, level, flip };
    });
  return { placed, levels: Math.max(1, ends.length) };
}

/**
 * The tooltip of a lane lives outside the scroller, which would cut it, and
 * follows its mark. Narrow plates give it their full width.
 */
function LaneTip({ id, tip }: { id: string; tip: TipData }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const box = el.parentElement!;
    const mark = box.querySelector(`[data-mark="${CSS.escape(id)}"]`);
    if (!mark) return;
    const [m, b] = [mark.getBoundingClientRect(), box.getBoundingClientRect()];
    const left = Math.min(b.width - el.offsetWidth, m.left - b.left);
    el.style.left = `${Math.max(0, left)}px`;
    el.style.top = `${m.bottom - b.top}px`;
  }, [id]);
  return (
    <div ref={ref} className="dh-lanes-tip">
      <Tip tip={tip} />
    </div>
  );
}

/**
 * Marks on a shared axis, one lane per family: releases over time, plans by
 * price. With `scrub`, a cursor travels along the real positions and lights
 * up the latest mark of every lane: a ring does it where lanes have a colour of
 * their own. `scales` are a log axis and a linear one or, with `periods`, one axis
 * for each of them.
 */
export function Lanes({
  fr,
  label,
  axis,
  lanes: all,
  scales,
  periods,
  filters,
  scrub,
}: {
  fr: boolean;
  label: string;
  axis: string;
  lanes: Lane[];
  scales: Scale[];
  /** Name of the stretch of time each scale covers. The first one opens the chart. */
  periods?: string[];
  filters?: Legend[];
  scrub?: {
    label: string;
    /** Sentence before the reading, for the live summary. */
    lead: string;
    none: string;
    stops: { x: number; text: string }[];
    start: number;
  };
}) {
  const [scale, setScale] = useState(0);
  const [groups, setGroups] = useState<string[]>([]);
  const [stop, setStop] = useState(scrub?.start ?? 0);
  const { domain, ticks } = scales[scale];
  const at = (x: number) => project(x, domain);
  /** A period draws its own days: the rest still counts for what came before it. */
  const inside = ({ x }: { x: number }) => x >= domain.min && x <= domain.max;
  const lanes = all
    .map((lane) => ({ ...lane, drawn: lane.marks.filter(inside) }))
    .filter((lane) => lane.drawn.length);
  const kept = (mark: LaneMark) =>
    !groups.length || groups.includes(mark.group!);
  const order = lanes.flatMap((lane) =>
    lane.drawn
      .filter(kept)
      .sort((a, b) => a.x - b.x)
      .map((mark) => mark.id),
  );
  const marks = useMarks(order);
  /** Another axis moves the marks, and a tooltip would stay behind its own. */
  const rescale = (next: number) => {
    marks.setActive(null);
    setScale(next);
  };
  const held = lanes
    .flatMap((lane) => lane.marks)
    .find((mark) => mark.id === marks.active);
  const stops = scrub?.stops.filter(inside) ?? [];
  const now = stops[Math.min(stop, stops.length - 1)] as (typeof stops)[number] | undefined;
  const latest = (lane: Lane) =>
    now &&
    lane.marks
      .filter((mark) => kept(mark) && mark.x <= now.x)
      .sort((a, b) => b.x - a.x)[0];
  const cut = now ? at(now.x) : 0;
  // On a narrow screen the lanes scroll: open them where the cursor stands.
  const scroller = useRef<HTMLDivElement>(null);
  const opening = useRef(cut);
  // Once it is near: measured any earlier, a chart still off screen would have to
  // be laid out in full while the page loads.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !opening.current) return;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        el.scrollLeft =
          (el.scrollWidth - el.clientWidth) * Math.min(1, opening.current / 90);
      },
      { rootMargin: "50% 0px" },
    );
    near.observe(el);
    return () => near.disconnect();
  }, []);

  return (
    <div className="dh-tool">
      {(filters || scales.length > 1) && (
        <div className="dh-tool-bar">
          {filters && (
            <Chips
              label={fr ? "Filtrer" : "Filter"}
              // A period counts its own marks.
              items={
                periods
                  ? filters.map((item) => ({
                      ...item,
                      count: lanes
                        .flatMap((lane) => lane.drawn)
                        .filter((mark) => mark.group === item.key).length,
                    }))
                  : filters
              }
              value={groups}
              onChange={setGroups}
              reset={fr ? "Tout afficher" : "Show all"}
            />
          )}
          {periods ? (
            <Segments
              end
              label={fr ? "Période" : "Period"}
              options={periods.map((name, i) => ({ key: String(i), label: name }))}
              value={String(scale)}
              onChange={(key) => {
                rescale(Number(key));
                // Another period is read from its last day.
                setStop(Infinity);
              }}
            />
          ) : (
            scales.length > 1 && (
              <ScaleSwitch
                fr={fr}
                log={!scale}
                onChange={(log) => rescale(log ? 0 : scales.length - 1)}
              />
            )
          )}
        </div>
      )}
      <p className="dh-swipe">
        <MoveHorizontal size={15} aria-hidden />
        {fr ? "Faites défiler le graphe sur le côté." : "Scroll the chart sideways."}
      </p>
      <div {...marks.group} className="dh-lanes-box">
        <div
          ref={scroller}
          className="dh-scroll dh-lanes-scroll"
          tabIndex={0}
          role="region"
          aria-label={axis}
        >
          <div role="group" aria-label={label} className="dh-lanes">
            <div className="dh-lanes-axis">
              <span>{axis}</span>
              <div>
                {ticks.map((tick) => (
                  <span
                    key={tick.at}
                    data-edge={tick.at < 4 ? "start" : tick.at > 96 ? "end" : undefined}
                    data-under={(scrub && Math.abs(tick.at - cut) < 6) || undefined}
                    style={{ "--at": tick.at } as CSSProperties}
                  >
                    {tick.text}
                  </span>
                ))}
                {scrub && now && (
                  <div className="dh-scrub" style={{ "--x": cut } as CSSProperties}>
                    <span data-flip={cut < 12 ? "right" : cut > 88 ? "left" : undefined}>
                      {now.text}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={0.1}
                      value={cut}
                      aria-label={scrub.label}
                      aria-valuetext={now.text}
                      onChange={(e) => {
                        const x = e.target.valueAsNumber;
                        const gaps = stops.map((s) => Math.abs(at(s.x) - x));
                        setStop(gaps.indexOf(Math.min(...gaps)));
                      }}
                      onKeyDown={(e) => {
                        const step = {
                          ArrowRight: 1,
                          ArrowUp: 1,
                          ArrowLeft: -1,
                          ArrowDown: -1,
                        }[e.key];
                        if (!step) return;
                        e.preventDefault();
                        const last = stops.length - 1;
                        setStop((i) => Math.max(0, Math.min(last, Math.min(last, i) + step)));
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
            {lanes.map((lane) => {
              const { placed, levels } = layout(lane.drawn, at);
              const top = latest(lane);
              return (
                <div
                  key={lane.key}
                  className="dh-lane"
                  data-tone={lane.tone}
                  style={{ "--levels": levels } as CSSProperties}
                >
                  <p>
                    {lane.shape && <Glyph shape={lane.shape} />}
                    {lane.name}
                    {lane.note && <small>{lane.note}</small>}
                  </p>
                  <div>
                    {ticks.map((tick) => (
                      <s key={tick.at} style={{ "--at": tick.at } as CSSProperties} />
                    ))}
                    {scrub && (
                      <i className="dh-now" style={{ "--at": cut } as CSSProperties} />
                    )}
                    {placed.map(({ mark, level, flip }) => {
                      const x = at(mark.x);
                      const active = marks.active === mark.id;
                      const later = now && mark.x > now.x;
                      return (
                        <div
                          key={mark.id}
                          className="dh-lane-mark"
                          data-flip={flip || undefined}
                          data-off={!kept(mark) || undefined}
                          data-tone={
                            scrub
                              ? top?.id === mark.id && !lane.tone
                                ? "focus"
                                : undefined
                              : mark.tone
                          }
                          data-top={(lane.tone && top?.id === mark.id) || undefined}
                          data-later={later || undefined}
                          data-active={active || undefined}
                          style={
                            { "--at": x, "--level": level } as CSSProperties
                          }
                        >
                          <button
                            {...marks.mark(mark.id)}
                            disabled={!kept(mark)}
                            aria-label={describe(mark.tip)}
                          >
                            <Glyph shape={mark.shape} />
                            <span>{mark.text}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {held && <LaneTip id={held.id} tip={held.tip} />}
      </div>
      {scrub && now && (
        <div className="dh-latest" aria-live="polite">
          <p className="dh-kick">
            {scrub.lead} {now.text}
          </p>
          <dl>
            {lanes.map((lane) => (
              <div key={lane.key}>
                <dt>{lane.name}</dt>
                <dd>{latest(lane)?.text ?? scrub.none}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
