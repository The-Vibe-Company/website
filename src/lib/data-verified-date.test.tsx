import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";

import sitemap from "@/app/sitemap";
import { Fig } from "@/components/data/parts";
import { calendarDate, dayChoice, dayList, FULL_MONTHS, longDate, longMonth } from "./data-format";
import {
  dataFor,
  dataSchemas,
  DATASETS,
  datasetToMarkdown,
  freshness,
  publicDataFor,
  told,
  type Dataset,
  type Stat,
} from "./data-hub";
import { releasesOf } from "./data-live";
import { reader } from "./data-reader";
import { band, body, decoded, locales, render, spanOf } from "./data-test-kit";
import { absoluteUrl } from "./site";

/*
 * A page says when it was last brought up to date: the last reading of a figure or
 * the last entry of its changelog. The expected day is read in the text of the
 * file, never written here, so the test still holds when the data is next refreshed.
 *
 * A chart only answers for its own figures: its caption gives the last reading of one
 * of them, which may be older than the day of the page. The introduction and the
 * description of a page say how many figures it holds and when they were read: these are
 * read back in the published sentences, whoever wrote them, and set against the rows.
 */

const latest = (days: string[]) => days.toSorted().at(-1)!;

/** The file of a page, as it is written. */
const source = (id: string, locale: string) =>
  readFileSync(new URL(`../../content/data/${id}/${locale}.json`, import.meta.url), "utf8");

/** That day for one file: `checkedAt` dates its figures, `date` its changelog. */
const inFile = (id: string, locale: string) =>
  latest(
    [...source(id, locale).matchAll(/"(?:checkedAt|date)": "([^"]+)"/g)].map(([, day]) => day),
  );

/** Every date of a page, as the machine reads it and as the reader does. */
const dates = (html: string) =>
  [...html.matchAll(/<time[^>]* dateTime="([^"]+)"[^>]*>([^<]*)<\/time>/gi)].map(
    ([, iso, text]) => ({ iso, text: decoded(text) }),
  );

