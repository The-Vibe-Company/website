import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";

import sitemap from "@/app/sitemap";
import { iso } from "@/components/data/figures";
import { calendarDate } from "./data-format";
import { dataFor, dataSchemas, DATASETS, datasetToMarkdown, freshness } from "./data-hub";
import { reader } from "./data-reader";
import { body, decoded, locales, render } from "./data-test-kit";
import { absoluteUrl } from "./site";

/*
 * A page says when it was last brought up to date: the last reading of a figure or
 * the last entry of its changelog. The expected day is read in the text of the
 * file, never written here, so the test still holds when the data is next refreshed.
 */

const latest = (days: string[]) => days.toSorted().at(-1)!;

/** That day for one file: `checkedAt` dates its figures, `date` its changelog. */
const inFile = (id: string, locale: string) =>
  latest(
    [
      ...readFileSync(
        new URL(`../../content/data/${id}/${locale}.json`, import.meta.url),
        "utf8",
      ).matchAll(/"(?:checkedAt|date)": "([^"]+)"/g),
    ].map(([, day]) => day),
  );

/** Every date of a page, as the machine reads it and as the reader does. */
const dates = (html: string) =>
  [...html.matchAll(/<time[^>]* dateTime="([^"]+)"[^>]*>([^<]*)<\/time>/gi)].map(
    ([, iso, text]) => ({ iso, text: decoded(text) }),
  );

/** Days a page gives search engines: in its structured data, then in the sitemap. */
const modified = (page: Parameters<typeof dataSchemas>[0]) =>
  dataSchemas(page).flatMap((schema) =>
    schema && "dateModified" in schema ? [schema.dateModified] : [],
  );
/** It reads the whole site: once for all the pages, and once more when a file moves. */
const lastmods = () =>
  new Map(
    sitemap().map(({ url, lastModified }) => [
      url,
      (lastModified as Date).toISOString().slice(0, 10),
    ]),
  );

describe("verified date", () => {
  const listed = lastmods();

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
    const themes = hub.pages.map(({ id, url }) => ({ slug: url, day: inFile(id, locale) }));
    const pages = [{ slug: hub.slug, day: latest(themes.map(({ day }) => day)) }, ...themes];
    test(`${locale}: the hub and its nine datasets are covered`, () => {
      expect(pages).toHaveLength(10);
    });

    for (const { slug, day: last } of pages) {
      test(`${slug} gives that day to search engines and exports`, () => {
        const page = [hub, ...datasets].find((one) => one.slug === slug)!;
        expect(freshness(page)).toBe(last);
        expect(listed.get(absoluteUrl(slug))).toBe(last);
        // The hub describes its nine datasets, a dataset itself and its article.
        expect(modified(page)).toEqual(
          "chapters" in page ? [last, last] : themes.map(({ day }) => day),
        );
        if ("chapters" in page)
          expect(datasetToMarkdown(page)).toContain(`\nverified_at: "${last}"\n`);
      });

      test(`${slug} prints the year of its JSON`, () => {
        const html = render(body(slug, locale), locale);
        const year = last.slice(0, 4);
        const expected = calendarDate(last, locale === "fr");
        expect(expected).toContain(year);

        // Announced in the header, before anything else on the page.
        const [first] = dates(html.split("</header>")[0]);
        expect(first).toEqual({ iso: last, text: expected });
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

    test(`${locale}: the hub dates each dataset, in its table and on its card`, () => {
      const html = render(body(hub.slug, locale), locale);
      const table = html.split('<details class="dh-data">')[1].split("</table>")[0];
      expect(dates(table).map(({ iso }) => iso)).toEqual(themes.map(({ day }) => day));
      for (const { slug, day } of themes) {
        const card = html.split(`<span>${slug.split("/").pop()}.json</span>`)[1];
        expect(dates(card)[0]).toEqual({ iso: day, text: day });
      }
    });
  }

  test("follows the data of a page, and brings the hub along", () => {
    const { hub } = dataFor("fr");
    const data = DATASETS["ia-souveraine"].fr;
    const { changelog } = data.methodology;
    const stat = data.chapters.at(-1)!.stats[0];
    const [{ checkedAt }, entries, before] = [stat, changelog.length, freshness(data)];
    try {
      // One figure read again moves the page.
      stat.checkedAt = "2031-03-04";
      expect([data, hub].map(freshness)).toEqual(["2031-03-04", "2031-03-04"]);
      // So does a correction that reads nothing again, not an older entry added late.
      changelog.push({ date: "2031-05-06", change: "" }, { date: "2020-01-01", change: "" });
      expect([data, hub].map(freshness)).toEqual(["2031-05-06", "2031-05-06"]);

      // Search engines and readers get that day too, on the page as on the hub.
      expect(modified(data)).toEqual(["2031-05-06", "2031-05-06"]);
      const moved = lastmods();
      for (const { slug } of [data, hub]) {
        expect(moved.get(absoluteUrl(slug))).toBe("2031-05-06");
        const [first] = dates(render(body(slug, "fr"), "fr").split("</header>")[0]);
        expect(first).toEqual({ iso: "2031-05-06", text: "6 mai 2031" });
      }
    } finally {
      stat.checkedAt = checkedAt;
      changelog.splice(entries);
    }
    expect(freshness(data)).toBe(before);
  });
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
