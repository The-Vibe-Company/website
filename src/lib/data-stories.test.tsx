import { describe, expect, test } from "bun:test";
import { isValidElement, type ComponentProps, type ElementType, type ReactElement } from "react";

import type { TipData } from "@/components/data/kit/core";
import type { Tick } from "@/components/data/kit/plot";
import { Lanes, Rows, Scenario } from "@/components/data/live";
import { parameters } from "@/components/data/figures";
import { MOMENTS } from "@/components/data/moments";
import { Fig } from "@/components/data/parts";
import { STORIES } from "@/components/data/stories";
import { band, body, decoded, locales, marks, render, stream } from "./data-test-kit";
import { DATA_LICENSE, dataFor, downloadUrl, extensions, publicDataFor, type Stat } from "./data-hub";
import { EU, contrast, gap, sector } from "./enterprise-series";
import { initialView } from "./observation-store";
import { readSeries, sliceOf } from "./enterprise-series-store";
import { reader } from "./data-reader";
import { labName, providerShape } from "./data-viz";
import { absoluteUrl } from "./site";

/*
 * The promise of the Data Hub: a figure on the page is a figure of the JSON.
 * Two readings of every page hold it to that. One takes the HTML a reader gets,
 * the other everything the charts receive, tabs and tooltips included. Only the
 * simulators, which say so and carry `data-simulated`, may compute.
 */

