"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { calendarDate } from "@/lib/data-format";
import { Glyph } from "../kit/Glyph";

export type Kind = "closed" | "open";
/** Every year, those before the recent ones, or the recent ones. */
export type Period = "all" | "past" | "recent";
/** Slots the stylesheet knows: a lab goes by its rank, not by its name. */
export const LABS = 12;

const DAY = 86_400_000;
const within = (period: Period, picked: Period) => picked === "all" || period === picked;

/**
 * The bar that floats over the timeline. Its boxes hide and show through the
 * stylesheet alone, before any script and without one. The script only says how
 * many releases are left, keeps the reader in place, and writes the date under
 * the reading line.
 */
export function Filters({
  fr,
  periods,
  kinds,
  labs,
  releases,
  next,
}: {
  fr: boolean;
  /** The first one is what the page opens on. */
  periods: { key: Period; label: string }[];
  kinds: { key: Kind; label: string }[];
  labs: { name: string; shape: string; tone: string }[];
  /** Kind, lab and period of each release. */
  releases: [kind: Kind, lab: number, period: Period][];
  next: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  /** The release being read, and where it stood on the screen. */
  const reading = useRef<{ item: Element; top: number }>(null);
  const [shown, setShown] = useState(releases.length);
  /** Each access counts the releases of the period picked. */
  const [span, setSpan] = useState<Period>("all");
  /** Filtered once: from then on the whole timeline stays laid out. */
  const [used, setUsed] = useState(false);

  function count() {
    if (reading.current) {
      const { item, top } = reading.current;
      // On a phone the list has just shortened: the reader stays where they were.
      // Their year is gone with its period: they start with the first one shown.
      const gone = !item.getClientRects().length;
      const moved = gone ? 0 : item.getBoundingClientRect().top - top;
      if (gone)
        [...form.current!.parentElement!.querySelectorAll(".dh-tl-year")]
          .find((year) => year.getClientRects().length)
          ?.scrollIntoView({ block: "start", behavior: "instant" });
      else if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: "instant" });
    }
    const picked = new FormData(form.current!);
    const [kind, lab] = ["kind", "lab"].map((name) => picked.getAll(name));
    const period = picked.get("period") as Period;
    setSpan(period);
    if (kind.length < kinds.length || lab.length) setUsed(true);
    setShown(
      releases.filter(
        ([k, l, p]) =>
          kind.includes(k) &&
          (!lab.length || lab.includes(String(l))) &&
          within(p, period),
      ).length,
    );
  }

  useEffect(() => {
    // A box ticked before this ran has already changed the page.
    count();
    const line = form.current!.closest(".dh-tl")!;
    const years = [...line.querySelectorAll<HTMLElement>(".dh-tl-year")];
    const items = [...line.querySelectorAll(".dh-tl-item")];
    let frame = 0;
    function read() {
      frame = 0;
      const y = innerHeight * 0.6;
      const tops = items.map((item) => {
        const { top, width } = item.getBoundingClientRect();
        // Out of the period shown, a release has no place on the screen.
        return width ? top : Infinity;
      });
      // Above the first release shown, that one is next.
      const at = Math.max(
        0,
        tops.findIndex((top) => top < Infinity),
        tops.findLastIndex((top) => top <= y),
      );
      reading.current = { item: items[at], top: tops[at] };
      for (const year of years) {
        const { top, height } = year.getBoundingClientRect();
        if (!height) continue;
        const days = Number(year.dataset.days);
        const day = Math.floor((days * (y - top)) / height);
        const at = Date.parse(year.dataset.start!) + DAY * Math.max(0, Math.min(days - 1, day));
        const date = calendarDate(new Date(at).toISOString().slice(0, 10), fr);
        year.querySelector(".dh-tl-now > span")!.textContent = date;
      }
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    // Nothing is measured while the timeline is off the screen.
    const watch = new IntersectionObserver(([{ isIntersecting }]) => {
      if (isIntersecting) {
        addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      } else removeEventListener("scroll", onScroll);
    });
    watch.observe(line);
    return () => {
      watch.disconnect();
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on the markup as served
  }, []);

  return (
    <form
      ref={form}
      className="dh-tl-bar"
      data-used={used || undefined}
      aria-label={fr ? "Filtrer la frise" : "Filter the timeline"}
      // React would miss a box ticked again after a reset: its own event stays right.
      onInput={count}
      onReset={() => setTimeout(count)}
      onSubmit={(e) => e.preventDefault()}
    >
      <fieldset className="dh-tl-periods">
        <legend>{fr ? "Période" : "Period"}</legend>
        {periods.map(({ key, label }, i) => (
          <label key={key}>
            <input type="radio" name="period" value={key} defaultChecked={!i} />
            {label}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>{fr ? "Accès" : "Access"}</legend>
        {kinds.map(({ key, label }) => (
          <label key={key}>
            <input type="checkbox" name="kind" value={key} defaultChecked />
            <Glyph shape={key === "open" ? "ring" : "circle"} />
            {label} <small>{releases.filter(([k, , p]) => k === key && within(p, span)).length}</small>
          </label>
        ))}
      </fieldset>
      <fieldset className="dh-tl-labs">
        <legend>{fr ? "Isoler un laboratoire" : "Single out a lab"}</legend>
        {labs.map(({ name, shape, tone }, i) => (
          <label key={name} data-tone={tone}>
            <input type="checkbox" name="lab" value={i} />
            <Glyph shape={shape} />
            {name}
          </label>
        ))}
      </fieldset>
      <button type="reset">{fr ? "Tout voir" : "Show all"}</button>
      <output aria-live="polite">
        <b>{shown}</b> {fr ? (shown > 1 ? "sorties" : "sortie") : shown === 1 ? "release" : "releases"}
      </output>
      <a href={"#" + next} title={fr ? "Passer la frise" : "Skip the timeline"}>
        <span>{fr ? "Passer la frise" : "Skip the timeline"}</span>
        <ArrowDown size={16} aria-hidden />
      </a>
    </form>
  );
}
