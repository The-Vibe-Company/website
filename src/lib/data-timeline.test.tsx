import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { LABS } from "@/components/data/timeline/Filters";
import { calendarDate } from "./data-format";
import { DATASETS } from "./data-hub";
import { band, body, colourOf, decoded, locales, render, stream } from "./data-test-kit";
import { isDated, labName, labTone } from "./data-viz";

/*
 * The timeline of releases is read from the HTML alone: every dated row is
 * there, once, in order, and the filters are checkboxes the stylesheet answers.
 */

const releases = DATASETS["sorties-modeles-ia"];
const css = readFileSync(
  new URL("../components/data/timeline/timeline.css", import.meta.url),
  "utf8",
);

/** Height of a card on a wide screen, in rem, then of a marker and its dark ring. */
const CARD = 10;
const MARK = 2.9;

/** What a phone reads: the rules that stand outside any other. */
const rule = (selector: string) => {
  const [, found] = css.split(`\n${selector} {\n`);
  if (!found) throw new Error(`No rule for ${selector}`);
  return found.split("\n}")[0];
};
const rem = (name: string) => Number(css.match(new RegExp(`--${name}: ([\\d.]+)rem;`))![1]);

test("on a phone the count of a year stands beside the spine, in the column of the cards", () => {
  // The spine, half a marker of 2.4rem, its dark ring of 5px, then some air.
  expect(rem("words")).toBeGreaterThanOrEqual(rem("spine") + 1.2 + 5 / 16 + 0.5);
  expect(rule(".dh-tl-year::before,\n.dh-tl-year::after")).toContain("left: var(--spine);");
  expect(rule(".dh-tl-dot")).toContain("left: var(--spine);");
  for (const selector of [".dh-tl-sum", ".dh-tl-list > li"])
    expect(rule(selector)).toMatch(/padding: [^;]* var\(--words\);/);
  expect(rule("[data-few] > .dh-tl-sum")).not.toMatch(/padding(-left|-inline)?:/);
  // Two digits, 1.17em wide, leave the words 120px or more on a phone of 360px.
  const [, least, part, most] = rule(".dh-tl-sum b")
    .match(/font-size: clamp\(([\d.]+)rem, ([\d.]+)vw, ([\d.]+)rem\);/)!
    .map(Number);
  for (const width of [360, 390, 430, 768]) {
    const size = Math.max(least * 16, Math.min((part / 100) * width, most * 16));
    expect(width - 48 - rem("words") * 16 - 1.17 * size - 16).toBeGreaterThanOrEqual(120);
  }
});

/** The years of the timeline, with their scale: rem per day. */
const years = (html: string) =>
  html
    .split('<section class="dh-tl-year"')
    .slice(1)
    .map((section) => ({
      section,
      year: section.match(/data-start="(\d{4})-01-01"/)![1],
      period: section.match(/data-period="([^"]+)"/)![1],
      days: Number(section.match(/--n:(\d+)/)![1]),
      rem: Number(section.match(/--rem:([\d.]+)/)![1]),
    }));

const items = (html: string) =>
  years(html).flatMap(({ section, year, period, days, rem }) =>
    [...section.matchAll(/<li class="dh-tl-item"[^>]*>.*?<\/li>/g)].map(([li]) => {
      const day = Number(li.match(/--d:(\d+)/)![1]);
      const [nudge, shift] = ["m", "s"].map((name) =>
        Number(li.match(new RegExp(`--${name}:([-\\d.]+)`))![1]),
      );
      return {
        li,
        id: li.match(/href="#([^"]+)"/)![1],
        side: li.match(/data-side="([^"]+)"/)![1],
        kind: li.match(/data-kind="([^"]+)"/)![1],
        lab: Number(li.match(/data-lab="([^"]+)"/)![1]),
        date: li.match(/<time dateTime="([^"]+)"/)![1],
        day,
        year,
        period,
        /** Where its marker stands, its card starts and its year ends, in rem. */
        mark: day * rem + nudge,
        card: day * rem + shift,
        end: days * rem,
        /** How far its marker has stepped aside, and what ties it to its day. */
        nudge,
        arm: li.match(/<path d="(M0 0L[^"]+)"/)![1],
      };
    }),
  );