const NUMBER = {
  fr: /\d{1,3}(?:[\u00a0\u202f]\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g,
  en: /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g,
};
/** The files also group thousands with plain spaces: "272 000 tokens". */
const SPACED = /\d{1,3}(?: \d{3})+(?:,\d+)?/g;
type Locale = keyof typeof NUMBER;

const numbers = (text: string, locale: Locale, pattern = NUMBER[locale]) =>
  [...text.matchAll(pattern)].map(([written]) => ({
    written,
    value: Number(
      locale === "fr"
        ? written.replace(/\s/g, "").replace(",", ".")
        : written.replaceAll(",", ""),
    ),
  }));

/** Every number of a dataset, in its fields and in its sentences. */
function held(data: unknown) {
  const found = new Set<number>();
  JSON.stringify(data, (_, value) => {
    if (typeof value === "number") found.add(value);
    if (typeof value === "string")
      for (const { value: number } of [
        ...numbers(value, "fr"),
        ...numbers(value, "fr", SPACED),
        ...numbers(value, "en"),
      ])
        found.add(number);
    return value;
  });
  return found;
}

// Only measurements and captions in this page's server-rendered observation slice.
function heldSeries(locale: Locale, dataset?: string) {
  const { view, options } = initialView(locale, dataset);
  return held([
    options.map(o => o.label), view.label, view.description, view.page, view.pages, view.total,
    view.rows.map(row => [row.name, row.display, row.year, row.related, row.sources.map(p => p.capturedAt.slice(0,10))]),
  ]);
}

/** Amounts of a text, each with its currency: "23 €" gives "23 €", "$20" gives "20 $". */
const AMOUNT = {
  fr: /(?<![\d,])(?:\d{1,3}(?:\s\d{3})+|\d+)(?:,\d+)?\s?[$€]/g,
  en: /[$€](?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g,
};
const amounts = (text: string, locale: Locale) =>
  (text.match(AMOUNT[locale]) ?? []).map(
    (written) =>
      numbers(written.replace(/(\d) (?=\d)/g, "$1\u00a0"), locale)[0].value +
      (written.includes("€") ? " €" : " $"),
  );

/** A page without its simulators, which compute. */
const measured = (html: string) =>
  new HTMLRewriter()
    .on("[data-simulated]", { element: (e) => void e.remove() })
    .transform(new Response(html))
    .text();

/** Texts and spoken labels of a page, its simulators left out. */
async function texts(html: string) {
  const found: string[] = [];
  let text = "";
  await new HTMLRewriter()
    .on("*", {
      element(e) {
        for (const name of ["aria-label", "aria-valuetext", "title", "alt"])
          found.push(decoded(e.getAttribute(name) ?? ""));
      },
    })
    .onDocument({
      text(chunk) {
        text += chunk.text;
        if (!chunk.lastInTextNode) return;
        found.push(decoded(text));
        text = "";
      },
    })
    .transform(new Response(await measured(html)))
    .text();
  return found;
}

/**
 * Props that address a row or shape a drawing, and the dataset itself. A row carries its
 * day to charts that do not draw it: the one that does writes it in the label of the mark.
 * It also carries the day it was checked, which no chart writes.
 */
const SILENT = new Set(
  "id ids key href url archive_url archived_at chapter className style shape d viewBox date checkedAt effectiveDate rankDay focus beatenBy r".split(" "),
);
const entries = (node: object) =>
  Object.entries(isValidElement(node) ? (node.props as object) : node);

/** Strings handed to the charts of a story, for the reader to see. */
function props(node: unknown): string[] {
  if (typeof node === "string") return [node];
  if (!node || typeof node !== "object") return [];
  return entries(node).flatMap(([name, value]) => (SILENT.has(name) ? [] : props(value)));
}

/** Every element of one type in a story, with its props. */
function elements<T extends ElementType>(
  node: unknown,
  type: T,
): ReactElement<ComponentProps<T>>[] {
  if (!node || typeof node !== "object") return [];
  if (isValidElement(node) && node.type === type)
    return [node as ReactElement<ComponentProps<T>>];
  return entries(node).flatMap(([name, value]) =>
    SILENT.has(name) ? [] : elements(value, type),
  );
}

/** Lines of every tooltip: what is measured, then its figure. */
function tips(node: unknown): TipData["rows"] {
  if (!node || typeof node !== "object") return [];
  return entries(node).flatMap(([name, value]) =>
    name === "tip" ? (value as TipData).rows : SILENT.has(name) ? [] : tips(value),
  );
}

/*
 * The axes of the rows as kit.css sets them. On a phone the marks are smaller and
 * stand inside the axis at its ends. Up to 500px, an axis shows its main marks
 * only: the narrowest is on a 320px phone, then on a 1024px computer.
 */
const PHONE = { size: 11, cell: 0.56, inside: true };
const COMPUTER = { size: 12, cell: 0.6, inside: false };
const AXES = [
  { ...PHONE, room: 234, all: false },
  { ...PHONE, room: 500, all: true },
  { ...COMPUTER, room: 205, all: false },
  { ...COMPUTER, room: 500, all: true },
];
/** Room between two marks, in px: what a mark leaves between its number and its unit. */
const APART = 3;

/** Left and right of a mark on an axis. */
function printed({ at, text }: Tick, { room, size, cell, inside }: (typeof AXES)[number]) {
  const line = (at * room) / 100;
  const width = size * (cell * text.length - 0.25 * (text.match(/\s/g)?.length ?? 0));
  if (inside && at < 6) return [line - 2, line - 2 + width];
  if (inside && at > 94) return [line + 2 - width, line + 2];
  return [line - width / 2, line + width / 2];
}

for (const locale of locales) {
  const { hub, datasets } = publicDataFor(locale);
  describe(`data stories (${locale})`, () => {
    for (const data of datasets) {
      const key = hub.pages.find((page) => page.url === data.slug)!.id;
      const stats = data.chapters.flatMap<Stat>((chapter) => chapter.stats);

      test(`${data.slug} shows no figure its file does not hold`, async () => {
        const page = render(body(data.slug, locale), locale);
        const sections = STORIES[key](reader(data));
        const known = held(data);
        for (const n of heldSeries(locale,key)) known.add(n);
        if (key === "adoption-ia-entreprise") {
          // Only the default server-rendered comparison, its exact derived
          // differences, and the dimensions of its selectors may appear.
          const series = readSeries()!;
          const year = Number(reader(data).row("adopt-09").year);
          const { rows } = sliceOf(series, { geo: "FR", year, tech: "ANY" });
          for (const n of held([series.years, rows.map(row => [row.size, row.value]),
            gap(rows, "FR"), gap(rows, EU), Math.abs(contrast(rows, "FR")!), EU, sector])) known.add(n);
        }
        const read = [
          // The other datasets, announced at the foot, count their own rows.
          ...(await texts(page.replace(band(page, "related"), ""))),
          ...props(sections.map(({ body, wide }) => [body, wide])),
        ].flatMap((text) => numbers(text, locale));
        expect(read.length).toBeGreaterThan(200);
        const foreign = read
          .filter(({ value }) => !known.has(value))
          .map(({ written }) => written);
        expect([...new Set(foreign)]).toEqual([]);

        const others = datasets.filter((other) => other !== data);
        const announced = (await texts(band(page, "related").replace(/^[^>]*>/, "")))
          .flatMap((text) => numbers(text, locale))
          .map(({ value }) => value);
        expect(announced).toEqual(expect.arrayContaining(others.map((d) => d.statsCount)));
      });

      test(`${data.slug} gives every row its line, its table entry and its anchor`, () => {
        const html = render(body(data.slug, locale), locale);
        const hero = html.split("</header>")[0];
        expect(marks(hero)).toEqual(stats.map((s) => s.id));
        for (const s of stats) expect(html.split(`id="${s.id}"`)).toHaveLength(2);
        const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
        expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
        // Every link inside the page leads somewhere.
        for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(id);
      });

      test(`${data.slug} can be read without its drawings`, async () => {
        const html = render(body(data.slug, locale), locale);
        const all = elements(
          STORIES[key](reader(data)).map(({ body, wide }) => [body, wide]),
          Fig,
        );
        expect(all.length).toBeGreaterThan(4);
        expect(html.split('<figure class="dh-fig')).toHaveLength(all.length + 1);
        for (const plate of all) {
          const [chart, table] = render(plate, locale)
            .split('<div class="dh-fig-body">')[1]
            .split("<table>");
          const rows = [...table.matchAll(/<th scope="row"><a href="#([^"]+)"/g)].map(
            ([, id]) => stats.find((s) => s.id === id)!,
          );
          expect(rows.length).toBeGreaterThan(0);
          for (const { figure } of rows) expect(decoded(table)).toContain(figure);

          // The table writes every number of the chart, tabs and tooltips included,
          // long or short: 10,000,000 or 10M.
          const written = held([await texts(table), rows.map((s) => s.model), data.version]);
          const counts = /<small>\d+<\/small>(?=<\/button>)/g;
          const drawn = [
            ...(await texts(chart.replace(counts, ""))),
            ...props(plate.props.children),
          ];
          const missing = drawn
            .flatMap((text) => numbers(text, locale))
            .filter(({ value }) => ![1, 1e3, 1e6].some((unit) => written.has(value / unit)));
          expect(missing).toEqual([]);

          // A model that a tooltip compares with has a row of its own.
          const compared = tips(plate.props.children)
            .map(([label]) => label)
            .filter((label) => stats.some((s) => s.model === label));
          expect(rows.map((s) => s.model)).toEqual(expect.arrayContaining(compared));
        }
      });

      test(`${data.slug} keeps the marks of its rows apart`, () => {
        const story = STORIES[key](reader(data)).map(({ body, wide }) => [body, wide]);
        const scales = elements(story, Rows).flatMap(({ props }) =>
          props.views.flatMap((view) => view.scales),
        );
        for (const { ticks } of scales)
          for (const axis of AXES) {
            const marks = ticks.filter((mark) => axis.all || !mark.minor);
            const tight = marks.filter(
              (mark, i) => i && printed(mark, axis)[0] - printed(marks[i - 1], axis)[1] < APART,
            );
            expect(tight.map((mark) => `${mark.text} on ${axis.room}px`)).toEqual([]);
          }
      });

      test(`${data.slug} writes each price in the currency of its file`, async () => {
        const page = render(body(data.slug, locale), locale).replace(/<\/?small[^>]*>/g, "");
        const sections = STORIES[key](reader(data)).map(({ body, wide }) => [body, wide]);
        const priced = new Set(
          amounts(JSON.stringify(data).replaceAll("\\u00a0", "\u00a0"), locale),
        );
        const shown = [
          ...(await texts(page.replace(band(page, "related"), ""))),
          ...props(sections),
        ].flatMap((text) => amounts(text, locale));
        expect(shown.length).toBeGreaterThan(0);
        const swapped = (amount: string) =>
          amount.replace(/[$€]/, (sign) => (sign === "$" ? "€" : "$"));
        const wrong = shown.filter(
          (amount) => !priced.has(amount) && priced.has(swapped(amount)),
        );
        expect([...new Set(wrong)]).toEqual([]);

        // An axis holds one currency, and every mark on it is priced in its own.
        for (const { props: chart } of elements(sections, Lanes)) {
          const marks = chart.lanes.flatMap((lane) => lane.marks);
          const drawn = [
            ...chart.scales.flatMap((scale) => scale.ticks.map((tick) => tick.text)),
            ...marks.flatMap((mark) => [mark.text, ...mark.tip.rows.flat()]),
          ];
          const signs = new Set(drawn.join(" ").match(/[$€]/g));
          expect(signs.size).toBeLessThanOrEqual(1);
          for (const mark of marks) {
            const { unit } = stats.find((s) => mark.id.startsWith(s.id))!;
            expect([...signs]).toEqual(/^USD/.test(unit) ? ["$"] : /^EUR/.test(unit) ? ["€"] : []);
          }
        }
      });

      test(`${data.slug} opens each chapter on one of its own figures`, () => {
        const r = reader(data);
        const html = decoded(render(body(data.slug, locale), locale));
        const french = dataFor("fr").datasets.find((d) =>
          [d.slug, d.alternate].includes(data.slug),
        )!;
        for (const [id, moment] of Object.entries(MOMENTS[key](r))) {
          const at = french.chapters.findIndex((chapter) => chapter.id === id);
          expect(data.chapters[at].stats.map((s) => s.id)).toContain(moment.id);
          expect(band(html, data.chapters[at].id)).toContain(moment.number);
        }
        expect(Object.keys(MOMENTS[key](r))).toHaveLength(data.chapters.length);
        // Ink and paper take turns from the first band to the last.
        const surfaces = [...html.matchAll(/<section id="[^"]+"( data-surface="paper")? class="dh-band/g)];
        surfaces.forEach(([, paper], i) => expect(Boolean(paper)).toBe(i % 2 === 1));
      });

      test(`${data.slug} keeps its title, questions, exports and license`, () => {
        const html = decoded(render(body(data.slug, locale), locale));
        const entry = hub.pages.find((page) => page.url === data.slug)!;
        expect(html.match(/<h1[^>]*>([^<]*)</)![1]).toBe(entry.title);
        for (const words of [entry.description, data.intro, data.signature])
          expect(html).toContain(words);
        for (const { question, description } of data.chapters) {
          expect(html).toContain(question);
          expect(html).toContain(description);
        }
        for (const { q, a } of data.faq) {
          expect(html).toContain(q);
          expect(html).toContain(a);
        }
        for (const point of [...data.methodology.points, ...data.methodology.sources])
          expect(html).toContain(point);
        for (const ext of extensions) {
          expect(html).toContain(`href="${downloadUrl(data, ext)}"`);
          expect(html).toContain(`href="${absoluteUrl(downloadUrl(data, ext))}"`);
        }
        expect(html).toContain('href="/llms.txt"');
        expect(html).toContain(`href="${DATA_LICENSE}" rel="license"`);
      });
    }

    test("the hub shows the nine datasets, their exports and the license", () => {
      const html = decoded(render(body(hub.slug, locale), locale));
      expect(html.match(/<h1[^>]*>([^<]*)</)![1]).toBe(hub.title);
      expect(html).toContain(hub.seoDescription);
      expect(html.match(/<article/g)).toHaveLength(9);
      for (const data of datasets) {
        const entry = hub.pages.find((page) => page.url === data.slug)!;
        expect(html).toContain(`<a href="${entry.url}">${entry.title}</a>`);
        expect(html).toContain(entry.description);
        for (const ext of extensions) expect(html).toContain(`href="${downloadUrl(data, ext)}"`);
      }
      expect(html).toContain(`href="/api/data/${locale}"`);
      expect(html).toContain('href="/llms.txt"');
      expect(html).toContain(`href="${DATA_LICENSE}" rel="license"`);
      expect(html).not.toMatch(/internalLinks|toThisPage|impressions|clicks|[\u2013\u2014]/i);
      const total = datasets.reduce((sum, data) => sum + data.statsCount, 0);
      expect(html).toContain(`aria-valuemax="${total}"`);
      // The dial reads as a table: a line per sector, with its rays.
      const sectors = html.split("<table>")[1].matchAll(/<th scope="row">.*?<td>(\d+)<\/td>/g);
      expect([...sectors].map(([, count]) => Number(count))).toEqual(
        hub.pages.map(({ url }) => datasets.find((data) => data.slug === url)!.statsCount),
      );
    });

    test("the hub shows no figure the files do not hold", async () => {
      const known = held(datasets);
      for (const n of heldSeries(locale)) known.add(n);
      const html = render(body(hub.slug, locale), locale);
      const counts = new Set([
        datasets.reduce((sum, data) => sum + data.statsCount, 0),
        new Set(datasets.flatMap((data) => data.methodology.sources)).size,
      ]);
      const foreign = (await texts(html))
        .flatMap((text) => numbers(text, locale))
        .filter(({ value }) => !known.has(value) && !counts.has(value));
      expect(foreign).toEqual([]);
    });
  });
}