/** The charts of a page: their letter, the rows of their table, the dates of their caption. */
const charts = (html: string) =>
  html
    .split('<figure class="dh-fig')
    .slice(1)
    .map((figure) => {
      const [drawn, caption] = figure.split("</figcaption>")[0].split("<figcaption>");
      return {
        plate: /<p class="dh-kick">([^<]+)</.exec(drawn)![1],
        rows: [...drawn.matchAll(/<th scope="row"><a href="#([^"]+)"/g)].map(([, id]) => id),
        caption: dates(caption),
      };
    });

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

  test("is listed with the others as a sentence does, once each", () => {
    const listed = (...days: string[]) => [dayList(days, true), dayList(days, false)];
    expect(listed("2027-01-01", "2027-01-01")).toEqual(["le 1er janvier 2027", "January 1, 2027"]);
    expect(listed("2026-12-30", "2026-12-28")).toEqual([
      "les 28 et 30 décembre 2026",
      "December 28 and 30, 2026",
    ]);
    expect(listed("2027-01-01", "2026-12-31", "2026-12-30", "2026-12-28")).toEqual([
      "les 28, 30 et 31 décembre 2026 et 1er janvier 2027",
      "December 28, 30 and 31, 2026 and January 1, 2027",
    ]);
    expect([true, false].map((fr) => longMonth("2027-01-01", fr))).toEqual([
      "janvier 2027",
      "January 2027",
    ]);
  });

  test("is one of those a page may have been opened on", () => {
    const either = (...days: string[]) => [dayChoice(days, true), dayChoice(days, false)];
    expect(either("2027-01-01", "2027-01-01")).toEqual(["le 1er janvier 2027", "on January 1, 2027"]);
    expect(either("2026-12-30", "2026-12-28")).toEqual([
      "le 28 ou le 30 décembre 2026",
      "on December 28 or 30, 2026",
    ]);
    expect(either("2026-12-31", "2027-01-01")).toEqual([
      "le 31 décembre 2026 ou le 1er janvier 2027",
      "on December 31, 2026 or on January 1, 2027",
    ]);
    // As the pricing page wrote it by hand.
    expect(either("2027-01-01", "2026-12-31", "2026-12-30", "2026-12-28")).toEqual([
      "le 28, le 30 ou le 31 décembre 2026, ou le 1er janvier 2027",
      "on December 28, 30 or 31, 2026, or on January 1, 2027",
    ]);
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
        // And every other date keeps the year of its own `dateTime`: a page may well
        // hold that same day in another year, a release or a price of its history.
        for (const { iso, text } of dates(html)) expect(text).toContain(iso.slice(0, 4));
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

describe("introductions and descriptions", () => {
  const rows = (data: Dataset) => data.chapters.flatMap<Stat>(({ stats }) => stats);
  const read = (stats: Stat[]) => stats.map(({ checkedAt }) => checkedAt);

  /** How many times a page counts its figures, in its introduction then its description. */
  const COUNTS: Record<string, number> = {
    "prix-intelligence-ia": 1,
    "adoption-ia-entreprise": 2,
    "ia-souveraine": 2,
    "cout-projet-ia": 2,
  };
  const COUNT =
    /(\d+) (?:statistiques|données officielles|chiffres vérifiés|modèles d'IA|(?:public|primary) statistics|(?:official|verified) figures|AI models)/g;
  /** The figures each date of an introduction speaks for, when it is not all of them. */
  const SPEAKS: Record<string, ((s: Stat) => boolean)[]> = {
    // The prices of today: their history was read on days of its own.
    "prix-modeles-ia": [({ kind }) => kind !== "api-history"],
    // The releases of 2025 and 2026, then those of 2019 to 2024.
    "sorties-modeles-ia": [
      ({ kind, year }) => kind === "release" && year! >= "2025",
      ({ kind, year }) => kind === "release" && year! < "2025",
    ],
    // Gives no reading day.
    "modeles-open-weight": [],
  };
  /** The pages whose description gives a month: that of the same figures. */
  const MONTHLY = ["prix-modeles-ia", "benchmarks-modeles-ia", "prix-intelligence-ia"];

  function agrees(id: string, data: Dataset) {
    const [fr, { intro, seoDescription }, all] = [data.locale === "fr", data, rows(data)];
    const names = FULL_MONTHS[fr ? "fr" : "en"].join("|");
    const day = new RegExp(fr ? `\\d(?:er)? (?:${names})` : `(?:${names}) \\d{1,2}(?!\\d)`);

    const counts = [...`${intro} ${seoDescription}`.matchAll(COUNT)].map(([, n]) => Number(n));
    expect(counts).toEqual(Array(COUNTS[id] ?? 0).fill(all.length));

    // The days of its figures, in the order of the sentences, and no other. Two groups
    // read on the same days share them: they are given once.
    const days = (SPEAKS[id] ?? [() => true]).map((spoken) => read(all.filter(spoken)));
    let rest = intro;
    for (const said of new Set(days.map((some) => dayList(some, fr)))) {
      expect(rest).toContain(said);
      const at = rest.indexOf(said);
      expect(rest.slice(0, at)).not.toMatch(day);
      rest = rest.slice(at + said.length);
    }
    expect(rest).not.toMatch(day);

    expect(seoDescription).not.toMatch(day);
    expect(seoDescription.match(new RegExp(`(?:${names}) \\d{4}`, "g")) ?? []).toEqual(
      MONTHLY.includes(id) ? [longMonth(latest(days[0]), fr)] : [],
    );
  }

  for (const locale of locales) {
    const fr = locale === "fr";

    for (const { id, url } of dataFor(locale).hub.pages) {
      test(`${url} counts and dates the figures it holds`, () => agrees(id, DATASETS[id][locale]));

      test(`${url} follows them when they change`, () => {
        const file: Dataset = JSON.parse(source(id, locale));
        const all = rows(file);
        all.forEach((s, i) => (s.checkedAt = i < all.length / 2 ? "2031-03-04" : "2031-04-01"));
        file.chapters[0].stats.push({ ...all[0] });
        agrees(id, told(file));
      });

      test(`${url} gives every reading day in its badge`, () => {
        const { [locale]: data } = DATASETS[id];
        expect(data.verifiedBadge).toStartWith(
          `${fr ? "Vérifié" : "Checked on"} ${dayList(read(rows(data)), fr)}, `,
        );
      });
    }

    test(`${locale}: the open agents carry the last day their stars were counted`, () => {
      const stars = (data: Dataset) =>
        data.chapters.find(({ stats }) => stats.some(({ id }) => id === "coding-19"))!;
      const data = DATASETS["coding-agents"][locale];
      const { id, description, stats } = stars(data);
      expect(description).toEndWith(` ${longDate(latest(read(stats)), fr)}.`);
      expect(decoded(band(render(body(data.slug, locale), locale), id))).toContain(description);

      // Two repositories counted again, then a price: only the stars date their chapter.
      const file: Dataset = JSON.parse(source("coding-agents", locale));
      const [first, second] = stars(file).stats;
      first.checkedAt = "2031-05-06";
      second.checkedAt = "2031-03-04";
      file.chapters[0].stats[0].checkedAt = "2031-07-08";
      expect(stars(told(file)).description).toEndWith(fr ? " 6 mai 2031." : " May 6, 2031.");
    });
  }

  test("the releases give their reading days once when both groups share them", () => {
    const ending = (locale: (typeof locales)[number], recent: string[], older: string[]) => {
      const file: Dataset = JSON.parse(source("sorties-modeles-ia", locale));
      const releases = rows(file).filter(({ kind }) => kind === "release");
      for (const [days, group] of [
        [recent, releases.filter(({ year }) => year! >= "2025")],
        [older, releases.filter(({ year }) => year! < "2025")],
      ] as const)
        group.forEach((s, i) => (s.checkedAt = days[i % days.length]));
      return told(file).intro.split(" : ").at(-1)!.split("announcements: ").at(-1);
    };
    const [both, older] = [
      ["2026-12-31", "2027-01-01"],
      ["2026-12-30", "2026-12-31"],
    ];
    const releases = rows(DATASETS["sorties-modeles-ia"].fr).filter(({ kind }) => kind === "release");
    const spans = [true, false].map((late) => spanOf(releases.filter(({ year }) => year! >= "2025" === late)));
    /** The years of both groups: "2025 et 2026" for two in a row, "2019 à 2024" for more. */
    const years = (two: string, more: string) =>
      spans.map(([first, last]) => `${first} ${last - first > 1 ? more : two} ${last}`);
    const [fr, en] = [years("et", "à"), years("and", "to")];

    // The same days, whichever row was read first.
    for (const same of [both, both.toReversed()]) {
      expect(ending("fr", both, same)).toBe(
        `les 31 décembre 2026 et 1er janvier 2027 pour les sorties de ${fr[0]} et pour celles de ${fr[1]}.`,
      );
      expect(ending("en", both, same)).toBe(
        `on December 31, 2026 and January 1, 2027 for the releases of ${en[0]} and for those of ${en[1]}.`,
      );
    }

    // Days of their own, one of them shared: each group keeps its own.
    expect(ending("fr", both, older)).toBe(
      `les 31 décembre 2026 et 1er janvier 2027 pour les sorties de ${fr[0]}, les 30 et 31 décembre 2026 pour celles de ${fr[1]}.`,
    );
    expect(ending("en", both, older)).toBe(
      `on December 31, 2026 and January 1, 2027 for the releases of ${en[0]}, on December 30 and 31, 2026 for those of ${en[1]}.`,
    );
  });

  test("a word its rows cannot fill stops the build, and none is published", () => {
    const file = DATASETS["coding-agents"].fr;
    for (const word of ["{counts}", "{days:2031-2032}", "{day:today}", "{then}", "{}"])
      expect(() => told({ ...file, intro: `Relevées ${word}.` })).toThrow(word);
    for (const locale of locales)
      expect(JSON.stringify(publicDataFor(locale))).not.toMatch(/\{(?:count|days?|month|then)\b/);
  });
});

describe("chart captions", () => {
  for (const locale of locales) {
    const said = (iso: string) => [{ iso, text: calendarDate(iso, locale === "fr") }];

    for (const { id, url } of dataFor(locale).hub.pages) {
      const data = DATASETS[id][locale];
      const stats = data.chapters.flatMap<Stat>((chapter) => chapter.stats);
      const shown = () => charts(render(body(url, locale), locale));

      test(`${url} dates each chart from its own figures`, () => {
        const all = shown();
        expect(all.length).toBeGreaterThan(4);
        // The table of a chart lists every figure it draws: data-stories.test.tsx checks it.
        for (const { plate, rows, caption } of all) {
          const read = stats.filter((s) => rows.includes(s.id)).map((s) => s.checkedAt);
          expect({ plate, caption }).toEqual({ plate, caption: said(latest(read)) });
        }
      });

      test(`${url} moves a caption with the figures of its chart, and nothing else`, () => {
        const { version, methodology } = data;
        const { changelog } = methodology;
        const [entries, days] = [changelog.length, stats.map((s) => s.checkedAt)];
        const before = shown();
        try {
          // A new version and a correction read no figure again.
          data.version = "2031-05-06";
          changelog.push({ date: "2031-05-06", change: "" });
          expect(shown()).toEqual(before);

          // One figure read again dates the charts that draw it, not the others.
          const again = stats.find((s) => {
            const held = before.filter(({ rows }) => rows.includes(s.id)).length;
            return held > 0 && held < before.length;
          })!;
          again.checkedAt = "2031-03-04";
          expect(shown()).toEqual(
            before.map((chart) =>
              chart.rows.includes(again.id) ? { ...chart, caption: said("2031-03-04") } : chart,
            ),
          );

          // And a chart whose figures are all older says so, whatever the page says.
          for (const s of stats) s.checkedAt = "2020-01-02";
          for (const { caption } of shown()) expect(caption).toEqual(said("2020-01-02"));
        } finally {
          data.version = version;
          changelog.splice(entries);
          stats.forEach((s, i) => (s.checkedAt = days[i]));
        }
        expect(shown()).toEqual(before);
      });
    }

    test(`${locale}: a chart without a figure takes the version of its dataset`, () => {
      const r = reader(dataFor(locale).datasets[0]);
      const html = render(<Fig r={r} plate="A" title="" rows={[]}>{null}</Fig>, locale);
      expect(charts(html).map(({ caption }) => caption)).toEqual([said(r.data.version)]);
    });
  }
});

for (const locale of locales)
  test(`${locale}: the last release is set large, its full stop beside its month`, () => {
    const { hub, datasets } = dataFor(locale);
    const releases = datasets.find((data) =>
      data.chapters.some(({ stats }) => stats.some(({ kind }) => kind === "release")),
    )!;
    const expected = calendarDate(releasesOf(releases)[0].day, locale === "fr");
    for (const { slug } of [hub, releases]) {
      // In mono a full stop takes a cell of its own: it carries a mark to close up.
      const large = render(body(slug, locale), locale)
        .split("<b>")
        .map((part) => part.split("</b>")[0])
        .filter((part) => part.includes('class="dh-mark"'));
      expect(large.map((part) => decoded(part.replace(/<[^>]*>/g, "")))).toEqual([expected]);
    }
  });
