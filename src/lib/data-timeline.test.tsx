import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { LABS } from "@/components/data/timeline/Filters";
import { calendarDate } from "./data-format";
import { DATASETS } from "./data-hub";
import { band, body, decoded, locales, render, stream } from "./data-test-kit";
import { isDated } from "./data-viz";

/*
 * The timeline of releases is read from the HTML alone: every dated row is
 * there, once, in order, and the filters are checkboxes the stylesheet answers.
 */

const releases = DATASETS["sorties-modeles-ia"];
const css = readFileSync(
  new URL("../components/data/timeline/timeline.css", import.meta.url),
  "utf8",
);

const items = (html: string) =>
  [...html.matchAll(/<li class="dh-tl-item"[^>]*>.*?<\/li>/g)].map(([li]) => ({
    li,
    id: li.match(/href="#([^"]+)"/)![1],
    side: li.match(/data-side="([^"]+)"/)![1],
    kind: li.match(/data-kind="([^"]+)"/)![1],
    lab: Number(li.match(/data-lab="([^"]+)"/)![1]),
    day: Number(li.match(/--d:(\d+)/)![1]),
    shift: Number(li.match(/--s:([-\d.]+)/)![1]),
    date: li.match(/<time dateTime="([^"]+)"/)![1],
  }));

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

    test("sets each marker at its day, and moves only the cards", () => {
      for (const { date, day } of list)
        expect(day).toBe(
          (Date.parse(date) - Date.parse(date.slice(0, 4) + "-01-01")) / 86_400_000,
        );
      for (const side of ["left", "right"]) {
        const cards = list
          .filter((item) => item.side === side)
          .map((item) => Date.parse(item.date) / 86_400_000 + item.shift);
        for (const [i, at] of cards.slice(1).entries())
          expect(at - cards[i]).toBeGreaterThanOrEqual(19.99);
      }
    });

    test("keeps room under the last card, however far its neighbours push it", () => {
      const day = (date: string) => Date.parse(date) / 86_400_000;
      const last = Math.max(...list.map(({ date, shift }) => day(date) + shift));
      const end = day(Number(list.at(-1)!.date.slice(0, 4)) + 1 + "-01-01");
      const over = Number(html.match(/class="dh-tl" style="--over:([\d.]+)"/)![1]);
      expect(over).toBeCloseTo(Math.max(0, last + 20 - end), 2);
      expect(css).toContain("height: calc(var(--over) * var(--day) + 10.5rem)");
    });

    test("filters with boxes the stylesheet knows, before any script", async () => {
      const sent = await stream(body(data.slug, locale), locale);
      const boxes = [...sent.matchAll(/<input type="checkbox"[^>]*>/g)].map(([box]) => box);
      const kinds = boxes.filter((box) => box.includes('name="kind"'));
      const labs = boxes.filter((box) => box.includes('name="lab"'));
      expect(kinds).toHaveLength(2);
      for (const box of kinds) expect(box).toContain("checked");
      for (const box of labs) expect(box).not.toContain("checked");
      expect(labs).toHaveLength(new Set(dated.map((s) => s.provider)).size);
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