test("pages are sent whole and in order, to be read without scripts", async () => {
  for (const locale of locales) {
    const { hub, datasets } = publicDataFor(locale);
    for (const { slug } of [hub, ...datasets]) {
      // A large Suspense boundary would be sent last, hidden, and moved by a script.
      const html = await stream(body(slug, locale), locale);
      expect(html).not.toContain("<template");
      expect(html).not.toContain("<div hidden");
    }
  }
});

test("both languages publish the same rows and the same values", () => {
  const [fr, en] = locales.map((locale) =>
    dataFor(locale).datasets.map((data) =>
      data.chapters.map((chapter) => chapter.stats as Stat[]),
    ),
  );
  // Only a plan sold in euros in France has another price, in dollars, in English.
  const euros = fr.flat(2).filter((s) =>
    ["EUR / mois", "EUR / siège / mois", "EUR / utilisateur / mois", "EUR / an"].includes(s.unit),
  );
  const local = new Set(euros.map((s) => s.id));
  const shared = (datasets: typeof fr) =>
    datasets.map((chapters) =>
      chapters.map((stats) =>
        stats.map(({ id, valueInput, valueOutput }) =>
          local.has(id) ? { id } : { id, valueInput, valueOutput },
        ),
      ),
    );
  expect(shared(fr)).toEqual(shared(en));
  for (const s of en.flat(2)) {
    expect(s.unit).not.toBe("EUR / mois");
    if (local.has(s.id)) expect(s.unit).toBe(euros.find((e) => e.id === s.id)!.unit.replace("EUR", "USD"));
  }
});

