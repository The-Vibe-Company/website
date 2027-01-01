import { describe, expect, test } from "bun:test";

import {
  disagreements,
  hardCoded,
  OBSERVED,
  problems,
  stale,
  STALE_AFTER,
  template,
  TITLE_MAX,
} from "../../scripts/check-data-freshness";
import { dataFor, dataMetadata, dataSchemas, DATASETS, type Dataset, type Stat } from "./data-hub";
import { daysBetween, META_MAX, releasesOf, withLiveTexts } from "./data-live";
import { lastRead } from "./data-viz";
import { absoluteUrl } from "./site";

const locales = ["fr", "en"] as const;
type Locale = (typeof locales)[number];
const ids = Object.keys(DATASETS);
const CALENDAR = "sorties-modeles-ia";
const rows = (data: Dataset) => data.chapters.flatMap<Stat>(({ stats }) => stats);
/** A page as its file holds it, and as it would read after `change`. */
function live(id: string, locale: Locale, change: (file: Dataset) => void = () => {}) {
  const [own, other] = [template(id, locale), template(id, locale === "fr" ? "en" : "fr")];
  [own, other].forEach(change);
  return withLiveTexts(own, other);
}
const readOn = (...days: string[]) => (file: Dataset) =>
  rows(file).forEach((row, i) => (row.checkedAt = days[i % days.length]));

