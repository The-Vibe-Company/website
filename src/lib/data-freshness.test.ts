import { describe, expect, test } from "bun:test";

import {
  chapterE,
  disagreements,
  hardCoded,
  misdated,
  OBSERVED,
  plateOf,
  problems,
  releaseCard,
  stale,
  STALE_AFTER,
  template,
  TITLE_MAX,
} from "../../scripts/check-data-freshness";
import { recorded, staleCards } from "../../scripts/data-og-record";
import { cardStat, dataFor, dataMetadata, dataSchemas, DATASETS, hubFigure, told, type Dataset, type Stat } from "./data-hub";
import { calendarDate, longDate, longMonth } from "./data-format";
import { daysBetween, launches, META_MAX, releasesOf, spelled, springAndSeptember, titleYear } from "./data-live";
import { KPIS } from "@/components/data/figures";
import { STORIES } from "@/components/data/stories";
import { reader } from "./data-reader";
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
  return told(own, other);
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
    expect(wrong("{days:souv-99}")).toThrow("souv-99");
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
        // A new reading is neither a new release nor a new study: only the date of an update moves there.
        const own = next.titleYearSource === "reading" ? "2031" : titleYear(DATASETS[id][locale])!;
        const dated = said.replace("Updated September 2031", "");
        for (const year of dated.match(/\b20\d\d\b/g) ?? []) expect(["2019", own]).toContain(year);
        // The introduction of the open-weight page only gives the part of the year.
        const day = id === "modeles-open-weight" ? { fr: "fin 2031", en: "late 2031" } : { fr: "1er septembre 2031", en: "September 1, 2031" };
        expect(intro).toContain(day[locale]);
      }
  });

  test("date a FAQ answer from the rows it names, in the other language too", () => {
    const codex = (locale: Locale) =>
      live("coding-agents", locale, (file) => {
        readOn("2031-03-04")(file);
        const day = file.locale === "en" ? "2031-03-01" : "2031-03-02";
        for (const row of rows(file)) if (/^coding-(04|05)$/.test(row.id)) row.checkedAt = day;
      }).faq[1].a;
    expect(codex("fr")).toContain("page des tarifs ChatGPT consultée le 4 mars 2031.");
    expect(codex("fr")).toContain("page tarifaire Codex consultée le 1er mars 2031,");
    expect(codex("en")).toContain("checked on March 1 and 4, 2031,");
  });

  test("date the method, the chapters and a note from the rows too", () => {
    for (const id of ids)
      for (const locale of locales) {
        const { methodology, chapters } = template(id, locale);
        const held = [methodology.points, chapters.map(({ description }) => description)].flat();
        const next = live(id, locale, readOn("2031-09-01"));
        const said = [next.methodology.points, next.chapters.map(({ description }) => description)].flat();
        for (const [i, text] of held.entries())
          if (/\{/.test(text)) expect(said[i]).toMatch(locale === "fr" ? /(1er )?septembre 2031|fin 2031/ : /September (1, )?2031|late-2031/);
      }
    const either = (id: string, locale: Locale) => live(id, locale, readOn("2031-03-02", "2031-03-04")).methodology.points[1];
    expect(either("coding-agents", "fr")).toContain("a été rouverte le 2 ou le 4 mars 2031, et le chiffre");
    expect(either("coding-agents", "en")).toContain("was reopened on March 2 or 4, 2031, and the figure");
  });

  test("date the open-weight scores from all of them, and nothing else", () => {
    for (const locale of locales) {
      const file = template("modeles-open-weight", locale);
      const scores = rows(file).filter(({ kind }) => kind === "index").map(({ id }) => id);
      const note = rows(file).find(({ id }) => id === "ow-20")!.note;
      for (const text of [file.methodology.points[1], note])
        expect(/\{days?:([^{}]*)\}/.exec(text)![1].split(",")).toEqual(scores);
      const next = live("modeles-open-weight", locale, (data) => {
        readOn("2031-04-09")(data);
        for (const row of rows(data)) if (row.kind === "index") row.checkedAt = "2031-02-03";
      });
      const day = locale === "fr" ? "3 février 2031" : "February 3, 2031";
      const [scored, priced] = next.chapters.slice(2, 4);
      for (const text of [next.methodology.points[1], scored.description, scored.stats[0].note]) expect(text).toContain(day);
      expect(priced.description).toEndWith(locale === "fr" ? "observé en avril 2031." : "in April 2031.");
    }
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

describe("the year of a title", () => {
  const SOURCES: Record<string, string> = {
    "prix-modeles-ia": "reading",
    "prix-intelligence-ia": "reading",
    "benchmarks-modeles-ia": "reading",
    "coding-agents": "reading",
    "modeles-open-weight": "reading",
    [CALENDAR]: "release",
    "adoption-ia-entreprise": "study",
    "cout-projet-ia": "study",
    "ia-souveraine": "study",
  };
  const studies = ids.filter((id) => SOURCES[id] === "study");
  const titles = ({ title, seoTitle, seoDescription }: Dataset) => [title, seoTitle, seoDescription].join(" ; ");

  test("comes from what each page is about", () => {
    for (const id of ids)
      for (const locale of locales) expect([id, DATASETS[id][locale].titleYearSource]).toEqual([id, SOURCES[id]]);
    // Read straight from the rows, without the code under test. None of these files holds a later year.
    const last = (values: (string | null | undefined)[]) => values.map(String).sort().at(-1)!.slice(0, 4);
    for (const id of ids)
      for (const locale of locales) {
        const data = DATASETS[id][locale];
        const expected = {
          reading: () => last(rows(data).map(({ checkedAt }) => checkedAt)),
          release: () => last(rows(data).filter(({ kind }) => kind === "release").map(({ valueInput }) => String(valueInput))),
          study: () => last(rows(data).filter(({ forecast }) => !forecast).map(({ year }) => year)),
        }[SOURCES[id]]!();
        // The English calendar says when it was updated, and no other year.
        if (id === CALENDAR && locale === "en")
          expect(data.seoTitle).toBe(`AI Model Releases: Latest Dates (Updated ${longMonth(lastRead(rows(data)), false)})`);
        else expect(data.seoTitle).toContain(expected);
        if (id === CALENDAR && locale === "fr") {
          expect(data.seoTitle).toBe(`Sorties de modèles IA 2019-${expected} : chronologie vérifiée`);
          expect(data.seoDescription).toContain(`de 2019 à ${expected} :`);
        }
      }
  });

  test("moves on the calendar with a release, not with a reading", () => {
    const next = (day?: number) =>
      live(CALENDAR, "fr", (file) => {
        readOn("2031-03-01")(file);
        const { stats } = file.chapters[3];
        if (day) stats.push({ ...stats[0], id: "next", model: "Model 1", valueInput: day });
      });
    expect(titles(next())).toBe(titles(DATASETS[CALENDAR].fr));
    expect(next(20310215).seoTitle).toBe("Sorties de modèles IA 2019-2031 : chronologie vérifiée");
    expect(next(20310215).seoDescription).toContain("de 2019 à 2031 :");
  });

  test("moves on a page of studies with a new study, not with a forecast or a later date", () => {
    for (const id of studies)
      for (const locale of locales) {
        const next = (row: Partial<Stat>) =>
          live(id, locale, (file) => {
            readOn("2031-03-01")(file);
            const { stats } = file.chapters[0];
            stats.push({ ...stats[0], forecast: undefined, checkedAt: "2031-03-01", id: "next", ...row } as Stat);
          });
        expect(next({ year: "2031" }).seoTitle).toContain("2031");
        for (const row of [{ year: "2025" }, { year: "2031", forecast: true }, { year: "2032" }])
          expect(next(row).seoTitle).toBe(DATASETS[id][locale].seoTitle);
      }
  });

  test("stops the build when its source is unknown", () => {
    expect(titleYear({ ...template("ia-souveraine", "fr"), titleYearSource: "toString" })).toBeUndefined();
    expect(() => live("ia-souveraine", "fr", (file) => (file.titleYearSource = "lecture"))).toThrow("{year}");
  });

  test("is held by the check", () => {
    const said = (id: string, locale: Locale, change: Partial<Dataset>) =>
      disagreements(id, locale, { ...DATASETS[id][locale], ...change }).join("\n");
    const wrong = '"2031" is not ';
    const now = titleYear(DATASETS["adoption-ia-entreprise"].fr);
    expect(said("adoption-ia-entreprise", "fr", { seoTitle: "Adoption IA 2031" })).toContain(wrong + now);
    expect(said("adoption-ia-entreprise", "fr", { seoTitle: `Adoption IA ${now} (mis à jour en janvier 2031)` })).toBe("");
    expect(said("cout-projet-ia", "en", { seoDescription: "Costs in January 2031" })).toContain(wrong);
    expect(said(CALENDAR, "fr", { seoTitle: "Sorties 2019-2031" })).toContain(wrong);
    expect(said("coding-agents", "en", { seoTitle: "Coding agents 2031" })).toContain(wrong);

    const pair = (change: (row: Stat) => void, only?: Locale) => {
      const files = structuredClone(DATASETS["cout-projet-ia"]);
      for (const locale of locales) if (!only || only === locale) change(rows(files[locale]).find(({ id }) => id === "cout-01")!);
      return misdated("cout-projet-ia", files).join("\n");
    };
    expect(pair(() => {})).toBe("");
    expect(pair((row) => (row.forecast = undefined))).toContain('say "forecast": true');
    // Whatever the words, a year after the reading has to be explained.
    const said2099 = (forecast?: boolean) => pair((row) => Object.assign(row, { forecast, figure: "6 000 en 2099", label: "", sample: "" }));
    expect(said2099()).toContain('say "forecast": true');
    for (const forecast of [true, false]) expect(said2099(forecast)).toBe("");
    expect(pair((row) => (row.year = "2024"), "en")).toContain("not the same year");
    expect(pair((row) => (row.year = "2099"))).toContain("after its reading");
    const law = structuredClone(DATASETS["ia-souveraine"]);
    for (const locale of locales)
      Object.assign(rows(law[locale]).find(({ id }) => id === "souv-21")!, { forecast: undefined, checkedAt: "2027-01-01" });
    expect(misdated("ia-souveraine", law)).toHaveLength(2);
  });
});

describe("the part of the year on the open-weight page", () => {
  const texts = (data: Dataset) => [
    data.chapters[0].description,
    data.chapters[2].question,
    rows(data).find(({ id }) => id === "ow-27")!.note,
    data.internalLinks.toThisPage[1].anchor,
  ];
  const said = { fr: ["début 2027", "fin 2031"], en: [/early[ -]2027/, /late[ -]2031/] };
  for (const locale of locales) {
    test(`${locale}: follows the last reading in the heading, the description, the note and the anchor`, () => {
      const [early, later] = said[locale];
      for (const text of texts(live("modeles-open-weight", locale, readOn("2027-01-01")))) expect(text).toMatch(early);
      for (const text of texts(live("modeles-open-weight", locale, readOn("2031-09-01")))) expect(text).toMatch(later);
    });

    test(`${locale}: fails the check when typed in`, () => {
      const old = locale === "fr" ? "fin 2026" : "late 2026";
      const changes: ((file: Dataset) => void)[] = [
        (file) => (file.chapters[0].description = old),
        (file) => (file.chapters[2].question = old),
        (file) => (rows(file).find(({ id }) => id === "ow-27")!.note = old),
        (file) => (file.internalLinks.toThisPage[1].anchor = old),
      ];
      const where = ["description of ", "heading of ", "note of ow-27", "anchor 2"];
      changes.forEach((change, i) => {
        const file = template("modeles-open-weight", locale);
        readOn("2027-01-01")(file);
        change(file);
        // Another note may hold a part of a year that was past when it was written.
        const found = hardCoded("modeles-open-weight", locale, file).filter((line) => line.includes(where[i]) && line.includes(old));
        expect(found).toHaveLength(1);
        expect(found[0]).toContain(`"${old}"`);
      });
      // An older one dates an event, whatever the last reading.
      const past = template("modeles-open-weight", locale);
      readOn("2027-01-01")(past);
      rows(past).find(({ id }) => id === "ow-27")!.note = locale === "fr" ? "Sorti fin 2025." : "First released in late 2025.";
      expect(hardCoded("modeles-open-weight", locale, past).join()).not.toContain("note of ow-27");
    });
  }
});

describe("a count in words", () => {
  const WORDS = {
    fr: "un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt vingt_et_un vingt-deux vingt-trois vingt-quatre vingt-cinq vingt-six vingt-sept vingt-huit vingt-neuf trente",
    en: "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two twenty-three twenty-four twenty-five twenty-six twenty-seven twenty-eight twenty-nine thirty",
  };
  for (const locale of locales)
    test(`${locale}: from 1 to 30, then up to 69, and in figures past it`, () => {
      const fr = locale === "fr";
      const words = WORDS[locale].split(" ").map((word) => word.replaceAll("_", " "));
      expect(words).toHaveLength(30);
      expect(words.map((_, i) => spelled(i + 1, fr))).toEqual(words);
      expect([31, 42, 69, 70].map((count) => spelled(count, fr))).toEqual(
        fr ? ["trente et un", "quarante-deux", "soixante-neuf", "70"] : ["thirty-one", "forty-two", "sixty-nine", "70"],
      );
    });
});

describe("the last release", () => {
  /** Read straight from the rows, without the code under test. */
  const last = (data: Dataset) =>
    rows(data)
      .filter(({ kind }) => kind === "release")
      .reduce((a, b) => (b.valueInput! >= a.valueInput! ? b : a));
  const first = (data: Dataset) =>
    rows(data)
      .filter(({ kind }) => kind === "release")
      .reduce((a, b) => (b.valueInput! < a.valueInput! ? b : a));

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

  test("leads the key figures, its name and its day both read from the rows", () => {
    const says = { fr: ", la sortie la plus récente", en: ", the most recent release" };
    for (const locale of locales) {
      const lead = (data: Dataset) => KPIS[CALENDAR]({ ...reader(DATASETS[CALENDAR][locale]), data })[0];
      const data = DATASETS[CALENDAR][locale];
      const { id, valueInput } = last(data);
      // Several may share the last day: the one added last comes first.
      const names = rows(data).filter((row) => row.kind === "release" && row.valueInput === valueInput).map(({ model }) => model).reverse();
      const now = lead(data);
      expect(now.id).toBe(id);
      expect(now.label).toStartWith(names[0]);
      expect(now.label).toEndWith(names.at(-1) + says[locale]);
      const day = String(valueInput).replace(/^(\d{4})(\d\d)(\d\d)$/, "$1-$2-$3");
      expect(now.value).toMatchObject({ props: { iso: day, fr: locale === "fr" } });
      const next = lead(added(locale, 20310102, 20310102));
      expect(next).toMatchObject({
        id: "next-1",
        label: (locale === "fr" ? "Model 2 et Model 1" : "Model 2 and Model 1") + says[locale],
        value: { props: { iso: "2031-01-02" } },
      });
    }
  });

  for (const locale of locales) {
    const data = DATASETS[CALENDAR][locale];
    const image = `public/og${data.slug}.jpg`;
    /** The alt texts of its card, in the Open Graph and the Twitter tags. */
    const alts = (page: Dataset) => {
      const { openGraph, twitter } = dataMetadata(page);
      return [openGraph, twitter].map((card) => (card!.images as { alt: string }[])[0].alt);
    };

    test(`${locale}: is on the social card, in its image and its two alt texts, and a newer row takes its place`, () => {
      const { figure, label, source } = last(data);
      expect(recorded()[image]).toMatchObject({ figure, label, source });
      expect(alts(data)).toEqual([`${label} · ${figure}`, `${label} · ${figure}`]);
      expect(releaseCard(data)).toEqual([]);

      const day = { fr: "2 janvier 2031", en: "January 2, 2031" }[locale];
      const next = live(CALENDAR, locale, ({ chapters }) => {
        const { stats } = chapters[3];
        stats.push({ ...stats[0], id: "same-day", valueInput: 20310102 });
        stats.push({ ...stats[0], id: "next", figure: day, label: "Model 1", source: "Lab 1", valueInput: 20310102 });
        // Added after them, but released before.
        stats.push({ ...stats[0], id: "before", valueInput: 20301230 });
      });
      // Of two on one day, the one added last.
      expect(cardStat(next).id).toBe("next");
      expect(alts(next)).toEqual([`Model 1 · ${day}`, `Model 1 · ${day}`]);
      // The image waits for its redraw, and the check says so.
      const found = releaseCard(next);
      expect(found).toHaveLength(1);
      expect(found[0]).toStartWith(
        `${image}, image: "${figure} · ${label} · ${source}" is not the last release, next, "${day} · Model 1 · Lab 1": `,
      );
      expect(found[0]).toContain(`bun run data-og:generate ${CALENDAR}`);
    });

    test(`${locale}: fails the check when the card shows the release before it, even as recorded`, () => {
      const older = live(CALENDAR, locale, ({ chapters }) => {
        for (const chapter of chapters) chapter.stats = chapter.stats.filter(({ id }) => id !== last(data).id);
      });
      const { figure, label, source } = last(older);
      const record = structuredClone(recorded());
      Object.assign(record[image], { figure, label, source });
      const [now, then] = [data, older].map(dataMetadata);
      const where = (...found: Parameters<typeof releaseCard>) =>
        releaseCard(...found).map((line) => line.slice(image.length + 2).split(": ")[0]);
      // The card of the older release agrees with its record and its tags: only the rows tell.
      expect(releaseCard(older, record, then)).toEqual([]);
      expect(where(data, record, then)).toEqual(["image", "og:image:alt", "twitter:image:alt"]);
      // Each of the three is held on its own.
      expect(where(data, record, now)).toEqual(["image"]);
      expect(where(data, recorded(), { ...now, openGraph: then.openGraph })).toEqual(["og:image:alt"]);
      expect(where(data, recorded(), { ...now, twitter: then.twitter })).toEqual(["twitter:image:alt"]);
      expect(where(data, recorded(), {})).toEqual(["og:image:alt", "twitter:image:alt"]);
      expect(where(data, {}, now)).toEqual(["image"]);
    });
  }

  for (const locale of locales)
    test(`${locale}: chapter E gives the one of its rows, and the first one, and newer or older rows change them`, () => {
      const sentence = {
        fr: (from: string, to: string) => `La première sortie retenue date du ${from}, la dernière du ${to}.`,
        en: (from: string, to: string) => `The first release listed dates from ${from}, the last from ${to}.`,
      }[locale];
      const data = DATASETS[CALENDAR][locale];
      const closed = { ...data, chapters: [data.chapters[3]] };
      const [from, to] = [first(closed), last(closed)].map(({ valueInput }) =>
        calendarDate(String(valueInput).replace(/^(\d{4})(\d\d)(\d\d)$/, "$1-$2-$3"), locale === "fr"),
      );
      expect(chapterE(data)).toMatchObject({ id: last(closed).id, opens: to, said: sentence(from, to) });

      // Outside 2026: they stay the first one and the last one, whatever the chapter holds.
      const [older, newer] = locale === "fr" ? ["14 avr. 2025", "2 janv. 2031"] : ["Apr 14, 2025", "Jan 2, 2031"];
      const next = added(locale, 20310102, 20301230, 20250414);
      expect(chapterE(next)).toMatchObject({ id: "next-0", opens: newer, said: sentence(older, newer) });
      expect(disagreements(CALENDAR, locale, next).join()).not.toContain("chapter E");
    });

  for (const locale of locales) {
    const fr = locale === "fr";
    test(`${locale}: the title of plate E counts the releases of its rows, and a newer row changes it`, () => {
      const data = DATASETS[CALENDAR][locale];
      // Counted and dated straight from the rows of its chapter, without `launches`: "juin" from "9 juin 2026".
      const closed = { ...data, chapters: [reader(data).chapter("frontiere-2026")] };
      const count = rows(closed).filter(({ kind }) => kind === "release").length;
      const [from, to] = [first(closed), last(closed)].map(({ figure }) => /\p{L}{3,}/u.exec(figure)![0]);
      const title = (n: number) =>
        fr
          ? `${/^[aeiou]/.test(from) ? "D’" : "De "}${from} à ${to}, ${spelled(n, fr)} lancements`
          : `From ${from} to ${to}, ${spelled(n, fr)} launches`;
      expect(chapterE(data).title).toBe(title(count));
      // One more on the last day: the same months, and one launch more.
      const one = added(locale, last(closed).valueInput!);
      expect(chapterE(one).title).toBe(title(count + 1));
      expect(disagreements(CALENDAR, locale, one).join()).not.toContain("chapter E");
      // Its months are those of the first release and of the last, in whatever order the rows stand.
      expect(chapterE(added(locale, 20310214, 20250414)).title).toBe(
        fr ? `D’avril à février, ${spelled(count + 2, fr)} lancements` : `From April to February, ${spelled(count + 2, fr)} launches`,
      );
      // An open-weight release belongs to another chapter.
      const open = live(CALENDAR, locale, ({ chapters }) => {
        const { stats } = chapters[4];
        stats.push({ ...stats[0], id: "next-open", valueInput: 20261231 });
      });
      expect(chapterE(open).title).toBe(chapterE(DATASETS[CALENDAR][locale]).title);
    });

    test(`${locale}: the title of plate E agrees with a single release, or a single month`, () => {
      const data = DATASETS[CALENDAR][locale];
      const some = (...days: number[]) => {
        const chapter = data.chapters[3];
        return { chapters: [{ ...chapter, stats: days.map((valueInput) => ({ ...chapter.stats[0], valueInput })) }] };
      };
      expect(launches(some(20261231), fr)).toBe(fr ? "En décembre, un lancement" : "In December, one launch");
      expect(launches(some(20261201, 20261231), fr)).toBe(fr ? "En décembre, deux lancements" : "In December, two launches");
    });

    test(`${locale}: the title of plate F counts the releases of its rows, and new ones change it`, () => {
      const OPEN = "open-weight-2026";
      /** As the page draws it, with some open-weight releases more: a title typed in would not move. */
      const plateF = (...days: number[]) => {
        const data = live(CALENDAR, locale, ({ chapters }) => {
          const { stats } = chapters.find(({ id }) => id === OPEN)!;
          for (const [i, day] of days.entries()) stats.push({ ...stats[0], id: `next-${i}`, valueInput: day });
        });
        return plateOf("F", STORIES[CALENDAR](reader(data)).find(({ id }) => id === OPEN)!.body)!.title;
      };
      // Counted straight from the rows of its chapter, without `springAndSeptember`.
      const days = reader(DATASETS[CALENDAR][locale]).rows(OPEN).map(({ valueInput }) => valueInput!);
      const spring = days.filter((day) => day > 20260319 && day < 20260621).length;
      const september = days.filter((day) => day > 20260831).length;
      const title = (...counts: number[]) => {
        const [first, then] = counts.map((n) => spelled(n, fr).replace(/un$/, "une"));
        const start = first[0].toUpperCase() + first.slice(1);
        return fr ? `${start} sorties au printemps, ${then} à partir de septembre` : `${start} in spring, ${then} from September on`;
      };
      expect(plateF()).toBe(title(spring, september));
      // The first day of spring and its last one.
      expect(plateF(20260320, 20260620)).toBe(title(spring + 2, september));
      // From September 1 on, the next year and its spring included.
      expect(plateF(20260901, 20270105, 20270410)).toBe(title(spring, september + 3));
      // Before spring, or between the two: on the calendar, in neither count.
      expect(plateF(20260319, 20260621, 20260831)).toBe(title(spring, september));
    });

    test(`${locale}: the title of plate F keeps its words, and agrees with a single release`, () => {
      const some = (spring: number, september: number) => {
        const [{ stats, ...chapter }] = DATASETS[CALENDAR][locale].chapters;
        const days = [...Array(spring).fill(20260424), ...Array(september).fill(20260910)];
        return springAndSeptember({ chapters: [{ ...chapter, stats: days.map((valueInput) => ({ ...stats[0], valueInput })) }] }, fr);
      };
      expect(some(2, 8)).toBe(fr ? "Deux sorties au printemps, huit à partir de septembre" : "Two in spring, eight from September on");
      expect(some(1, 1)).toBe(fr ? "Une sortie au printemps, une à partir de septembre" : "One in spring, one from September on");
      expect(some(3, 21)).toBe(fr ? "Trois sorties au printemps, vingt et une à partir de septembre" : "Three in spring, twenty-one from September on");
    });
  }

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
    expect(fr.intro).toContain("pour les sorties de 2025 à 2031 et pour celles de 2019 à 2024.");
    expect(en.intro).toContain("for the releases of 2025 to 2031 and for those of 2019 to 2024.");
    expect(added("fr", 20310101, 20310102).faq[0].a).toContain("un jour après Model 1 (1er janvier)");
    expect(added("en", 20310101, 20310131).faq[0].a).toContain("30 days after Model 1 (January 1)");
  });
});

describe("the social cards", () => {
  const drawn = recorded();

  test("are all recorded, and the hub counts every row", () => {
    const pages = locales.flatMap((locale) => [dataFor(locale).hub, ...dataFor(locale).datasets]);
    expect(Object.keys(drawn).sort()).toEqual(pages.map(({ slug }) => `public/og${slug}.jpg`).sort());
    for (const locale of locales) {
      const count = ids.reduce((sum, id) => sum + rows(DATASETS[id][locale]).length, 0);
      expect(hubFigure(locale)).toStartWith(`${count} `);
    }
  });

  test("fail the check when a figure is added and the hub is not redrawn", () => {
    const { fr } = DATASETS["benchmarks-modeles-ia"];
    fr.statsCount += 1;
    try {
      const image = "public/og/fr/data.jpg";
      expect(problems()).toContain(
        `${image} says "${drawn[image].figure}", not "${hubFigure("fr")}": redraw it with bun run data-og:generate hub`,
      );
    } finally {
      fr.statsCount -= 1;
    }
  });

  for (const locale of locales)
    test(`${locale}: fail the check when a release is added and the card of the calendar is not redrawn`, () => {
      const data = DATASETS[CALENDAR][locale];
      const { stats } = data.chapters[3];
      stats.push({ ...stats[0], id: "next", figure: longDate("2031-01-02", locale === "fr"), valueInput: 20310102 });
      try {
        const expected = releaseCard(data);
        expect(expected).toHaveLength(1);
        expect(problems()).toContain(expected[0]);
      } finally {
        stats.pop();
      }
    });

  test("are stale with an old text, another image or no record", () => {
    const image = "public/og/en/data/ai-model-benchmarks.jpg";
    const after = (change: (record: typeof drawn) => void) => {
      const record = structuredClone(drawn);
      change(record);
      return staleCards(record).filter((line) => line.startsWith(image)).join("\n");
    };
    expect(after(() => {})).toBe("");
    expect(after((record) => (record[image].label = "Score of an older model"))).toBe(
      `${image} says "Score of an older model", not "${drawn[image].label}": redraw it with bun run data-og:generate benchmarks-modeles-ia`,
    );
    // As after a merge that keeps one side of the image and the other side of the record.
    expect(after((record) => (record[image].sha256 = "0"))).toStartWith(`${image} is not the image `);
    expect(after((record) => delete record[image])).toStartWith(`${image} is not in `);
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

  test("fails on a day of reading typed in a method point, a chapter or a note", () => {
    const says = (locale: Locale, text: string) => [
      typed("modeles-open-weight", locale, (f) => (f.methodology.points[1] = text)),
      typed("modeles-open-weight", locale, (f) => (f.chapters[2].description = text)),
      typed("modeles-open-weight", locale, (f) => (f.chapters[2].stats[0].note = text)),
    ];
    for (const text of ["Scores relevés le 28 décembre 2026", "rouverte le 28 ou le 30 décembre 2026", "évalués au 28 décembre 2026", "coût observé en décembre 2026"]) {
      const [point, chapter, note] = says("fr", text);
      expect(point).toContain("method point 2: ");
      expect(chapter).toContain("description of intelligence-benchmarks: ");
      expect(note).toContain("note of ow-20: ");
      for (const found of [point, chapter, note]) expect(found).toContain("is a day of reading");
    }
    for (const text of ["reopened on December 28 or 30, 2026", "evaluated as of December 28, 2026"])
      for (const found of says("en", text)) expect(found).toContain("is a day of reading");
    // No verb of reading, but no row has that month either.
    expect(typed("modeles-open-weight", "en", (f) => (f.chapters[3].description = "cost per task in December 2026"))).toContain("in no row");
    // What a source says of itself stays.
    expect(typed("adoption-ia-entreprise", "fr", (f) => (f.chapters[0].stats[0].note = "Étude publiée le 15 décembre 2026."))).toBe("");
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
    const fourth = rows(data).find(({ id }) => id === "bench-04")!;
    fourth.valueInput = 999;
    expect(disagreements("benchmarks-modeles-ia", "en", data).join()).toContain(`${fourth.model} is missing`);
    const scores = structuredClone(DATASETS["modeles-open-weight"].fr);
    rows(scores).find(({ id }) => id === "ow-21")!.valueInput = 999;
    expect(disagreements("modeles-open-weight", "fr", scores).join()).toContain("note of ow-20: DeepSeek-V4.1-Flash");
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

  test("still finds on the pages what no row can date, on the day it was seen", () => {
    for (const { page, seen, texts } of OBSERVED)
      for (const locale of locales) {
        expect(texts[locale]).toContain(longDate(seen, locale === "fr"));
        expect(DATASETS[page][locale].faq.some(({ a }) => a.includes(texts[locale]))).toBe(true);
      }
  });
});
