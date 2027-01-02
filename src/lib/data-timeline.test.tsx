import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { cloneElement, type ComponentProps, type ReactElement } from "react";

import { STORIES } from "@/components/data/stories";
import { LABS } from "@/components/data/timeline/Filters";
import type { Timeline } from "@/components/data/timeline/Timeline";
import { calendarDate, monthNames } from "./data-format";
import { DATASETS, publicDataFor } from "./data-hub";
import { reader } from "./data-reader";
import { band, body, colourOf, decoded, locales, render, spanOf, stream } from "./data-test-kit";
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

/** On a wide screen, in rem: a card, then a marker and its dark ring. */
const CARD = 11.5;
const MARK = 3.2;

/** What a phone reads: the rules that stand outside any other. */
const rule = (selector: string) => {
  const [, found] = css.split(`\n${selector} {\n`);
  if (!found) throw new Error(`No rule for ${selector}`);
  return found.split("\n}")[0];
};
const rem = (name: string) => Number(css.match(new RegExp(`--${name}: ([\\d.]+)rem;`))![1]);
/** The month of a day, from 0. */
const rank = (date: string) => Number(date.slice(5, 7)) - 1;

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

/** The years of the timeline: their height, and where their months start and end, in rem. */
const years = (html: string) =>
  html
    .split('<section class="dh-tl-year"')
    .slice(1)
    .map((section) => ({
      section,
      year: section.match(/<h3 class="dh-tl-name">(\d{4})<\/h3>/)![1],
      period: section.match(/data-period="([^"]+)"/)![1],
      height: Number(section.match(/--h:([\d.]+)/)![1]),
      months: [
        ...section.matchAll(/<li style="--y:([\d.]+);--h:([\d.]+)"><span>([^<]+)<\/span><\/li>/g),
      ].map(([, top, height, name]) => ({ name, top: +top, end: +top + +height })),
    }));

const items = (html: string) =>
  years(html).flatMap(({ section, year, period }) =>
    [...section.matchAll(/<li class="dh-tl-item"[^>]*>.*?<\/li>/g)].map(([li]) => ({
      li,
      id: li.match(/href="#([^"]+)"/)![1],
      side: li.match(/data-side="([^"]+)"/)![1],
      kind: li.match(/data-kind="([^"]+)"/)![1],
      lab: Number(li.match(/data-lab="([^"]+)"/)![1]),
      date: li.match(/<time dateTime="([^"]+)"/)![1],
      year,
      period,
      /** Where its marker and its card stand in its year, in rem. */
      y: Number(li.match(/--y:([\d.]+)/)![1]),
    })),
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
        expect(text).toContain(`<h3 class="dh-tl-name">${year}</h3>`);
    });

    test("shows the months that have a release and no other, each release in its own", () => {
      const names = monthNames(locale === "fr");
      for (const { year, months, height } of years(html)) {
        const own = list.filter((item) => item.year === year);
        const due = [...new Set(own.map(({ date }) => rank(date)))];
        // A year of a few releases shows none.
        expect(months.map(({ name }) => name)).toEqual(own.length > 3 ? due.map((m) => names[m]) : []);
        if (!months.length) continue;
        // They follow one another, from the top of the year to its end.
        expect(months[0].top).toBe(0);
        for (const [i, { top }] of months.slice(1).entries()) expect(top).toBeCloseTo(months[i].end, 2);
        expect(months.at(-1)!.end).toBeCloseTo(height, 2);
        for (const { date, y } of own) {
          const { top, end } = months[due.indexOf(rank(date))];
          // Its marker under the rule of its month, its card above the next one.
          expect(y - MARK / 2).toBeGreaterThanOrEqual(top);
          expect(y + CARD).toBeLessThanOrEqual(end + 0.01);
        }
      }
      expect(css).toContain("top: calc(var(--head) + var(--y) * 1rem)");
    });

    test("opens no month for a word that falls after its release", () => {
      const own = publicDataFor(locale).datasets.find(({ slug }) => slug === data.slug)!;
      const timeline = STORIES["sorties-modeles-ia"](reader(own))[0].wide as ReactElement<ComponentProps<typeof Timeline>>;
      // Releases followed by a month without any, where a word is then set.
      const before = list.filter(({ year, date }, i) => list[i + 1]?.year === year && rank(list[i + 1].date) > rank(date) + 1);
      expect(before.length).toBeGreaterThan(0);
      for (const { id, year, date } of before) {
        const after = (Date.UTC(Number(year), rank(date) + 1, 10) - Date.parse(date)) / 86_400_000;
        const asides = [{ at: id, after, title: "Plus bas", text: "Plus tard" }];
        const all = years(render(cloneElement(timeline, { asides }), locale));
        const months = (from: typeof all) => from.map((one) => one.months.map(({ name }) => name));
        expect(months(all)).toEqual(months(years(html)));
        const { section, months: strips } = all.find((one) => one.year === year)!;
        const [, y] = section.match(/<li class="dh-tl-aside"[^>]*--y:([\d.]+)/)!;
        const strip = strips.find(({ name }) => name === monthNames(locale === "fr")[rank(date)]);
        if (strip) expect(Number(y)).toBeWithin(strip.top, strip.end);
      }
    });

    test("goes down the dates, no card nor marker over another", () => {
      for (const { year, height } of years(html)) {
        const own = list.filter((item) => item.year === year);
        for (const [i, { y }] of own.slice(1).entries())
          expect(y - own[i].y).toBeGreaterThanOrEqual(MARK - 0.01);
        for (const side of ["left", "right"]) {
          const column = own.filter((item) => item.side === side);
          for (const [i, { y }] of column.slice(1).entries())
            expect(y - column[i].y).toBeGreaterThanOrEqual(CARD - 0.01);
        }
        // The last card ends in its year.
        expect(own.at(-1)!.y + CARD).toBeLessThanOrEqual(height + 0.01);
      }
    });

    test("carries no date but those of its releases", () => {
      // The words of a year outside its cards: its name, its count, its months.
      const bare = html
        .replace(/<ol class="dh-tl-list">[^]*?<\/ol>/g, "")
        .replace(/<form[^]*?<\/form>/, "")
        .split('<div class="dh-tl">')[1];
      const words = decoded(bare).replace(/<[^>]+>/g, " ");
      for (const name of monthNames(locale === "fr"))
        expect(words).not.toMatch(new RegExp(`(\\d{1,2} ${name})|(${name} \\d{1,2})`));
      expect(bare).not.toContain("<time");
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

    test("runs from the first year to the last", () => {
      const [first, last] = spanOf(dated);
      expect(years(html).map(({ year }) => year)).toEqual(
        Array.from({ length: last - first + 1 }, (_, i) => String(first + i)),
      );
    });

    test("opens on every year, and folds to one period with a box alone", async () => {
      // The history stops before 2025, whatever comes out next.
      const [past, recent] = [true, false].map((old) => dated.filter(({ year }) => Number(year) < 2025 === old));
      const sent = await stream(body(data.slug, locale), locale);
      const radios = [...sent.matchAll(/<input type="radio"[^>]*name="period"[^>]*>([^<]*)</g)];
      expect(radios.map(([box, label]) => [box.match(/value="(\w+)"/)![1], label])).toEqual([
        ["all", spanOf(dated).join("-")],
        ["past", spanOf(past).join("-")],
        ["recent", spanOf(recent).join("-")],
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