test("a kind has one name in each language, on all its rows", () => {
  const [fr, en] = locales.map((locale) =>
    dataFor(locale).datasets.map((data) =>
      data.chapters.flatMap((chapter) => (chapter.stats as Stat[]).map(({ kind }) => kind)),
    ),
  );
  fr.forEach((kinds, i) => {
    const named = new Map<string, string>();
    kinds.forEach((kind, row) => {
      const name = named.get(kind) ?? en[i][row];
      named.set(kind, name);
      expect({ kind, name: en[i][row] }).toEqual({ kind, name });
    });
  });
});

test("a euro price keeps its sign where a plan in dollars costs the same amount", () => {
  let seen = 0;
  for (const data of structuredClone(publicDataFor("fr").datasets)) {
    // Moved by a few cents, the euro prices share no amount with the others.
    const moved = data.chapters
      .flatMap((chapter) => chapter.stats as Stat[])
      .filter((s) => s.unit === "EUR / mois" && s.valueInput)
      .map((s) => (s.valueInput = Math.round(s.valueInput! * 100 + 37) / 100));
    if (!moved.length) continue;
    const r = reader(data);
    const shown = props(STORIES[r.key](r).map(({ body, wide }) => [body, wide])).flatMap(
      (text) => amounts(text, "fr"),
    );
    for (const price of moved) {
      expect(shown).not.toContain(`${price} $`);
      if (shown.includes(`${price} €`)) seen++;
    }
  }
  expect(seen).toBeGreaterThan(5);
});