for (const locale of locales) {
  const data = releases[locale];
  const dated = data.chapters.flatMap((c) => c.stats).filter(isDated);
  const html = band(render(body(data.slug, locale), locale), "studio");
  const list = items(html);

  describe(`timeline, ${locale}`, () => {
    test("holds every dated release once, oldest first, in its own words", () => {
      expect(list.map(({ id }) => id).toSorted()).toEqual(
        dated.map(({ id }) => id).toSorted(),
      );
      expect(list.map(({ date }) => date)).toEqual(
        list.map(({ date }) => date).toSorted(),
      );
      const text = decoded(html);
      for (const s of dated) {
        const { li, date } = list.find(({ id }) => id === s.id)!;
        expect(date.replaceAll("-", "")).toBe(String(s.valueInput));
        const card = decoded(li);
        for (const words of [s.model, s.label, calendarDate(date, locale === "fr")])
          expect(card).toContain(words);
      }
      for (const year of new Set(list.map(({ date }) => date.slice(0, 4))))
        expect(text).toContain(`<h3>${year}</h3>`);
    });

    test("ties each release to its day, no card nor marker over another", () => {
      for (const { date, day, nudge, arm } of list) {
        expect(day).toBe(
          (Date.parse(date) - Date.parse(date.slice(0, 4) + "-01-01")) / 86_400_000,
        );
        expect(arm).toStartWith(`M0 0L1.9 ${nudge}H`);
      }
      for (const { year } of years(html))
        for (const side of ["left", "right"]) {
          const own = list.filter((item) => item.side === side && item.year === year);
          for (const [i, { card, mark }] of own.slice(1).entries()) {
            expect(card - own[i].card).toBeGreaterThanOrEqual(CARD - 0.01);
            expect(mark - own[i].mark).toBeGreaterThanOrEqual(MARK);
          }
        }
      // Few of them have to move, and never further than their own size.
      const moved = list.filter(({ nudge }) => nudge);
      expect(moved.length).toBeLessThan(list.length / 4);
      for (const { nudge } of moved) expect(Math.abs(nudge)).toBeLessThan(MARK);
      expect(css).toContain("top: calc(var(--m) * 1rem)");
    });

    test("gives each lab one colour and one sign, on its releases and in the filter", () => {
      const labs = [...new Set(dated.map((s) => labName(s.provider)))];
      const colours = labs.map((lab) => colourOf(labTone(lab)));
      expect(colours).not.toContain(undefined);
      expect(new Set(colours).size).toBe(labs.length);
      const filters = [...html.matchAll(/<label data-tone="([^"]+)"><input type="checkbox" name="lab" value="(\d+)"/g)];
      expect(filters.map(([, tone]) => tone).toSorted()).toEqual(labs.map(labTone).toSorted());
      for (const { li, id, lab, kind } of list) {
        const { provider } = dated.find((s) => s.id === id)!;
        expect(li).toContain(`data-tone="${labTone(provider)}"`);
        expect(filters[lab].slice(1)).toEqual([labTone(provider), String(lab)]);
        // Its sign is in the point, unless the point is that sign already.
        const [, point] = li.match(/<a class="dh-tl-dot"[^>]*>(.*?)<\/a>/)!;
        expect(point.includes("<svg")).toBe(kind === "open" || labName(provider) !== "OpenAI");
      }
      // Full for a closed model, hollow for open weights: colour is not left to say it.
      expect(rule(".dh-tl-dot::before")).toContain("background: var(--tone);");
      expect(rule('[data-kind="open"] > .dh-tl-dot::before')).toContain("content: none;");
    });

    test("runs from the first year to the last, the recent ones at one scale", () => {
      const all = years(html);
      expect(all.map(({ year }) => year)).toEqual(
        Array.from({ length: 8 }, (_, i) => String(2019 + i)),
      );
      expect(all.map(({ days }) => days)).toEqual([365, 366, 365, 365, 365, 366, 365, 365]);
      for (const { period, rem } of all)
        if (period === "recent") expect(rem).toBe(0.5);
        else expect(rem).toBeWithin(0.04, 0.5);
      expect(css).toContain("--day: calc(var(--rem) * 1rem)");
    });

    test("keeps every card in its year, and room under the last one", () => {
      const last = list.at(-1)!.year;
      for (const { year, card, end } of list) {
        expect(card).toBeGreaterThanOrEqual(-0.05);
        if (year !== last) expect(card + CARD).toBeLessThanOrEqual(end + 0.05);
      }
      const over = Number(html.match(/class="dh-tl" style="--over:([\d.]+)"/)![1]);
      const run = Math.max(
        ...list.filter(({ year }) => year === last).map(({ card, end }) => card + CARD - end),
      );
      expect(over).toBeCloseTo(Math.max(0, run), 2);
      expect(css).toContain("height: calc(var(--over) * 1rem + 10.5rem)");
    });

    test("opens on every year, and folds to one period with a box alone", async () => {
      const sent = await stream(body(data.slug, locale), locale);
      const radios = [...sent.matchAll(/<input type="radio"[^>]*name="period"[^>]*>([^<]*)</g)];
      expect(radios.map(([box, label]) => [box.match(/value="(\w+)"/)![1], label])).toEqual([
        ["all", "2019-2026"],
        ["past", "2019-2024"],
        ["recent", "2025-2026"],
      ]);
      expect(radios.map(([box]) => box.includes("checked"))).toEqual([true, false, false]);
      for (const { year, period } of years(html))
        expect(period).toBe(Number(year) < 2025 ? "past" : "recent");
      for (const [picked, folded] of [["past", "recent"], ["recent", "past"]])
        expect(css).toContain(
          `.dh-tl-bar:has([value="${picked}"]:checked) ~ [data-period="${folded}"]`,
        );
    });

    test("filters with boxes the stylesheet knows, before any script", async () => {
      const sent = await stream(body(data.slug, locale), locale);
      const boxes = [...sent.matchAll(/<input type="checkbox"[^>]*>/g)].map(([box]) => box);
      const kinds = boxes.filter((box) => box.includes('name="kind"'));
      const labs = boxes.filter((box) => box.includes('name="lab"'));
      expect(kinds).toHaveLength(2);
      for (const box of kinds) expect(box).toContain("checked");
      for (const box of labs) expect(box).not.toContain("checked");
      expect(labs).toHaveLength(new Set(dated.map((s) => labName(s.provider))).size);
      expect(labs.length).toBeLessThanOrEqual(LABS);
      for (const kind of new Set(list.map((item) => item.kind)))
        expect(css).toContain(
          `[value="${kind}"]:not(:checked)) ~ .dh-tl-year [data-kind="${kind}"]`,
        );
      for (let lab = 0; lab < LABS; lab++)
        expect(css).toContain(
          `[value="${lab}"]:checked)) ~ .dh-tl-year [data-lab="${lab}"]`,
        );
      for (const { lab } of list) expect(lab).toBeWithin(0, labs.length);
    });
  });
}