describe("the texts of the Data Hub", () => {
  test("take every date, count and latest model from the rows", () => {
    expect(problems()).toEqual([]);
  });

  test("leave no token on a page", () => {
    for (const files of Object.values(DATASETS))
      for (const data of Object.values(files)) expect(JSON.stringify(data)).not.toMatch(/\{[a-zA-Z]+(:[^{}"]*)?\}/);
  });

  test("stop the build on an unknown token or row", () => {
    const wrong = (intro: string) => () => live("ia-souveraine", "fr", (file) => (file.intro = intro));
    expect(wrong("{mois}")).toThrow("{mois}");
    expect(wrong("{toString}")).toThrow("{toString}");
    expect(wrong("{latest}")).toThrow("{latest}");
    expect(wrong("{on:souv-99}")).toThrow("souv-99");
  });

  test("follow the next refresh, wherever they give the month or the year", () => {
    const prices = live("prix-modeles-ia", "fr", readOn("2031-09-01"));
    expect(prices.seoTitle).toBe("Prix des modèles IA en 2031 : API et abonnements comparés");
    expect(prices.seoDescription).toStartWith("Prix officiels des modèles IA en septembre 2031 :");
    expect(prices.intro).toContain("relevés le 1er septembre 2031 sur");
    expect(prices.faq[0].a).toContain("consultée le 1er septembre 2031");
    for (const id of ids)
      for (const locale of locales) {
        const next = live(id, locale, readOn("2031-09-01"));
        const { title, seoTitle, seoDescription, intro } = next;
        // "Gartner 2026-2027" is the scope of a forecast, "France 2030" a programme.
        const said = [title, seoTitle, seoDescription].join(" ").replace("Gartner 2026-2027", "");
        for (const year of said.match(/\b20\d\d\b/g) ?? []) expect(["2019", "2031"]).toContain(year);
        // The introduction of the open-weight page only gives the part of the year.
        const day = id === "modeles-open-weight" ? { fr: "fin 2031", en: "late 2031" } : { fr: "1er septembre 2031", en: "September 1, 2031" };
        expect(intro).toContain(day[locale]);
      }
  });

  test("say when rows were not all read on one day", () => {
    const intro = (locale: Locale, ...days: string[]) => live("coding-agents", locale, readOn(...days)).intro;
    expect(intro("fr", "2026-12-28", "2026-12-30")).toContain("relevées entre le 28 et le 30 décembre 2026 :");
    expect(intro("en", "2026-12-28", "2026-12-30")).toContain("checked between December 28 and 30, 2026:");
    expect(intro("fr", "2026-11-30", "2026-12-01")).toContain("entre le 30 novembre et le 1er décembre 2026 :");
    expect(intro("en", "2026-11-30", "2026-12-01")).toContain("between November 30 and December 1, 2026:");
    expect(intro("fr", "2026-12-31", "2027-01-01")).toContain("entre le 31 décembre 2026 et le 1er janvier 2027 :");
    expect(intro("en", "2026-12-31", "2027-01-01")).toContain("between December 31, 2026 and January 1, 2027:");
    const badge = (locale: Locale) => live("coding-agents", locale, readOn("2026-12-30", "2026-12-31", "2027-01-01")).verifiedBadge;
    expect(badge("fr")).toStartWith("Vérifié les 30 décembre 2026, 31 décembre 2026 et 1er janvier 2027, ");
    expect(badge("en")).toStartWith("Checked on December 30, 2026, December 31, 2026 and January 1, 2027, ");
  });

  test("count the rows and the sources of the page", () => {
    for (const locale of locales) {
      const grown = (id: string) =>
        live(id, locale, (file) => {
          file.chapters[0].stats.push({ ...file.chapters[0].stats[0], id: "one-more" });
          file.methodology.sources.push("https://example.com");
        });
      for (const id of ids) {
        const [now, next] = [DATASETS[id][locale], grown(id)];
        const counts = (data: Dataset) => [rows(data).length, data.methodology.sources.length];
        expect(next.verifiedBadge).toContain(String(counts(now)[1] + 1));
        if (/\{count\}/.test(template(id, locale).intro)) expect(next.intro).toContain(` ${counts(now)[0] + 1} `);
      }
    }
  });

  test("do not move with the time zone of the server", () => {
    const zone = process.env.TZ;
    try {
      for (const tz of ["Pacific/Kiritimati", "America/Los_Angeles", "Europe/Paris"]) {
        process.env.TZ = tz;
        expect(live("prix-modeles-ia", "fr", readOn("2027-01-01")).seoDescription).toContain("en janvier 2027 :");
        expect(live(CALENDAR, "en", readOn("2027-01-01")).faq[0].a).toStartWith("As of January 1, 2027,");
        // The clocks change between these two days, in Paris as in Los Angeles.
        expect(daysBetween("2027-03-01", "2027-04-01")).toBe(31);
      }
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });
});

describe("titles and metas", () => {
  for (const locale of locales)
    test(`${locale}: every title fits in ${TITLE_MAX} characters, whatever the month`, () => {
      const { hub, datasets } = dataFor(locale);
      for (const { seoTitle } of [hub, ...datasets]) expect([...seoTitle].length).toBeLessThanOrEqual(TITLE_MAX);
      for (const id of ids)
        for (let month = 1; month <= 12; month++) {
          const { seoTitle } = live(id, locale, readOn(`2027-${String(month).padStart(2, "0")}-28`));
          expect({ seoTitle, fits: [...seoTitle].length <= TITLE_MAX }).toEqual({ seoTitle, fits: true });
        }
    });

  test("the English calendar names its last releases, as many as its description can hold", () => {
    const named = (...names: string[]) =>
      live(CALENDAR, "en", (file) => {
        const { stats } = file.chapters[3];
        names.forEach((model, i) =>
          stats.push({ ...stats[0], id: `next-${i}`, model, valueInput: 20310101 + i }),
        );
      }).seoDescription;
    expect(DATASETS[CALENDAR].en.seoDescription).toContain(releasesOf(DATASETS[CALENDAR].en)[0].name);
    expect(named("A", "B", "C")).toStartWith("Latest AI model releases: C, B, A. ");
    const long = "A model with a name as long as this one";
    expect(named(long + " 1", long + " 2", long + " 3")).toStartWith(`Latest AI model releases: ${long} 3, ${long} 2. `);
    expect(named(long + " 1", long + " 2", long + " 3").length).toBeLessThanOrEqual(META_MAX);
  });

  test("the social cards repeat them, and the addresses stay", () => {
    for (const locale of locales) {
      const { hub, datasets } = dataFor(locale);
      for (const page of [hub, ...datasets]) {
        const { title, description, openGraph, twitter, alternates } = dataMetadata(page);
        expect(title).toEqual({ absolute: page.seoTitle });
        expect(description).toBe(page.seoDescription);
        for (const card of [openGraph, twitter])
          expect(card).toMatchObject({ title: page.seoTitle, description: page.seoDescription });
        expect(openGraph).toMatchObject({ url: absoluteUrl(page.slug) });
        const [fr, en] = locale === "fr" ? [page.slug, page.alternate] : [page.alternate, page.slug];
        expect(alternates).toMatchObject({
          canonical: absoluteUrl(page.slug),
          languages: { fr: absoluteUrl(fr), en: absoluteUrl(en), "x-default": absoluteUrl(fr) },
        });
      }
    }
  });
});

describe("the last release", () => {
  /** Read straight from the rows, without the code under test. */
  const last = (data: Dataset) =>
    rows(data)
      .filter(({ kind }) => kind === "release")
      .reduce((a, b) => (b.valueInput! >= a.valueInput! ? b : a));

  for (const locale of locales)
    test(`${locale}: the FAQ gives the one of the rows, on the page as in its JSON-LD`, () => {
      const data = DATASETS[CALENDAR][locale];
      const { model, figure } = last(data);
      const [{ q, a }] = data.faq;
      // Another model may share its day, and stand between its name and that day.
      expect(a).toContain(locale === "fr" ? `la dernière sortie majeure est ${model} ` : `the latest major release is ${model} `);
      expect(a).toContain(locale === "fr" ? ` le ${figure}, ` : ` on ${figure}, `);
      expect(q).toContain(figure.slice(-4));
      const faq = dataSchemas(data).find((schema) => schema && "@type" in schema && schema["@type"] === "FAQPage");
      expect(faq).toMatchObject({
        mainEntity: data.faq.map((item) => ({ name: item.q, acceptedAnswer: { text: item.a } })),
      });
    });

  const added = (locale: Locale, ...days: number[]) =>
    live(CALENDAR, locale, (file) => {
      readOn("2031-02-03")(file);
      const { stats } = file.chapters[3];
      for (const [i, day] of days.entries())
        stats.push({ ...stats[0], id: `next-${i}`, model: `Model ${i + 1}`, valueInput: day });
    });

  test("moves on with the rows, and the intervals with it", () => {
    const [fr, en] = locales.map((locale) => added(locale, 20301228, 20301230, 20301230, 20310102, 20310102));
    expect(fr.faq[0]).toEqual({
      q: "Quel est le dernier modèle frontière sorti en 2031 ?",
      a: "Au 3 février 2031, la dernière sortie majeure est Model 5 et Model 4 le 2 janvier 2031, trois jours après Model 3 et Model 2 (30 décembre 2030) et cinq jours après Model 1 (28 décembre 2030).",
    });
    expect(en.faq[0]).toEqual({
      q: "What is the latest frontier AI model released in 2031?",
      a: "As of February 3, 2031, the latest major release is Model 5 and Model 4 on January 2, 2031, three days after Model 3 and Model 2 (December 30, 2030) and five days after Model 1 (December 28, 2030).",
    });
    expect(fr.intro).toContain("entre février 2019 et janvier 2031");
    expect(fr.intro).toContain("pour les sorties de 2025 à 2031, le 3 février 2031 pour celles de 2019 à 2024.");
    expect(en.intro).toContain("for the releases of 2025 to 2031, on February 3, 2031 for those of 2019 to 2024.");
    expect(added("fr", 20310101, 20310102).faq[0].a).toContain("un jour après Model 1 (1er janvier)");
    expect(added("en", 20310101, 20310131).faq[0].a).toContain("30 days after Model 1 (January 1)");
  });
});

describe("the check itself", () => {
  const typed = (id: string, locale: Locale, change: (file: Dataset) => void) => {
    const file = template(id, locale);
    change(file);
    return hardCoded(id, locale, file).join("\n");
  };

  test("fails on a date, a year or a count typed in", () => {
    expect(typed("prix-modeles-ia", "fr", (f) => (f.seoTitle = "Prix des modèles IA en 2026"))).toContain('seoTitle: "2026"');
    expect(typed("prix-modeles-ia", "fr", (f) => (f.seoDescription = "Prix en décembre 2026"))).toContain('"décembre 2026"');
    expect(typed("prix-modeles-ia", "en", (f) => (f.intro = "Checked between December 28 and 30, 2026"))).toContain('"December 28"');
    expect(typed("ia-souveraine", "en", (f) => (f.intro = "This page compiles 30 official figures"))).toContain('"30 official figures"');
    expect(typed("modeles-open-weight", "en", (f) => (f.title = "Models in late 2026"))).toContain('"late 2026"');
  });

  test("fails on a FAQ date no row holds, or that says when a page was read", () => {
    const faq = (id: string, locale: Locale, q: string, a: string) => typed(id, locale, (f) => (f.faq = [{ q, a }]));
    expect(faq("benchmarks-modeles-ia", "fr", "", "relevé le 28 décembre 2026")).toContain("a day of reading");
    expect(faq("benchmarks-modeles-ia", "fr", "", "son annonce du 20 décembre 2026")).toContain("in no row");
    expect(faq("benchmarks-modeles-ia", "fr", "", "son annonce du 21 décembre 2026")).toBe("");
    expect(faq("benchmarks-modeles-ia", "en", "Which is the best in December 2026?", "")).toContain("{month}");
    expect(faq("ia-souveraine", "en", "How many at the end of 2026?", "")).toContain("the end of 2026");
    expect(faq("modeles-open-weight", "en", "Which one leads in late 2026?", "Kimi K3.1 Pro")).toContain('"late 2026"');
    expect(faq("prix-modeles-ia", "en", "", "In 2031")).toContain('"2031"');
    expect(faq("prix-modeles-ia", "en", "How much in 2026?", "It costs $8.")).toContain("{year}");
    for (const day of ["Dec 28, 2026", "Dec. 28, 2026"])
      expect(faq("benchmarks-modeles-ia", "en", "", `Checked on ${day}`)).toContain("a day of reading");
    expect(faq("benchmarks-modeles-ia", "fr", "", "relevé le 28 déc. 2026")).toContain("a day of reading");
    expect(faq("benchmarks-modeles-ia", "en", "", "on Sept. 3, 2026")).toContain("in no row");
  });

  test("fails on a figure its rows no longer hold beside their new day", () => {
    for (const locale of locales) {
      const moved = (change: (row: Stat) => void) =>
        typed("prix-modeles-ia", locale, (file) => change(rows(file).find(({ id }) => id === "prix-01")!));
      expect(moved((row) => (row.checkedAt = "2027-02-01"))).toBe("");
      const fell = moved((row) =>
        Object.assign(row, { checkedAt: "2027-02-01", valueInput: 9, valueOutput: 45, figure: "9 / 45", label: "", note: "" }),
      );
      expect(fell).toContain('faq 1 answer: "8" is in none of the rows its tokens name');
      expect(fell).toContain('faq 1 answer: "40"');
      // Copilot Pro+ costs as much as Copilot Enterprise did: the old price is still in a row.
      const seat = typed("coding-agents", locale, (file) =>
        Object.assign(rows(file).find(({ id }) => id === "coding-17")!, { valueInput: 45, figure: "45" }),
      );
      expect(seat).toContain("coding-17 is now 45");
    }
  });

  test("fails on a model no row knows, and on a last release typed in", () => {
    expect(typed("modeles-open-weight", "fr", (f) => (f.seoDescription = "Kimi K3.1, Llama 9"))).toBe(
      'modeles-open-weight/fr.json, seoDescription: "Llama 9" is a model no current row of the page knows',
    );
    // Its price only stands in the history.
    expect(typed("prix-modeles-ia", "en", (f) => (f.seoDescription = "Prices of GPT-4o"))).toContain('"GPT-4o"');
    expect(typed(CALENDAR, "en", (f) => (f.faq[0].a = "The latest is Claude Opus 5.6"))).toContain("{latest}");
  });

  test("fails when a FAQ no longer ranks first what the rows do", () => {
    const data = structuredClone(DATASETS["benchmarks-modeles-ia"].en);
    expect(disagreements("benchmarks-modeles-ia", "en", data)).toEqual([]);
    const fourth = rows(data).slice(0, data.chapters[0].stats.length).sort((a, b) => b.valueInput! - a.valueInput!)[3];
    fourth.valueInput = 999;
    expect(disagreements("benchmarks-modeles-ia", "en", data).join()).toContain(`${fourth.model} is missing`);
    data.seoTitle = "x".repeat(TITLE_MAX + 1);
    expect(disagreements("benchmarks-modeles-ia", "en", data).join()).toContain("61 characters");
  });

  test(`only warns, past ${STALE_AFTER} days without a reading`, () => {
    const read = (day: string) => {
      const data = structuredClone(DATASETS["ia-souveraine"]);
      for (const file of Object.values(data)) readOn(day)(file);
      return { page: data };
    };
    expect(stale("2027-02-01", read("2027-01-01"), [])).toEqual([]);
    expect(stale("2027-02-02", read("2027-01-01"), [])).toEqual([
      "/fr/data/ia-souveraine: last read on 2027-01-01, 32 days ago",
      "/en/data/sovereign-ai: last read on 2027-01-01, 32 days ago",
    ]);
    expect(stale("2031-01-01", {})).toHaveLength(OBSERVED.length);
    for (const files of Object.values(DATASETS))
      expect(lastRead(rows(files.fr))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("still finds on the pages what no row can date", () => {
    for (const { page, texts } of OBSERVED)
      for (const locale of locales)
        expect(DATASETS[page][locale].faq.some(({ a }) => a.includes(texts[locale]))).toBe(true);
  });
});