test("the chart of plans draws every published price, and says which are billed yearly", () => {
  for (const locale of locales) {
    const r = reader(publicDataFor(locale).datasets[0]);
    const marks = elements(STORIES[r.key](r).map(({ body }) => body), Lanes).flatMap(
      ({ props: chart }) => chart.lanes.flatMap((lane) => lane.marks),
    );
    for (const { id, figure } of r.rows("abonnements")) {
      const own = marks.filter((mark) => mark.id.startsWith(id)).map((mark) => mark.text);
      expect(own.flatMap((text) => amounts(text, locale))).toEqual(amounts(figure, locale));
      const yearly = /\((facturé annuellement|billed annually)\)/.test(figure);
      for (const text of own)
        expect(/, (facturation annuelle|billed annually)$/.test(text)).toBe(yearly);
    }
  }
});

test("a plan is spoken under the name it is drawn with", () => {
  const charts = { "prix-modeles-ia": "abonnements", "coding-agents": "prix-individuels" };
  for (const locale of locales)
    for (const [key, chapter] of Object.entries(charts)) {
      const r = publicDataFor(locale).datasets.map(reader).find((r) => r.key === key)!;
      const { body } = STORIES[r.key](r).find((section) => section.id === chapter)!;
      const marks = elements(body, Lanes).flatMap(({ props: chart }) =>
        chart.lanes.flatMap((lane) => lane.marks),
      );
      expect(marks.length).toBeGreaterThan(10);
      for (const { text, tip } of marks) {
        const name = text.replace(/ (?:dès |from )?[$\d].*$/, "");
        expect(["title" in tip && tip.title, ...tip.rows.flat()].join(" ")).toContain(name);
      }
    }
});

