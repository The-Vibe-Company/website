import { describe, expect, test } from "bun:test";

import { iso } from "@/components/data/figures";
import { calendarDate } from "./data-format";
import { dataFor } from "./data-hub";
import { reader } from "./data-reader";
import { body, decoded, locales, render } from "./data-test-kit";

/*
 * A page says when its figures were checked. The year it prints is the year its
 * JSON holds: the expected value is read in the file, never written here, so the
 * test still holds when the data is next refreshed.
 */

/** Every date of a page, as the machine reads it and as the reader does. */
const dates = (html: string) =>
  [...html.matchAll(/<time[^>]* dateTime="([^"]+)"[^>]*>([^<]*)<\/time>/gi)].map(
    ([, iso, text]) => ({ iso, text: decoded(text) }),
  );

describe("verified date", () => {
  test("is copied from the ISO string, whatever the edge of the year", () => {
    expect(calendarDate("2026-12-28", true)).toBe("28 déc. 2026");
    expect(calendarDate("2026-12-28", false)).toBe("Dec 28, 2026");
    // A time zone west of Greenwich would say 2025 here, a week-based year 2027 there.
    expect(calendarDate("2026-01-01", true)).toBe("1 janv. 2026");
    expect(calendarDate("2026-12-31", false)).toBe("Dec 31, 2026");
    for (const wrong of ["", "2026", "2026-13-01", "28/12/2026"])
      expect(() => calendarDate(wrong, true)).toThrow();
  });

  test("does not move with the time zone of the server", () => {
    const zone = process.env.TZ;
    try {
      for (const tz of ["Pacific/Kiritimati", "America/Los_Angeles", "Europe/Paris"]) {
        process.env.TZ = tz;
        expect(calendarDate("2026-01-01", false)).toBe("Jan 1, 2026");
      }
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });

  for (const locale of locales) {
    const { hub, datasets } = dataFor(locale);
    const latest = datasets.map((d) => d.version).sort().at(-1)!;
    const pages = [
      { slug: hub.slug, version: latest },
      ...datasets.map(({ slug, version }) => ({ slug, version })),
    ];
    test(`${locale}: the hub and its nine datasets are covered`, () => {
      expect(pages).toHaveLength(10);
    });

    for (const { slug, version } of pages)
      test(`${slug} prints the year of its JSON`, () => {
        const html = render(body(slug, locale), locale);
        const year = version.slice(0, 4);
        const expected = calendarDate(version, locale === "fr");
        expect(expected).toContain(year);

        // Announced in the header, before anything else on the page.
        const [first] = dates(html.split("</header>")[0]);
        expect(first).toEqual({ iso: version, text: expected });
        // And every other date keeps the year of its own `dateTime`.
        for (const { iso, text } of dates(html)) expect(text).toContain(iso.slice(0, 4));

        // No text of the page gives that same day another year.
        const day = expected.replace(year, "").replace(/[ ,]+$/, "");
        const text = decoded(html.replace(/<[^>]*>/g, " "));
        const years = text.split(day).slice(1).flatMap((after) => after.match(/^,? (\d{4})/)?.[1] ?? []);
        expect(years.length).toBeGreaterThan(0);
        expect([...new Set(years)]).toEqual([year]);
      });
  }
});

for (const locale of locales)
  test(`${locale}: the last release is set large, its full stop beside its month`, () => {
    const { hub, datasets } = dataFor(locale);
    const releases = datasets.find((data) =>
      data.chapters.some(({ stats }) => stats.some(({ id }) => id === "rel-19")),
    )!;
    const expected = calendarDate(iso(reader(releases).row("rel-19")), locale === "fr");
    for (const { slug } of [hub, releases]) {
      // In mono a full stop takes a cell of its own: it carries a mark to close up.
      const large = render(body(slug, locale), locale)
        .split("<b>")
        .map((part) => part.split("</b>")[0])
        .filter((part) => part.includes('class="dh-mark"'));
      expect(large.map((part) => decoded(part.replace(/<[^>]*>/g, "")))).toEqual([expected]);
    }
  });