test("the team simulator counts every offer of its chapter", () => {
  for (const locale of locales) {
    const r = publicDataFor(locale).datasets.map(reader).find((r) => r.key === "coding-agents")!;
    const { body } = STORIES[r.key](r).find((section) => section.id === "prix-equipes")!;
    const [{ props: simulator }] = elements(body, Scenario);
    const counted = simulator.items.map(({ id, rate, flat }) => ({ id, price: rate ?? flat }));
    for (const { id } of r.rows("prix-equipes")) {
      const own = counted.filter((item) => item.id.startsWith(id));
      expect(own.map((item) => item.price)).toContain(r.value(id));
    }
  }
});

test("the model the budget opens on keeps its name out from under the tag", () => {
  for (const locale of locales) {
    const r = publicDataFor(locale).datasets.map(reader).find((r) => r.key === "prix-intelligence-ia")!;
    const models = r.data.chapters.flatMap<Stat>(({ stats }) => stats);
    const score = (s: Stat) => ("intelligenceIndex" in s && s.intelligenceIndex) || 0;
    const best = models.reduce((a, b) => (score(b) > score(a) ? b : a));
    // The tag hangs over the top left of its mark: the name stands beside it or below.
    const [, side, narrow] = new RegExp(
      `data-mark="${best.id}"[^>]* data-side="(\\w+)" data-narrow="(\\w+)"`,
    ).exec(band(render(body(r.data.slug, locale), locale), "studio"))!;
    for (const place of [side, narrow]) expect(["e", "w", "se", "s"]).toContain(place);
  }
});

test("an active part the file does not give is said to be missing, never drawn", () => {
  for (const locale of locales) {
    const r = publicDataFor(locale).datasets.map(reader).find((r) => r.key === "modeles-open-weight")!;
    const sizes = new Map(parameters(r).map((size) => [size.id, size]));
    for (const { id, valueOutput } of r.rows("parametres-architecture")) {
      if (valueOutput !== null) continue;
      const { part, text, tip } = sizes.get(id)!;
      expect(part).toBe(0);
      for (const line of [text, tip.rows[1][1]]) {
        expect(line).toContain(locale === "fr" ? "non renseignés" : "not listed");
        expect(line).not.toMatch(/\b0B|\//);
      }
    }
  }
});

test("a story stops on a missing row or a reworded sentence", () => {
  const r = reader(publicDataFor("en").datasets[0]);
  expect(r.value("prix-01", "valueOutput")).toBe(40);
  expect(() => r.row("prix-99")).toThrow("Unknown row");
  expect(() => r.rows("nowhere")).toThrow("Unknown chapter");
  expect(() => r.read("prix-01", "figure", "costs # euros")).toThrow();
});

test("providers drawn together never share a marker", () => {
  const drawn = ["api", "pareto", "index", "release", "subscription", "abonnement", "coding"];
  for (const data of publicDataFor("fr").datasets) {
    const priced = data.chapters
      .flatMap<Stat>((chapter) => chapter.stats)
      .filter((s) => drawn.includes(s.kind) || "blendedPrice" in s);
    // One lab under two names keeps its marker: Google and Google DeepMind.
    const labs = new Map(priced.map((s) => [s.provider, labName(s.provider)]));
    for (const [provider, lab] of labs) expect(providerShape(provider)).toBe(providerShape(lab));
    const names = [...new Set(labs.values())];
    expect(new Set(names.map(providerShape)).size).toBe(names.length);
  }
});
