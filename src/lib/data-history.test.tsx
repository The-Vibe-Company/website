import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { isValidElement, type ComponentProps, type ElementType, type ReactElement } from "react";

import { GET } from "@/app/api/data/[locale]/[file]/route";
import { toggled } from "@/components/data/kit/History";
import { Bill, Calendar, History, Lanes } from "@/components/data/live";
import { Fig } from "@/components/data/parts";
import { STORIES } from "@/components/data/stories";
import { HISTORIES, build, parseCsv } from "../../scripts/data-history";
import { dayOf } from "./data-axis";
import { explorerRows } from "./data-explorer";
import { calendarDate, capture, captureOf, effectiveOn, noDay, price, readOn } from "./data-format";
import { GENERATIONS, fullName, generationOf } from "./data-generations";
import {
  DATASETS,
  DATA_LICENSE,
  downloadUrl,
  extensions,
  fileName,
  priceDays,
  publicDataFor,
  type Stat,
} from "./data-hub";
import { reader } from "./data-reader";
import { rankDays } from "./data-releases";
import { band, body, colourOf, decoded, locales, marks, render, spanOf } from "./data-test-kit";
import { project } from "./data-scale";
import { apiPrice, isDated, labTone, pastPrice } from "./data-viz";
import { absoluteUrl } from "./site";

/*
 * The years before the current figures: what an API cost since GPT-3.5, what came
 * out since GPT-2. They fill their own chapters and charts, never those of today.
 */

const PRICES = "prix-modeles-ia";
const RELEASES = "sorties-modeles-ia";
const file = (key: string, name: string) =>
  readFileSync(new URL(`../../content/data/${key}/${name}`, import.meta.url), "utf8");
const dataset = (key: string, locale: string) => {
  const { hub, datasets } = publicDataFor(locale);
  const { url } = hub.pages.find((page) => page.id === key)!;
  return datasets.find((data) => data.slug === url)!;
};
type Data = ReturnType<typeof dataset>;
const rows = (data: Data) => data.chapters.flatMap((chapter) => chapter.stats as Stat[]);

/** The bands of a page, and every element of one type in some of them. */
const story = (data: Data) => {
  const r = reader(data);
  return STORIES[r.key](r);
};
function elements<T extends ElementType>(node: unknown, type: T): ReactElement<ComponentProps<T>>[] {
  if (!node || typeof node !== "object") return [];
  if (isValidElement(node) && node.type === type) return [node as ReactElement<ComponentProps<T>>];
  const inside = isValidElement(node) ? (node.props as object) : node;
  // The dataset itself is handed around as `r`: it draws nothing.
  return Object.entries(inside).flatMap(([name, value]) => (name === "r" ? [] : elements(value, type)));
}
const only = <T extends ElementType>(node: unknown, type: T) => {
  const found = elements(node, type);
  expect(found).toHaveLength(1);
  return found[0].props;
};

describe("the spreadsheets of the history", () => {
  test("fill the JSON files, which are up to date", () => {
    for (const key of HISTORIES)
      for (const locale of locales) {
        const json = file(key, `${locale}.json`);
        expect(build(key, locale, file(key, "history.csv"), json) === json).toBe(true);
      }
  });

  test("give each past price a row, and each current one its day and what it is", () => {
    const lines = parseCsv(file(PRICES, "history.csv"));
    for (const locale of locales) {
      const data = dataset(PRICES, locale);
      const all = new Map(rows(data).map((s) => [s.id, s]));
      const days = priceDays(data);
      expect(lines.filter((line) => line.effective_date).length).toBe(days.size);
      for (const line of lines) {
        const row = all.get(line.id)!;
        expect([row.valueInput, row.valueOutput]).toEqual([
          Number(line.promo_input_usd_per_1m || line.input_usd_per_1m),
          Number(line.promo_output_usd_per_1m || line.output_usd_per_1m),
        ]);
        expect(row.provider).toBe(line.provider);
        expect(row.url).toBe(line.source_url);
        expect(days.get(line.id)?.effectiveDate).toBe(line.effective_date || undefined);
        expect(row.kind).toBe(line.id.startsWith("prix-hist-") ? "api-history" : "api");
        if (row.kind === "api") expect(days.get(line.id)!.dateIsCapture).toBe(line.date_is_reading === "true");
        else expect(line.date_is_reading).toBe("");
      }
    }
  });

  test("tell a price read on its day from one that took effect on it by a flag, never by the day", () => {
    const csv = file(PRICES, "history.csv");
    // Of these four, the spreadsheet only holds the day they were read.
    const flagged = parseCsv(csv).filter((line) => line.date_is_reading);
    expect(flagged.map(({ model, effective_date }) => `${model}, ${effective_date}`)).toEqual([
      "Gemini 4 Hydrogen, 2026-12-28",
      "Grok 5 (beta), 2027-01-01",
      "Kimi K3.2 Flash, 2026-12-28",
      "MiniMax-M4, 2026-12-28",
    ]);
    for (const locale of locales) {
      const read = (from: string) => {
        const { chapters } = JSON.parse(build(PRICES, locale, from, file(PRICES, `${locale}.json`)));
        const all = (chapters as Data["chapters"]).flatMap(({ anchors = [] }) => anchors);
        return all.filter(({ dateIsCapture }) => dateIsCapture).map(({ id }) => id);
      };
      expect(read(csv)).toEqual(flagged.map(({ id }) => id));
      // Found at last, the effective day may be the very one of the reading.
      expect(read(csv.replace("Hydrogen,,2026-12-28,true,", "Hydrogen,,2026-12-28,,"))).not.toContain("prix-14");
      expect(read(csv.replace("Neon,,2026-11-18,,", "Neon,,2026-11-18,true,"))).toContain("prix-06");
    }
  });

  test("leave a past price without a day when its source gives none", () => {
    const csv = file(PRICES, "history.csv");
    const line = csv.split("\n").find((one) => one.startsWith("prix-hist-49,"))!;
    expect(parseCsv(csv).find(({ id }) => id === "prix-hist-49")!.effective_date).toBe("");
    for (const locale of locales) {
      const json = file(PRICES, `${locale}.json`);
      const own = (from: string) =>
        (JSON.parse(build(PRICES, locale, from, json)).chapters as Data["chapters"])
          .flatMap((chapter) => chapter.stats as Stat[])
          .find(({ id }) => id === "prix-hist-49")!;
      const words = noDay(locale === "fr");
      const row = own(csv);
      expect([row.effectiveDate, (row as { year: unknown }).year]).toEqual([null, null]);
      for (const text of [row.label, row.citationText, row.citationMarkdown]) {
        expect(text).toContain(words);
        expect(text).not.toMatch(/2024|\bmars\b|\bMarch\b/);
      }
      // The day its source ends up giving takes the place of these words.
      const found = own(csv.replace(line, line.replace(",moonshot-v1-8k,,,", ",moonshot-v1-8k,,2024-04-01,")));
      expect([found.effectiveDate, (found as { year: unknown }).year]).toEqual(["2024-04-01", "2024"]);
      for (const text of [found.label, found.citationText, found.citationMarkdown])
        expect(text).not.toContain(words);
    }
  });

  test("say of an archived price that its day is the one of the capture", async () => {
    const csv = file(PRICES, "history.csv");
    const archived = parseCsv(csv).filter(({ source_url }) =>
      /^https:\/\/(archive\.ph|arquivo\.pt|web\.archive\.org)\//.test(source_url),
    );
    expect(archived.length).toBeGreaterThan(0);
    // Later captures used in place of dead or changed official pages keep the original dates.
    const laterCaptures: Record<string, [string, string]> = {
      "prix-hist-47": ["2024-12-22", "2024-12-12"],
      "prix-hist-49": ["2026-03-25", ""],
      "prix-hist-50": ["2026-03-25", ""],
      "prix-hist-51": ["2026-03-25", "2025-07-11"],
      "prix-hist-53": ["2026-04-13", "2025-06-16"],
      "prix-hist-54": ["2025-12-29", "2025-10-27"],
    };
    const lines = parseCsv(csv);
    for (const [id, [captureDay, effective]] of Object.entries(laterCaptures)) {
      const line = lines.find((one) => one.id === id)!;
      expect(line.effective_date).toBe(effective);
      expect(line.source_url.replace(/\D/g, "")).toContain(captureDay.replaceAll("-", ""));
      expect(line.source_type).toMatch(/^capture archivée/);
      expect(line.note_fr).toContain("capture archivée");
      expect(line.note_en).toContain("archived capture");
    }
    for (const locale of locales) {
      const fr = locale === "fr";
      const words = capture(fr);
      const data = dataset(PRICES, locale);
      const flagged = rows(data).filter((s) => s.dateIsCapture);
      expect(flagged.map(({ id }) => id).toSorted()).toEqual(
        archived.filter(({ id }) => !(id in laterCaptures)).map(({ id }) => id).toSorted(),
      );
      for (const [id, [, effective]] of Object.entries(laterCaptures)) {
        const row = rows(data).find((s) => s.id === id)!;
        expect(row.url).toBe(lines.find((one) => one.id === id)!.source_url);
        expect(row.effectiveDate).toBe(effective || null);
        expect(row.citationText).toContain(row.url);
      }
      const page = render(body(data.slug, locale), locale);
      const [chart, explorer] = [band(page, "historique-prix-api"), band(page, "explorer")];
      const markdown = await (
        await GET(new Request("http://localhost"), {
          params: Promise.resolve({ locale, file: fileName(data, "md") }),
        })
      ).text();
      for (const s of flagged) {
        const day = s.effectiveDate!;
        expect(s.url.replace(/\D/g, "")).toContain(day.replaceAll("-", ""));
        expect(s.note).toContain(`Date = ${words}`);
        expect(s.citationText).toContain(captureOf("", fr));
        expect(s.citationMarkdown).toContain(captureOf(day, fr));
        // The tooltip names the capture, not a day of effect, and holds the note.
        const [button] = new RegExp(`<button[^>]*data-mark="${s.id}"[^>]*>`).exec(chart)!;
        const tip = decoded(/aria-label="([^"]*)"/.exec(button)![1]);
        expect(tip.toLowerCase()).toContain(`${words}: ${calendarDate(day, fr).toLowerCase()}`);
        expect(tip).toContain(s.note);
        expect(tip).not.toMatch(/Date d’effet|Effective date/);
        const [, under] = new RegExp(`<tr id="${s.id}".*?<small>(.*?)</small>`).exec(explorer)!;
        expect(decoded(under.replace(/<[^>]+>/g, ""))).toBe(
          `${s.provider}, ${captureOf(calendarDate(day, fr), fr)}`,
        );
        expect(markdown).toContain(`| ${captureOf(day, fr)} |`);
      }
      // A capture that its note does not tell stops the script.
      const said = `Date = ${words}`;
      expect(() =>
        build(PRICES, locale, csv.replaceAll(said, "Date"), file(PRICES, `${locale}.json`)),
      ).toThrow(words);
    }
  });

  test("give each release its row, with its day and its access", () => {
    for (const locale of locales) {
      const all = new Map(rows(dataset(RELEASES, locale)).map((s) => [s.id, s]));
      for (const line of parseCsv(file(RELEASES, "history.csv"))) {
        const row = all.get(line.id)!;
        expect(String(row.valueInput)).toBe(line.date.replaceAll("-", ""));
        expect(row.valueOutput).toBeNull();
        expect(row.kind).toBe("release");
        expect(row.openWeights).toBe(line.type === "open-weight");
        expect(row.url).toBe(line.source_url);
      }
    }
  });

  test("give every model a generation, by its exact name: row by row, none is left out", () => {
    const csv = file(PRICES, "history.csv");
    const lines = parseCsv(csv);
    expect(lines).toHaveLength(csv.match(/^prix-/gm)!.length);
    const known = Object.entries(GENERATIONS).flatMap(([provider, all]) =>
      all.flatMap(({ models }) => models.map((model) => `${provider}: ${model}`)),
    );
    // Each row of the file in both languages, then each price the two pages draw.
    const written = lines.flatMap(({ provider, model, model_en }) =>
      [model, model_en || model].map((name) => `${provider}: ${name}`),
    );
    const drawn = locales.flatMap((locale) =>
      rows(dataset(PRICES, locale))
        .filter((s) => apiPrice(s) || pastPrice(s))
        .map(({ provider, model }) => `${provider}: ${model}`),
    );
    const used = [...new Set([...written, ...drawn])];
    expect(used.filter((model) => !known.includes(model))).toEqual([]);
    for (const { provider, model } of lines) expect(() => generationOf(provider, model)).not.toThrow();
    // Listed once, and none for a model that is gone.
    expect(known.toSorted()).toEqual(used.toSorted());
    // The filter tells generations apart by their names alone.
    const names = Object.values(GENERATIONS).flat().map(fullName);
    expect(new Set(names).size).toBe(names.length);
  });

  test("never guess a generation from the look of a name", () => {
    expect(fullName(generationOf("OpenAI", "gpt-4o-mini"))).toBe("GPT-4o");
    expect(fullName(generationOf("OpenAI", "gpt-4.1-nano"))).toBe("GPT-4.1");
    expect(fullName(generationOf("Anthropic", "Claude Haiku 5.5"))).toBe("Claude 5");
    // Close to a known name is not enough, nor is the right name at another provider.
    expect(() => generationOf("OpenAI", "gpt-4o-max")).toThrow("data-generations.ts");
    expect(() => generationOf("Google", "gpt-4o-mini")).toThrow("data-generations.ts");
    expect(() => generationOf("Un nouveau labo", "gpt-4o-mini")).toThrow("data-generations.ts");
    const csv = file(PRICES, "history.csv");
    const unknown = csv.replace("OpenAI,gpt-4o-mini,", "OpenAI,gpt-4o-max,");
    expect(unknown).not.toBe(csv);
    expect(() => build(PRICES, "fr", unknown, file(PRICES, "fr.json"))).toThrow("data-generations.ts");
  });

  test("reach the charts with a new line, and nothing else to write", () => {
    const csv = file(PRICES, "history.csv").trimEnd();
    const model = csv.split("\n").find((line) => line.startsWith("prix-hist-31,Google,"))!;
    const line = model.replace("prix-hist-31,", "prix-hist-999,").replace("2025-02-05", "2023-12-13");
    for (const locale of locales) {
      const next = JSON.parse(build(PRICES, locale, `${csv}\n${line}\n`, file(PRICES, `${locale}.json`)));
      const data = dataset(PRICES, locale);
      expect(next.statsCount).toBe(data.statsCount + 1);
      const chart = (from: Data) => only(story(from).map(({ body }) => body), History);
      const [before, after] = [chart(data), chart({ ...data, chapters: next.chapters })];
      expect(after.points).toHaveLength(before.points.length + 1);
      const added = after.points.find(({ row }) => row.id === "prix-hist-999")!;
      expect([added.row.effectiveDate, added.of]).toEqual(["2023-12-13", "Gemini 2.0"]);
      const google = (of: typeof before) => of.groups.find(({ key }) => key === "Google")!.count!;
      expect(google(after)).toBe(google(before) + 1);
    }
  });

  test("reach the timeline with a new release, wherever its day falls", () => {
    const csv = file(RELEASES, "history.csv").trimEnd();
    const model = csv.split("\n").find((line) => line.startsWith("rel-45,"))!;
    const line = model.replace("rel-45,", "rel-999,").replace("2023-03-14", "2023-10-09");
    for (const locale of locales) {
      const next = JSON.parse(build(RELEASES, locale, `${csv}\n${line}\n`, file(RELEASES, `${locale}.json`)));
      const data = { ...dataset(RELEASES, locale), chapters: next.chapters } as Data;
      expect(next.statsCount).toBe(dataset(RELEASES, locale).statsCount + 1);
      const days = rows(data).filter((s) => s.openWeights !== undefined).map((s) => s.valueInput!);
      expect(days).toEqual(days.toSorted((a, b) => a - b));
      const sections = story(data);
      const { lanes } = only(sections.map(({ body }) => body), Lanes);
      const added = lanes.flatMap((lane) => lane.marks).find(({ id }) => id === "rel-999")!;
      expect(added.x).toBe(dayOf("2023-10-09"));
      expect(render(sections[0].wide, locale)).toContain('href="#rel-999"');
    }
    const unknown = `${csv}\n${line.replace(",OpenAI,", ",Un nouveau labo,")}\n`;
    expect(() => build(RELEASES, "fr", unknown, file(RELEASES, "fr.json"))).toThrow("with its country");
  });

  test("stop on a price that is no longer the current one, a euro or an id used twice", () => {
    const [csv, json] = [file(PRICES, "history.csv"), file(PRICES, "fr.json")];
    const current = csv.split("\n").find((line) => line.startsWith("prix-01,"))!;
    const past = csv.split("\n").find((line) => line.startsWith("prix-hist-01,"))!;
    const change = (from: string, to: string) => () => build(PRICES, "fr", csv.replace(from, to), json);
    expect(change(current, current.replace(/,8(?:\.0+)?,/, ",9,"))).toThrow("no longer holds");
    expect(change(past, past.replace(",USD,", ",EUR,"))).toThrow("never converted");
    expect(change(past, `${past}\n${past}`)).toThrow("used twice");
    expect(change(current, current.replace(/,\d{4}-\d{2}-\d{2},/, ",,"))).toThrow("only gives a day");
    // A flag is "true" on a current price: the past ones have their captures.
    expect(change(current, current.replace("2026-12-11,,", "2026-12-11,oui,"))).toThrow("date_is_reading");
    expect(change(past, past.replace("2023-03-01,,", "2023-03-01,true,"))).toThrow("date_is_reading");
  });
});

describe("a promotional price", () => {
  const csv = file(PRICES, "history.csv");
  const line = csv.split("\n").find((one) => one.startsWith("prix-43,"))!;
  const list = ",2.00,6.00,USD,";
  const promo = ",true,1.00,3.00";

  test("may differ from the page through its flag alone, and both prices are checked", () => {
    expect(parseCsv(csv).filter((one) => one.is_promotional).map(({ id }) => id)).toEqual(["prix-43"]);
    expect(line).toContain(list);
    expect(line).toEndWith(promo);
    const change = (from: string, to: string) => () =>
      build(PRICES, "fr", csv.replace(line, line.replace(from, to)), file(PRICES, "fr.json"));
    // Without the flag, the list price is not the one of the page.
    expect(change(promo, ",,,")).toThrow("no longer holds");
    expect(change(promo, ",,1.00,3.00")).toThrow("is_promotional");
    // With it, the promotional price still has to be.
    expect(change(promo, ",true,1.00,4.00")).toThrow("no longer holds");
    expect(change(promo, ",true,,")).toThrow("is_promotional");
    expect(change(promo, ",oui,1.00,3.00")).toThrow("is_promotional");
    const past = csv.split("\n").find((one) => one.startsWith("prix-hist-48,"))!;
    expect(() =>
      build(PRICES, "fr", csv.replace(past, past.replace(/,,,$/, ",true,1.00,3.00")), file(PRICES, "fr.json")),
    ).toThrow("is_promotional");
  });

  for (const locale of locales) {
    const fr = locale === "fr";
    const chartOf = (from: string) => {
      const { chapters } = JSON.parse(build(PRICES, locale, from, file(PRICES, `${locale}.json`)));
      return only(story({ ...dataset(PRICES, locale), chapters } as Data).map(({ body }) => body), History);
    };
    type Chart = ReturnType<typeof chartOf>;
    /** What stands at the right of xAI in each direction, without its tags. */
    const label = (chart: Chart, key: "valueInput" | "valueOutput", start: string[] = [], raw = false) => {
      const measures = chart.measures.toSorted((a) => (a.key === key ? -1 : 1));
      const html = render(<History {...chart} measures={measures} start={start} raw={raw} />, locale);
      const own = html.split('class="dh-history-end" data-tone="xai"')[1].split(/<span aria-hidden|<\/div>/)[0];
      const steps = [...html.split('class="dh-canvas"')[1].split("</svg>")[0].matchAll(/<path data-tone="xai" d="([^"]+)"/g)];
      return {
        html,
        steps: steps.map(([, d]) => d),
        text: decoded(own.replace(/<em>.*?<\/em>/g, "").replace(/<\/(?:b|small)>|<small/g, " $&").replace(/<[^>]+>/g, "").replace(/^[^>]*>/, ""))
          .replace(/\s+/g, " ")
          .trim(),
      };
    };
    const usd = (value: number) => price(value, fr, { currency: "USD", min: 2, max: 3 }).replace(/\s/g, " ");
    const [low, offer] = fr ? ["Plus bas : ", "Promotionnel : "] : ["Lowest: ", "Promotional: "];

    test(`never makes the lowest price of xAI, ${locale}`, () => {
      const now = chartOf(csv);
      // The same lines without the promotional one: what xAI showed before it.
      const before = chartOf(csv.replace(`${line}\n`, ""));
      // A list price lower than ever does not count either, as long as the flag is there.
      const lower = chartOf(csv.replace(line, line.replace(list, ",1.50,4.00,USD,")));
      // Without the flag, the very same price would: the flag alone keeps it out.
      const bare = chartOf(csv.replace(line, line.replace(promo, ",,,").replace(list, ",1.00,3.00,USD,")));
      for (const [key, least, beta] of [["valueInput", 2, 1], ["valueOutput", 6, 3]] as const) {
        for (const start of [[], ["Grok 4", "Grok 5"], GENERATIONS.xAI.map(fullName)]) {
          const shown = label(now, key, start);
          expect(shown.text).toStartWith(`${usd(least)} Grok 5 (beta)`);
          expect(shown.text).toContain(offer + usd(beta));
          expect(shown.text).toContain(low + usd(least));
          expect(shown.text).not.toContain(low + usd(beta));
          expect(label(lower, key, start).text).toContain(low + usd(least));
          expect(label(lower, key, start).steps).toHaveLength(1);
          expect(label(bare, key, start).text).toContain(low + usd(beta));
        }
        // The steps follow the others alone: a lower list price leaves them where they were.
        const corners = (chart: Chart) => label(chart, key).steps[0].match(/[MV]/g);
        expect(corners(now)).toEqual(corners(before));
        expect(corners(lower)).toEqual(corners(before));
        expect(corners(bare)).toHaveLength(corners(before)!.length + 1);
        // Picked alone it has no lowest price at all, rather than a promotional one.
        const alone = label(now, key, ["Grok 5"]);
        expect(alone.steps).toEqual([]);
        expect(alone.text).toContain(offer + usd(beta));
        expect(alone.text).not.toContain(low);
      }
    });

    test(`leaves the other providers their lowest price, ${locale}`, () => {
      const chart = chartOf(csv);
      // Ten labels, the most that hold a second line: eight providers and two prices without a day.
      const start = ["GPT-5", "Claude 5", "Gemini 4", "Mistral 5", "V4", "Kimi K3", "M4"];
      const count = (picks: string[]) => label(chart, "valueOutput", picks).html.split(`<i>${low}</i>`).length - 1;
      expect(label(chart, "valueOutput", [...start, "Grok 5"]).html.match(/class="dh-history-end"/g)).toHaveLength(10);
      expect(count([...start, "Grok 4"])).toBe(8);
      // Grok 5 has none of its own, and takes none from the others.
      expect(count([...start, "Grok 5"])).toBe(7);
    });

    test(`is written under the list price, in the column and in the tooltip, ${locale}`, () => {
      const chart = chartOf(csv);
      const { row, list: drawn } = chart.points.find((point) => point.row.id === "prix-43")!;
      expect([row.valueInput, row.valueOutput, drawn]).toEqual([1, 3, { valueInput: 2, valueOutput: 6 }]);
      expect(chart.points.filter((point) => point.list)).toHaveLength(1);
      // The note of the row names the same list price.
      expect(row.note.replace(/\s/g, " ")).toContain(
        fr ? `prix catalogue (${usd(2)} en entrée / ${usd(6)} en sortie)` : `list price (${usd(2)} input / ${usd(6)} output)`,
      );
      for (const raw of [false, true])
        for (const [key, main, beta] of [["valueInput", 2, 1], ["valueOutput", 6, 3]] as const) {
          const { html, text } = label(chart, key, [], raw);
          expect(text).toStartWith(`${usd(main)} Grok 5 (beta) ${offer}${usd(beta)}`);
          expect(html.match(/<small data-promo/g)).toHaveLength(1);
          // A phone says it shorter, for want of room.
          expect(decoded(html).replace(/\s/g, " ")).toContain(`<em>Promo </em>${usd(beta)}</small>`);
          const [button] = /<button[^>]*data-mark="prix-43"[^>]*>/.exec(html)!;
          const tip = decoded(/aria-label="([^"]*)"/.exec(button)![1]).replace(/\s/g, " ");
          for (const words of fr
            ? [`Entrée: ${usd(2)}`, `Sortie: ${usd(6)}`, `Tarif promotionnel (entrée / sortie): ${usd(1)} / ${usd(3)}`]
            : [`Input: ${usd(2)}`, `Output: ${usd(6)}`, `Promotional price (input / output): ${usd(1)} / ${usd(3)}`])
            expect(tip).toContain(`, ${words}, `);
        }
    });
  }
});

describe("the day that ranks a model", () => {
  const page = DATASETS[RELEASES].fr;
  const [chapter] = page.chapters;
  type Says = Partial<Pick<Stat, "kind" | "label" | "note">>;
  /** A releases page that lists these models alone, and what their rows say. */
  const listing = (...lines: [provider: string, model: string, day: string, says?: Says][]) => ({
    ...page,
    chapters: [
      {
        ...chapter,
        stats: lines.map(([provider, model, day, says]) => ({
          ...chapter.stats[0],
          provider,
          model,
          valueInput: Number(day.replaceAll("-", "")),
          label: "",
          note: "",
          ...says,
        })),
      },
    ],
  });

  test("is the one of the releases page, else the first its prices took effect, else the first they were read", () => {
    const releases = listing(["Google DeepMind", "Gemini 4 Neon", "2026-11-18"]);
    const day = (model: string, ...prices: [effectiveDate: string, dateIsCapture?: boolean][]) => {
      const own = { provider: "Google", model };
      return rankDays(
        prices.map(([effectiveDate, dateIsCapture]) => ({ ...own, effectiveDate, dateIsCapture })),
        releases,
      )(own);
    };
    // Listed, whatever its prices say.
    expect(day("Gemini 4 Neon")).toBe("2026-11-18");
    expect(day("Gemini 4 Neon", ["2026-11-02"])).toBe("2026-11-18");
    expect(day("Gemini 4 Neon", ["2026-12-28", true])).toBe("2026-11-18");
    // Not listed: a later price is a change of price.
    expect(day("Gemini 4 Hydrogen", ["2026-11-12"])).toBe("2026-11-12");
    expect(day("Gemini 4 Hydrogen", ["2027-01-15"], ["2026-11-12"])).toBe("2026-11-12");
    // The day of a reading or of an archived page is the last resort, even when it comes first.
    expect(day("Gemini 4 Hydrogen", ["2026-11-01", true], ["2026-11-12"])).toBe("2026-11-12");
    expect(day("Gemini 4 Hydrogen", ["2026-12-28", true])).toBe("2026-12-28");
    expect(day("Gemini 4 Hydrogen", ["2026-12-28", true], ["2026-12-20", true])).toBe("2026-12-20");
    expect(day("Gemini 4 Hydrogen")).toBeUndefined();
  });

  test("may stand in a sentence of the releases page, when the model has no row there", () => {
    const named = (provider: string, model: string, says: Says) =>
      rankDays(
        [{ provider, model, effectiveDate: "2026-12-28" }],
        listing(["Google DeepMind", "Gemini 4 Neon", "2026-11-18", says]),
      )({ provider, model });
    const hydrogen = (says: Says) => named("Google", "Gemini 4 Hydrogen", says);
    const label = "Sortie de Gemini 4 Neon, 6 jours après Gemini 4 Hydrogen (12 novembre 2026)";
    // Ahead of the day of its price, in either text of any row.
    expect(hydrogen({ label })).toBe("2026-11-12");
    expect(hydrogen({ note: label.replaceAll(" ", "\u00a0") })).toBe("2026-11-12");
    expect(hydrogen({ kind: "cadence", label })).toBe("2026-11-12");
    expect(hydrogen({ label: label.replace("12 novembre", "1er décembre") })).toBe("2026-12-01");
    // The first day a model is given is the one it came out.
    expect(hydrogen({ label: "Gemini 4 Hydrogen (3 décembre 2026)", note: label })).toBe("2026-11-12");
    // A row says more than a sentence.
    expect(named("Google", "Gemini 4 Neon", { note: "Gemini 4 Neon (2 novembre 2026)" })).toBe("2026-11-18");
    // Short of its year, or among other words, a day is left alone.
    expect(hydrogen({ label: label.replace(" 2026", "") })).toBe("2026-12-28");
    expect(hydrogen({ label: label.replace("(12", "(annoncé le 12") })).toBe("2026-12-28");
    expect(hydrogen({ label: label.replace("2026)", "2026, en bêta)") })).toBe("2026-12-28");
    // Names are whole, as both files write them, whichever lab the row is about.
    for (const [provider, model, text, expected] of [
      ["xAI", "Grok 4.6", "Plus grand que Grok 4.6 (12 août 2026) et Grok 4.5 (22 juillet 2026).", "2026-08-12"],
      ["xAI", "Grok 4.5", "Plus grand que Grok 4.6 (12 août 2026) et Grok 4.5 (22 juillet 2026).", "2026-07-22"],
      ["DeepSeek", "DeepSeek V4.1 Flash", "Suit DeepSeek-V4.1-Flash (10 septembre 2026).", "2026-09-10"],
      ["OpenAI", "o1-mini", "Suit la sortie d'o1-mini (12 septembre 2024).", "2024-09-12"],
      ["OpenAI", "o1-mini", "Suit la sortie d’o1-mini (12 septembre 2024).", "2024-09-12"],
      ["OpenAI", "o1-mini", "Suit OpenAI o1-mini (12 septembre 2024).", "2024-09-12"],
      ["xAI", "Grok 4 (grok-4-0709)", "Suit Grok 4 (9 juillet 2025).", "2025-07-09"],
      ["OpenAI", "GPT-6.2 Astra", "Suit GPT-6.2 Astra/Sol (17 novembre 2026).", "2026-11-17"],
      ["OpenAI", "GPT-6.2 Sol", "Suit GPT-6.2 Astra/Sol (17 novembre 2026).", "2026-11-17"],
      ["OpenAI", "GPT-6.2", "Suit GPT-6.2 Astra/Sol (17 novembre 2026).", undefined],
      ["Google", "Gemini 4 Hydrogen", "Suit Gemini 4 Hydrogen Lite (12 novembre 2026).", undefined],
      ["Google", "Gemini 4 Hydrogen", "Suit Gemini 4 Carbon et Hydrogen (12 novembre 2026).", undefined],
      ["OpenAI", "gpt-4", "Suit ChatGPT-4 (12 novembre 2026).", undefined],
    ] as const)
      expect([text, named(provider, model, { note: text })]).toEqual([text, expected ?? "2026-12-28"]);
  });

  test("goes by whole names, as both files write them", () => {
    const releases = listing(
      ["Mistral AI", "Mistral 5 Nano et Flash", "2026-12-17"],
      ["Anthropic", "Claude 3 (Haiku, Sonnet, Opus)", "2024-03-04"],
      ["Anthropic", "Claude 3.5 Sonnet (v2) et Claude 3.5 Haiku", "2024-10-22"],
      ["Anthropic", "Claude 3.5 Sonnet", "2024-06-20"],
      ["Anthropic", "Claude Opus 7, Sonnet 7 et Haiku 7", "2027-03-02"],
      ["OpenAI", "OpenAI o1-preview et o1-mini", "2024-09-12"],
      ["DeepSeek", "DeepSeek-V4.1-Flash", "2026-09-10"],
      ["xAI (SpaceXSI)", "Grok 4 et Grok 4 Heavy", "2025-07-09"],
      ["Google DeepMind", "Gemini 3", "2025-11-18"],
      ["Anthropic", "Claude 2", "2023-07-11"],
    );
    const day = rankDays([], releases);
    for (const [provider, model, expected] of [
      ["Mistral AI", "Mistral 5 Nano", "2026-12-17"],
      ["Mistral AI", "Mistral 5 Flash", "2026-12-17"],
      ["Anthropic", "Claude 3 Haiku", "2024-03-04"],
      ["Anthropic", "Claude 3 Opus", "2024-03-04"],
      ["Anthropic", "Claude 3.5 Haiku", "2024-10-22"],
      // Listed twice, it came out the first time.
      ["Anthropic", "Claude 3.5 Sonnet", "2024-06-20"],
      ["Anthropic", "Claude Sonnet 7", "2027-03-02"],
      ["Anthropic", "Claude Haiku 7", "2027-03-02"],
      ["OpenAI", "o1-mini", "2024-09-12"],
      ["DeepSeek", "DeepSeek V4.1 Flash", "2026-09-10"],
      ["xAI", "Grok 4 (grok-4-0709)", "2025-07-09"],
      ["Anthropic", "Claude 2.0", "2023-07-11"],
      // Close is not the same, nor is the same name at another lab.
      ["Anthropic", "Claude 2.1", undefined],
      ["Google", "Gemini 3 Flash", undefined],
      ["Anthropic", "Claude 3", undefined],
      ["Mistral AI", "Mistral 5", undefined],
      ["xAI", "DeepSeek V4.1 Flash", undefined],
    ] as const)
      expect([model, day({ provider, model })]).toEqual([model, expected]);
  });
});

for (const locale of locales) {
  describe(`past prices, ${locale}`, () => {
    const data = dataset(PRICES, locale);
    const past = rows(data).filter((s) => s.kind === "api-history");
    const current = rows(data).filter((s) => s.kind === "api");
    const sections = story(data);
    const chapter = sections.find(({ id }) => id === "historique-prix-api")!;
    const others = sections.filter((section) => section !== chapter);

    test("are never taken for a current price", () => {
      expect(past.length).toBeGreaterThan(0);
      expect(rows(data).filter(apiPrice)).toEqual(current as never);
      expect(rows(data).filter(pastPrice)).toEqual(past as never);
      for (const s of past) {
        expect(s.id).toMatch(/^prix-hist-\d{2,}$/);
        if (s.effectiveDate !== null) expect(s.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(s.unit).toBe("USD / 1M tokens");
      }
    });

    test("leave the current charts and the bill simulator as they were", () => {
      const drawn = others.map(({ body, wide }) => [body, wide]);
      for (const { props } of elements(drawn, Fig)) for (const id of props.rows) expect(id).not.toContain("hist");
      const { models } = only(drawn, Bill);
      expect(models.map(({ id }) => id).toSorted()).toEqual(current.map(({ id }) => id).toSorted());
      const html = render(body(data.slug, locale), locale);
      expect(marks(html, "studio").toSorted()).toEqual(current.map(({ id }) => id).toSorted());
    });

    test("leave the bars of the current prices as they were in the full table", () => {
      const share = (from: Data) =>
        new Map(explorerRows(from).map((row) => [row.id, row.share] as const));
      const alone = share({
        ...data,
        chapters: data.chapters.filter((c) => c.id !== "historique-prix-api"),
      } as Data);
      const all = share(data);
      for (const [id, value] of alone) expect(all.get(id)).toBe(value);
    });

    test("join the current ones on a chart of their own, up to today", () => {
      const { points, groups, measures, time } = only(chapter.body, History);
      expect(points.map(({ row }) => row.id)).toEqual([...past, ...current].map(({ id }) => id));
      expect(groups.map(({ key }) => key).toSorted()).toEqual(
        [...new Set(past.map((s) => s.provider))].toSorted(),
      );
      expect(groups.length).toBeGreaterThanOrEqual(8);
      expect(new Set(groups.map(({ shape }) => shape)).size).toBe(groups.length);
      // A colour goes with the provider, whatever its place in the list.
      expect(groups.map(({ tone }) => tone)).toEqual(groups.map(({ key }) => labTone(key)));
      const colours = groups.map(({ tone }) => colourOf(tone));
      expect(colours).not.toContain(undefined);
      expect(new Set(colours).size).toBe(groups.length);
      const days = priceDays(data);
      const all = new Map([...past, ...current].map((s) => [s.id, s]));
      const dayAt = ({ row }: (typeof points)[number]) => row.effectiveDate ?? "";
      for (const point of points) {
        const { row } = point;
        const s = all.get(row.id)!;
        expect(dayAt(point)).toBe(days.get(s.id)?.effectiveDate ?? "");
        if (dayAt(point)) expect(dayOf(dayAt(point))).toBeWithin(time.domain.min, time.domain.max);
        expect(point.of).toBe(fullName(generationOf(s.provider, s.model)));
        expect(measures.map(({ key }) => row[key])).toEqual([s.valueOutput, s.valueInput]);
        expect([row.model, row.provider, row.note]).toEqual([s.model, s.provider, s.note]);
      }
      // Every provider goes from a past price to a current one, in the last months.
      for (const { key } of groups) {
        const own = points
          .filter((point) => point.row.provider === key && dayAt(point))
          .toSorted((a, b) => dayAt(a).localeCompare(dayAt(b)));
        expect(all.get(own[0].row.id)!.kind).toBe("api-history");
        expect(all.get(own.at(-1)!.row.id)!.kind).toBe("api");
        expect(dayAt(own.at(-1)!) > "2026-07-01").toBe(true);
      }
      // Output then input, each on a log axis then a linear one of the same height.
      expect(measures).toHaveLength(2);
      for (const { scales } of measures) expect(scales.map(({ domain }) => Boolean(domain.log))).toEqual([true, false]);
      for (const i of [0, 1])
        expect(measures[0].scales[i].domain).toEqual(measures[1].scales[i].domain);
    });

    const chart = only(chapter.body, History);
    type Point = (typeof chart.points)[number];
    const dayAt = ({ row }: Point) => row.effectiveDate ?? "";
    /** The price a point stands at: its list price when its own is promotional. */
    const at = ({ row, list = row }: Point, key: Field) => list[key]!;
    const both = (point: Point) => at(point, "valueInput") + at(point, "valueOutput");
    /** The dated prices of a provider, day by day, the dearest last. */
    const dated = (provider: string) =>
      chart.points
        .filter((point) => point.row.provider === provider && dayAt(point))
        .toSorted((a, b) => dayAt(a).localeCompare(dayAt(b)) || both(a) - both(b));
    const spot = (html: string, { row }: Point) => {
      const [, x, y] = new RegExp(`data-mark="${row.id}"[^>]*--x:([\\d.]+);--y:([\\d.]+)`).exec(html)!;
      return { x: Number(x), y: Number(y), at: `${x} ${+(100 - Number(y)).toFixed(2)}` };
    };
    /** A name at the end of a line: its brackets are in the tooltip and the table, but for a beta. */
    const plain = ({ row }: Point) => row.model.replace(/ \((?!beta\)).*\)$/, "");
    /** Letters as wide as in a browser, in ems: "M4" takes 16px there and "4o-mini" 39, at 11px. */
    const wide = (text: string) =>
      [...text].reduce((sum, c) => sum + (/[MWm]/.test(c) ? 9.7 : /[ilj.,:\s]/.test(c) ? 3 : /[trf-]/.test(c) ? 4 : /[A-Zw]/.test(c) ? 7.8 : 6.3), 0) / 11;
    /** What is written past the end of the axis, from the first line to the last. */
    const readings = (html: string) =>
      [
        ...html.matchAll(
          /<span aria-hidden="true" class="dh-history-end" ([^>]*)style="--y:([\d.]+)">(<b>.*?<\/b><span>.*?<\/span>)(?:<small data-promo="true">.*?<\/small>)?(?:<small>(.*?)<\/small>)?<\/span>/g,
        ),
      ].map(([, traits, y, first, second = ""]) => {
        const text = (words: string) => decoded(words.replace(/<\/b>/g, " ").replace(/<[^>]+>/g, ""));
        // A phone leaves out what stands between <i> tags, and alone shows <em>.
        const phone = (words: string) => text(words.replace(/<i>.*?<\/i>/g, ""));
        return {
          traits,
          y: Number(y),
          text: text(first),
          second: text(second.replace(/<em>.*?<\/em>/g, "")),
          phone: [...first.split("</b>"), second].map(phone).filter(Boolean),
        };
      });

    type Field = "valueInput" | "valueOutput";
    /** The days a provider goes lower than ever, read off the spreadsheet, and who does it. */
    const stepsOf = (provider: string, key: Field) => {
      const column = key === "valueInput" ? "input_usd_per_1m" : "output_usd_per_1m";
      const own = parseCsv(file(PRICES, "history.csv")).filter(
        (line) => line.provider === provider && line.effective_date && !line.is_promotional,
      );
      const days = [...new Set(own.map((line) => line.effective_date))].toSorted();
      const lowest = (day: string) =>
        Math.min(...own.filter((line) => line.effective_date <= day).map((line) => Number(line[column])));
      return days
        .filter((day, i) => !i || lowest(day) < lowest(days[i - 1]))
        .map((day) => ({
          day,
          value: lowest(day),
          ids: own
            .filter((line) => line.effective_date === day && Number(line[column]) === lowest(day))
            .map(({ id }) => id),
        }));
    };
    /** The latest model of a provider: the last one ranked and, on one day, the last price. */
    const latestOf = (provider: string) =>
      dated(provider)
        .toSorted((a, b) => (a.rankDay ?? "").localeCompare(b.rankDay ?? ""))
        .at(-1)!;
    const pointOf = (id: string) => chart.points.find(({ row }) => row.id === id)!;
    const written = (value: number) =>
      price(value, locale === "fr", { currency: chart.currency, min: 2, max: 3 });
    /** Level until the day of a lower price, straight down to it, then on to the end of the axis. */
    const stepPath = (provider: string, key: Field, domain: Parameters<typeof project>[1]) =>
      stepsOf(provider, key)
        .map(({ day, value }, i) => {
          const [x, y] = [project(dayOf(day), chart.time.domain), +(100 - project(value, domain)).toFixed(2)];
          return i ? `H${x}V${y}` : `M${x} ${y}`;
        })
        .join("") + "H100";
    const everyone = chart.groups.flatMap(({ generations }) => generations.map(({ lead, name }) => lead + name));
    const canvas = (html: string) => html.split('class="dh-canvas"')[1].split("</svg>")[0];

    test("open on the lowest price to date of each provider, as the spreadsheet gives it", () => {
      for (const measures of [chart.measures, chart.measures.toReversed()])
        for (const scale of [0, 1]) {
          const view = measures.map((m) => ({ ...m, scales: [m.scales[scale]] }));
          const { key, scales } = view[0];
          const html = render(<History {...chart} measures={view} />, locale);
          const paths = [...canvas(html).matchAll(/<path data-tone="([^"]+)" d="([^"]+)"/g)];
          expect(paths).toHaveLength(chart.groups.length);
          for (const { key: provider, tone } of chart.groups)
            expect(paths.filter(([, of]) => of === tone).map(([, , d]) => d)).toEqual([
              stepPath(provider, key, scales[0].domain),
            ]);
        }
      // More than one provider went down more than once: a line of one level says nothing.
      expect(chart.groups.filter(({ key }) => stepsOf(key, "valueOutput").length > 2).length).toBeGreaterThan(2);
    });

    test("rank the models of a provider by release, then by price, as both files stand", () => {
      const all = chart.points.map((point) => point.row);
      const [released, known, rankOf] = [[], all.filter((row) => !row.dateIsCapture), all].map((some) => rankDays(some));
      const latest = chart.groups.map(({ key }) => {
        const { row, rankDay } = latestOf(key);
        return [key, row.model, rankDay, released(row) ? "sorties" : known(row) ? "effective_date" : "relevé"];
      });
      // The releases page gives no day for Kimi K3.2 Flash nor for MiniMax-M4, and their prices
      // only have the one they were read. Once it does, that one takes its place here.
      expect(latest).toEqual([
        ["OpenAI", "GPT-6.3 Astra", "2026-12-11", "sorties"],
        ["Anthropic", "Claude Opus 5.6", "2026-12-21", "sorties"],
        ["Google", "Gemini 4 Neon", "2026-11-18", "sorties"],
        ["Mistral AI", "Mistral 5 Flash", "2026-12-17", "sorties"],
        ["DeepSeek", "DeepSeek V4.1 Flash", "2026-09-10", "sorties"],
        ["xAI", "Grok 5 (beta)", "2026-12-31", "sorties"],
        ["Moonshot AI", "Kimi K3.2 Flash", "2026-12-28", "relevé"],
        ["MiniMax", "MiniMax-M4", "2026-12-28", "relevé"],
      ]);
      const { row } = latestOf("Google");
      expect([row.valueInput, row.valueOutput]).toEqual([3, 15]);
      // Read on the same day as these two, Gemini 4 Hydrogen came out before Gemini 4 Neon: a
      // sentence of the releases page says so.
      const hydrogen = pointOf("prix-14");
      expect([hydrogen.row.model, dayAt(hydrogen), hydrogen.rankDay]).toEqual(["Gemini 4 Hydrogen", "2026-12-28", "2026-11-12"]);
      expect(released(hydrogen.row)).toBe("2026-11-12");
      for (const { key } of chart.groups) {
        const last = latestOf(key).rankDay!;
        for (const point of chart.points.filter((one) => one.row.provider === key)) {
          expect(point.rankDay).toBe(rankOf(point.row));
          // Nor did a model without a price day, off the axis where no ring goes, come out later.
          if (point.rankDay) expect(point.rankDay <= last).toBe(true);
          // Only a price without a day has no rank: the last check of its page does not give one.
          else expect(dayAt(point)).toBe("");
        }
      }
    });

    test("name the latest model of each provider on the right, its price first, whatever the lines", () => {
      const lead = locale === "fr" ? "Plus bas : " : "Lowest: ";
      const lines = parseCsv(file(PRICES, "history.csv"));
      for (const raw of [false, true])
        for (const measures of [chart.measures, chart.measures.toReversed()])
          // The log axis, then the linear one, where the prices of today crowd.
          for (const scale of [0, 1]) {
            const view = measures.map((m) => ({ ...m, scales: [m.scales[scale]] }));
            const { key } = view[0];
            const html = render(<History {...chart} measures={view} raw={raw} />, locale);
            const labels = readings(html);
            expect(labels).toHaveLength(chart.groups.length);
            chart.groups.forEach(({ key: provider, tone }, i) => {
              const latest = latestOf(provider);
              const { id, kind } = latest.row;
              const line = lines.find((one) => one.id === id)!;
              expect(at(latest, key)).toBe(Number(line[key === "valueInput" ? "input_usd_per_1m" : "output_usd_per_1m"]));
              const label = labels[i];
              expect(label.text).toBe(`${written(at(latest, key))} ${plain(latest)}`);
              // Filled in the colour of the provider, on an outline for a past price.
              expect(label.traits).toBe(`data-tone="${tone}" ${kind === "api" ? "" : 'data-past="true" '}`);
              // A ring on its mark, then a line of its own to the label: never the end of the steps.
              expect(new RegExp(`<button[^>]*data-mark="${id}"[^>]*>`).exec(html)![0]).toContain('data-ring="true"');
              expect(canvas(html)).toContain(
                `<path data-tone="${tone}"${raw && kind === "api" ? "" : ' data-tie="true"'} d="M${spot(html, latest).at}H100"`,
              );
              if (raw) return expect(label.second).toBe("");
              // Under it the lowest price to date, and the model that set it if it is another.
              const { value, ids } = stepsOf(provider, key).at(-1)!;
              const by = ids.map((one) => (one === id ? "" : `, ${plain(pointOf(one))}`));
              expect(by.map((name) => lead + written(value) + name)).toContain(label.second);
              // It holds beside the column of the prices without a day: 196px at 12px, about
              // 5.2 a letter.
              expect(label.second.length * 5.4).toBeLessThanOrEqual(196);
              expect(label.phone.at(-1)).toBe(`Min. ${written(value)}`);
            });
            expect(html.match(/data-ring="true"/g)).toHaveLength(chart.groups.length);
            // On the shortest plots, 400px then 500 on a phone, two lines take 34px and
            // three 40. The lowest label ends above the axis.
            const heights = labels.map(({ y }) => y).toSorted((a, b) => a - b);
            expect(heights[0]).toBeGreaterThanOrEqual(7);
            expect(heights.at(-1)!).toBeLessThanOrEqual(100);
            for (const [i, y] of heights.slice(1).entries()) expect(y - heights[i]).toBeGreaterThanOrEqual(8.99);
            // On a phone they stand past a lane kept for the stems, in a column of 61px: 11px
            // of mono takes 6.6 a character after a sign of 12, of sans about 6. The lowest
            // price is set 0.03em tighter.
            for (const { phone } of labels) {
              const [amount, name, low = ""] = phone;
              expect(amount.trim().length * 6.6 + 12).toBeLessThanOrEqual(61);
              expect(name.length * 6).toBeLessThanOrEqual(61);
              expect((wide(low) - 0.03 * low.length) * 11).toBeLessThanOrEqual(61);
            }
          }
    });

    test("leave the lowest price out as soon as one label has no room for it", () => {
      // The generations of the prices without a day write these in the column too.
      const loose = chart.points.filter((point) => !dayAt(point));
      const views = [[], ["GPT-4"], ["GPT-4", "Claude 4", "Claude 5"], [...new Set(loose.map(({ of }) => of))], everyone];
      const counts = views.map((start) => {
        const labels = readings(render(<History {...chart} start={start} />, locale));
        const dated = labels.filter(({ traits }) => !traits.includes("data-loose"));
        const heights = labels.map(({ y }) => y).toSorted((a, b) => a - b);
        const gap = Math.min(100, ...heights.slice(1).map((y, i) => y - heights[i]));
        // All of them or none, and never on a price without a day.
        const seconds = labels.filter(({ second }) => second);
        expect([0, dated.length]).toContain(seconds.length);
        for (const { traits } of seconds) expect(traits).not.toContain("data-loose");
        expect(gap).toBeGreaterThanOrEqual(seconds.length ? 8.99 : 7.99);
        expect(heights[0]).toBeGreaterThanOrEqual(seconds.length ? 7 : 6);
        return seconds.length;
      });
      expect(counts[0]).toBe(chart.groups.length);
      expect(counts[1]).toBe(1);
    });

    test("keep every line to the prices of one provider, in the order of the days", () => {
      for (const raw of [false, true])
        for (const measures of [chart.measures, chart.measures.toReversed()])
          for (const start of [[], ["GPT-4", "Claude 4", "Claude 5"], everyone]) {
            const html = render(<History {...chart} measures={measures} start={start} raw={raw} />, locale);
            const spots = new Map(chart.groups.map(({ tone }) => [tone, new Set<string>()]));
            for (const { row } of chart.points) {
              const [, tone, x, y] = new RegExp(
                `data-mark="${row.id}"[^>]*data-tone="([^"]+)"[^>]*--x:([\\d.]+);--y:([\\d.]+)`,
              ).exec(html)!;
              spots.get(tone)!.add(`${x} ${+(100 - Number(y)).toFixed(2)}`);
            }
            const paths = [...canvas(html).matchAll(/<path [^>]*data-tone="([^"]+)"[^>]*d="([^"]+)"/g)];
            expect(paths.length).toBeGreaterThan(0);
            for (const [, tone, d] of paths) {
              const corners = [...d.matchAll(/[ML]([\d.]+) ([\d.]+)|H([\d.]+)V([\d.]+)/g)].map(
                ([, x, y, h, v]) => [x ?? h, y ?? v],
              );
              for (const [i, [x, y]] of corners.entries()) {
                // A published price of this provider, never one in between.
                expect(spots.get(tone)!.has(`${x} ${y}`)).toBe(true);
                if (!i || d.includes("M", 1)) continue;
                expect(Number(x)).toBeGreaterThan(Number(corners[i - 1][0]));
                if (!raw) expect(Number(y)).toBeGreaterThan(Number(corners[i - 1][1]));
              }
            }
          }
    });

    test("give the raw prices back in one press: same marks, another line", () => {
      const [label, lowest, bare] =
        locale === "fr"
          ? ["Tracé des lignes", "Prix le plus bas à date", "Prix bruts"]
          : ["Lines", "Lowest price to date", "Raw prices"];
      const [first, second] = [undefined, true].map((raw) => render(<History {...chart} raw={raw} />, locale));
      const buttons = (html: string) =>
        [...html.split(`aria-label="${label}"`)[1].split("</div>")[0].matchAll(/aria-pressed="(\w+)">(.*?)</g)].map(
          ([, on, name]) => [name, on],
        );
      expect(buttons(first)).toEqual([[lowest, "true"], [bare, "false"]]);
      expect(buttons(second)).toEqual([[lowest, "false"], [bare, "true"]]);
      const spots = (html: string) =>
        [...html.matchAll(/data-mark="([^"]+)"[^>]*(--x:[\d.]+;--y:[\d.]+)/g)].map(([, id, at]) => `${id} ${at}`);
      expect(spots(first)).toHaveLength(chart.points.length);
      expect(spots(second)).toEqual(spots(first));
      expect(canvas(second)).not.toBe(canvas(first));
      // The page leaves the choice to the reader, on the steps.
      expect(chart.raw).toBeUndefined();
    });

    test("give each provider a line through its generations, up to its latest model, among the raw prices", () => {
      for (const measures of [chart.measures, chart.measures.toReversed()]) {
        const [{ key, scales }] = measures;
        const html = render(<History {...chart} measures={measures} raw />, locale);
        const svg = html.split('class="dh-canvas"')[1].split("</svg>")[0];
        const paths = [...svg.matchAll(/<path data-tone="([^"]+)"( data-tie="true")? d="([^"]+)"/g)];
        for (const { key: provider, tone } of chart.groups) {
          const own = dated(provider);
          for (const point of own) {
            const { x, y } = spot(html, point);
            expect(x).toBe(project(dayOf(dayAt(point)), chart.time.domain));
            expect(y).toBe(project(at(point, key), scales[0].domain));
          }
          const start = new Map(own.toReversed().map((point) => [point.of, dayAt(point)]));
          const latest = latestOf(provider);
          // One corner on each day a generation starts, at the dearest of its models: none
          // after the latest model, which ends the line whatever was read since.
          const corners = [...new Set(own.map(dayAt))].flatMap(
            (day) =>
              (day <= dayAt(latest) && own.findLast((point) => dayAt(point) === day && start.get(point.of) === day)) || [],
          );
          const path = [...new Set([...corners, latest])].map((point) => spot(html, point).at);
          expect(path.length).toBeGreaterThanOrEqual(3);
          expect(paths.filter(([, of]) => of === tone).map(([, , tie = "", d]) => tie + d)).toEqual([
            `M${path.join("L")}`,
            // Then to the end of the axis, where its price is written: dotted, for a past one.
            `${latest.row.kind === "api" ? "" : ' data-tie="true"'}M${path.at(-1)}H100`,
          ]);
        }
        expect(paths).toHaveLength(2 * chart.groups.length);
      }
    });

    test("offer each generation as a filter, on the line of its provider", () => {
      const html = render(<History {...chart} />, locale);
      const [filters] = html.split('<div class="dh-picks-rows">')[1].split('<div class="dh-plot');
      const text = (words: string) => decoded(words.replace(/<small>.*?<\/small>|<[^>]+>/g, ""));
      const lines = filters.split('<div role="group"').slice(1);
      expect(lines.map((line) => /aria-label="([^"]*)"/.exec(line)![1])).toEqual(chart.groups.map(({ key }) => key));
      expect(chart.groups.map(({ key }) => key)).toEqual(Object.keys(GENERATIONS));
      lines.forEach((line, i) => {
        const buttons = [...line.matchAll(/<button type="button" aria-pressed="(\w+)">(.*?)<\/button>/g)];
        const { key, count } = chart.groups[i];
        expect(buttons.map(([, , words]) => text(words))).toEqual([key, ...GENERATIONS[key].map(fullName)]);
        expect(new Set(buttons.map(([, pressed]) => pressed))).toEqual(new Set(["false"]));
        expect(line).toContain(`<small>${count}</small>`);
        // A filter that would show nothing is not offered.
        for (const generation of GENERATIONS[key].map(fullName))
          expect(chart.points.some(({ of }) => of === generation)).toBe(true);
      });
      // Nothing picked, everything shows, and the button that says so is there already.
      const all = locale === "fr" ? "Tout afficher" : "Show all";
      expect(html).toContain(`<button type="button" aria-pressed="true">${all}</button>`);
    });

    test("bring forward the generations picked, one or several, and nothing else", () => {
      const start = ["GPT-4", "Claude 4", "Claude 5"];
      const html = render(<History {...chart} start={start} raw />, locale);
      const pressed = [...html.matchAll(/aria-pressed="(true|mixed)">(.*?)<\/button>/g)].map(([, state, words]) => [
        state,
        decoded(words.replace(/<small>.*?<\/small>|<[^>]+>/g, "")),
      ]);
      const switches = [chart.measures[0].label, "Log", locale === "fr" ? "Prix bruts" : "Raw prices"];
      expect(pressed.filter(([, name]) => !switches.includes(name))).toEqual([
        ["mixed", "OpenAI"],
        ["true", "GPT-4"],
        ["mixed", "Anthropic"],
        ["true", "Claude 4"],
        ["true", "Claude 5"],
      ]);
      for (const { row, of } of chart.points) {
        const [button] = new RegExp(`<button[^>]*data-mark="${row.id}"[^>]*>`).exec(html)!;
        expect(button.includes("disabled")).toBe(!start.includes(of));
      }
      // The last price of each: past for GPT-4, on an outline, current for Claude. Then
      // the models picked that have no day, beside their column.
      const labels = readings(html);
      const loose = chart.points.filter((point) => start.includes(point.of) && !dayAt(point));
      expect(loose.length).toBeGreaterThan(0);
      const last = dated("OpenAI").findLast(({ of }) => of === "GPT-4")!;
      expect(labels.map(({ traits }) => traits)).toEqual([
        'data-tone="openai" data-past="true" ',
        'data-tone="anthropic" ',
        ...loose.map(() => 'data-tone="anthropic" data-loose="true" '),
      ]);
      expect(labels[0].text).toEndWith(` ${plain(last)}`);
      for (const point of loose) expect(labels.some(({ text }) => text.endsWith(` ${plain(point)}`))).toBe(true);
      const heights = labels.map(({ y }) => y).toSorted((a, b) => a - b);
      for (const [i, y] of heights.slice(1).entries()) expect(y - heights[i]).toBeGreaterThanOrEqual(7.99);
      // The course of every provider stays behind, as a hairline.
      expect(html.match(/data-back="true"/g)).toHaveLength(chart.groups.length);
      // On the steps, a line starts again from the generations picked. Same labels, and
      // under each the lowest price of these generations.
      const steps = render(<History {...chart} start={start} />, locale);
      expect(steps.match(/data-back="true"/g)).toHaveLength(chart.groups.length);
      const ends = readings(steps);
      expect(ends.map(({ traits, text }) => [traits, text])).toEqual(
        labels.map(({ traits, text }) => [traits, text]),
      );
      const lead = locale === "fr" ? "Plus bas : " : "Lowest: ";
      expect(ends.map(({ second }) => second)).toEqual([
        ...["OpenAI", "Anthropic"].map((provider) => {
          const own = dated(provider).filter(({ of }) => start.includes(of));
          const least = Math.min(...own.map(({ row }) => row.valueOutput!));
          const by = own.find(({ row }) => row.valueOutput === least)!;
          return lead + written(least) + (by === own.at(-1) ? "" : `, ${plain(by)}`);
        }),
        ...loose.map(() => ""),
      ]);
    });

    test("pick and let go one generation, or all those of a provider", () => {
      const openai = GENERATIONS.OpenAI.map(fullName);
      expect(toggled([], ["GPT-4"])).toEqual(["GPT-4"]);
      expect(toggled(["GPT-4"], ["Claude 3"])).toEqual(["GPT-4", "Claude 3"]);
      expect(toggled(["GPT-4", "Claude 3"], ["GPT-4"])).toEqual(["Claude 3"]);
      expect(toggled(["Claude 3", "GPT-4"], openai).toSorted()).toEqual(["Claude 3", ...openai].toSorted());
      expect(toggled(["Claude 3", ...openai], openai)).toEqual(["Claude 3"]);
    });

    test("never give a day to a price that has none", () => {
      const lines = parseCsv(file(PRICES, "history.csv")).filter((line) => line.effective_date);
      const days = new Set(lines.map(({ id }) => id));
      const undated = [...past, ...current].filter(({ id }) => !days.has(id));
      const words = noDay(locale === "fr");
      const own = band(render(body(data.slug, locale), locale), chapter.id);
      const dates = locale === "fr" ? /Date d’effet|\d{4}-\d{2}|\b20\d{2}\b/ : /Effective date|\d{4}-\d{2}|\b20\d{2}\b/;
      const spots = undated.map(({ id, kind, note }) => {
        const [button] = new RegExp(`<button[^>]*data-mark="${id}"[^>]*>`).exec(own)!;
        const [, x, y] = /--x:([\d.]+);--y:([\d.]+)/.exec(button)!;
        // Past the end of the axis, and it says why, or nothing at all.
        expect(Number(x)).toBeGreaterThan(100);
        expect(button).toContain('data-beyond="true"');
        const label = decoded(/aria-label="([^"]*)"/.exec(button)![1]).replace(note, "");
        if (kind === "api") expect(label).not.toMatch(dates);
        else expect(label).toContain(words);
        return `${x} ${y}`;
      });
      expect(new Set(spots).size).toBe(spots.length);
      expect(own.includes(locale === "fr" ? ">Sans date<" : ">No date<")).toBe(undated.length > 0);
      // The full table: the words for the past ones, nothing for the current ones.
      const explorer = band(render(body(data.slug, locale), locale), "explorer");
      for (const { id, kind, provider } of undated) {
        const [, under] = new RegExp(`<tr id="${id}".*?<small>(.*?)</small>`).exec(explorer)!;
        expect(decoded(under)).toBe(kind === "api" ? provider : `${provider}, ${words}`);
      }
    });

    test("mark a current price only known from its reading, and give the others the day they took effect", async () => {
      const fr = locale === "fr";
      const anchors = parseCsv(file(PRICES, "history.csv"))
        .filter(({ id }) => !id.startsWith("prix-hist-"))
        .map((line) => ({ ...line, read: line.date_is_reading === "true" }) as Record<string, string> & { read: boolean });
      const readings = anchors.filter(({ read }) => read);
      expect(readings.length).toBeGreaterThan(0);
      expect(readings.length).toBeLessThan(anchors.length);
      expect(readOn("2026-12-28", fr)).toBe(fr ? "relevé du 28/12/2026" : "read on 2026-12-28");
      expect(effectiveOn("2026-11-18", fr)).toBe(fr ? "en vigueur le 18/11/2026" : "effective on 2026-11-18");
      const page = render(body(data.slug, locale), locale);
      const [own, explorer] = [band(page, chapter.id), band(page, "explorer")];
      const [, table] = own.split("<table>");
      const [json, csv, md] = await Promise.all(
        (["json", "csv", "md"] as const).map(async (ext) =>
          (await GET(new Request("http://localhost"), {
            params: Promise.resolve({ locale, file: fileName(data, ext) }),
          })).text(),
        ),
      );
      const published = (JSON.parse(json) as Data).chapters.flatMap((c) => c.anchors ?? []);
      expect(published).toHaveLength(anchors.length);
      for (const { id, provider, effective_date: day, read } of anchors) {
        const said = (read ? readOn : effectiveOn)(day, fr);
        const point = pointOf(id);
        expect(spot(own, point).x).toBe(project(dayOf(day), chart.time.domain));
        const [button] = new RegExp(`<button[^>]*data-mark="${id}"[^>]*>`).exec(own)!;
        expect(decoded(/aria-label="([^"]*)"/.exec(button)![1])).toContain(`Date: ${said}`);
        // Both tables, then the files to download.
        const [, under] = new RegExp(`<a href="#${id}">.*?</a><small>(.*?)</small>`).exec(table)!;
        expect(under).toBe(said);
        expect(new RegExp(`<tr id="${id}".*?<small>(.*?)</small>`).exec(explorer)![1]).toBe(
          `${provider}, <time dateTime="${day}">${said}</time>`,
        );
        expect(published.find((one) => one.id === id)).toEqual({
          id,
          effectiveDate: day,
          dateIsCapture: read,
          ...(point.list && { isPromotional: true, listInput: point.list.valueInput!, listOutput: point.list.valueOutput! }),
        });
        const line = csv.split("\r\n").filter((one) => one.startsWith(`"${id}",`));
        expect(line.map((one) => one.endsWith(`,"${day}",${read}`))).toEqual([true]);
        expect(md.split("\n").filter((one) => one.startsWith(`| ${provider} | ${point.row.model} | api | ${said} |`))).toHaveLength(1);
      }
      // The readings alone wear the tick, which the legend explains, whatever the lines and the picks.
      const ids = readings.map(({ id }) => id).toSorted();
      for (const view of [{}, { raw: true }, { start: everyone }]) {
        const html = render(<History {...chart} {...view} />, locale);
        expect([...html.matchAll(/data-mark="([^"]+)"[^>]*data-tick="true"/g)].map(([, id]) => id).toSorted()).toEqual(ids);
        expect(html).toContain(fr ? "Prix actuel, placé au jour de son relevé" : "Current price, set on the day it was read");
      }
      const [read, effective] = fr
        ? [/relevé du \d{2}\/\d{2}\/\d{4}/g, /en vigueur le \d{2}\/\d{2}\/\d{4}/g]
        : [/read on \d{4}-\d{2}-\d{2}/g, /effective on \d{4}-\d{2}-\d{2}/g];
      for (const html of [table, explorer]) {
        expect(html.match(read)).toHaveLength(readings.length);
        expect(html.match(effective)).toHaveLength(anchors.length - readings.length);
      }
    });

    test("move the ring, the label and the end of the raw line with a rank, which is never written", () => {
      const [neon, hydrogen, m3, m4] = ["prix-06", "prix-14", "prix-hist-55", "prix-41"].map(pointOf);
      const claude2 = chart.points.filter(({ of }) => of === "Claude 2");
      expect(claude2.map(({ row }) => row.model).sort()).toEqual(["Claude 2", "Claude 2.0", "Claude 2.1"]);
      const legend = (picked: boolean) =>
        locale === "fr"
          ? `Dernier modèle du fournisseur${picked ? " parmi ceux choisis" : ""}, par date de sortie, sinon d’effet, sinon de capture ou de relevé`
          : `Latest model of the provider${picked ? " among those picked" : ""}, by release date, else effective date, else capture or reading date`;
      for (const raw of [false, true]) {
        const view = (days: [Point, string][] = [], start: string[] = []) => {
          const ranks = new Map(days);
          const points = chart.points.map((point) => ({ ...point, rankDay: ranks.get(point) ?? point.rankDay }));
          const html = render(<History {...chart} points={points} raw={raw} start={start} />, locale);
          expect(html).toContain(`>${legend(start.length > 0)}<`);
          expect(html).not.toContain("2031");
          return {
            ringed: [neon, hydrogen, m3, m4, ...claude2].filter(({ row }) =>
              new RegExp(`<button[^>]*data-mark="${row.id}"[^>]*data-ring="true"`).test(html),
            ),
            labels: readings(html).map(({ text }) => text),
            traits: readings(html).find(({ traits }) => traits.includes("minimax"))?.traits,
            line: canvas(html).includes(`L${spot(html, m4).at}"`),
          };
        };
        const label = (point: Point) => `${written(point.row.valueOutput!)} ${plain(point)}`;
        // Gemini 4 Hydrogen stands further right than Gemini 4 Neon, and wears no ring: it came
        // out before. Nothing says when MiniMax-M4 did, so that its reading ranks it.
        const now = view();
        expect(now.ringed).toEqual([neon, m4]);
        expect(now.labels).toEqual(expect.arrayContaining([label(neon), label(m4)]));
        expect([now.traits, now.line]).toEqual(['data-tone="minimax" ', raw]);
        // Out after the latest one, a model takes the ring and the label. Out before it, it gives
        // them back, and the line no longer goes as far.
        const next = view([[hydrogen, "2031-07-23"], [m4, "2026-05-31"]]);
        expect(next.ringed).toEqual([hydrogen, m3]);
        expect(next.labels).toEqual(expect.arrayContaining([label(hydrogen), label(m3)]));
        expect([next.traits, next.line]).toEqual(['data-tone="minimax" data-past="true" ', false]);
        // Among those picked, the last one ranked.
        expect(view([], ["Gemini 4", "M3"]).ringed).toEqual([neon, m3]);
        // Claude 2.0 is the Claude 2 of the releases page, at a new price: Claude 2.1 came later.
        expect(view([], ["Claude 2"]).ringed.map(({ row }) => row.model)).toEqual(["Claude 2.1"]);
      }
    });

    test("write no name on a line, a ring, a tick, a mark or another name, and several all the same", () => {
      expect(chart.points.filter(({ landmark }) => landmark).length).toBeGreaterThanOrEqual(6);
      // How wide the plot of a computer and of a phone can be, the size of the letters and
      // of a ring, how far a name stands from its mark, beside it then at its corner, and
      // from any line. A phone of 360px leaves the plot 121, and keeps every name a few
      // pixels away from the lines. A tablet held upright has the layout of a phone.
      const layouts = [
        { at: "side", widths: [413, 520, 667], height: 430, font: 13, line: 13, ring: 11, out: 10, corner: 5, clear: 0 },
        { at: "narrow", widths: [121, 151, 300, 476, 546], height: 500, font: 11, line: 11, ring: 8, out: 14, corner: 9, clear: 4 },
      ];
      const screens = layouts.flatMap(({ widths, ...layout }) => widths.map((width) => ({ ...layout, width })));
      const css = readFileSync(new URL("../components/data/kit/kit.css", import.meta.url), "utf8");
      for (const { out, corner } of layouts) {
        expect(css).toMatch(new RegExp(`--out: (${14 + out}px|calc\\(14px \\+ max\\(${out}px, [^;]*);`));
        expect(css).toMatch(new RegExp(`--corner: (${14 + corner}px|calc\\(14px \\+ max\\(${corner}px, [^;]*);`));
      }
      const views = [false, true].flatMap((raw) =>
        [chart.measures, chart.measures.toReversed()].flatMap((measures) =>
          [0, 1].flatMap((scale) =>
            [[], ["GPT-4", "Claude 4", "Claude 5"], ["DeepSeek", "Moonshot AI", "xAI", "MiniMax"], everyone].map((picks) => ({
              raw,
              measures,
              scale,
              // A provider stands for all its generations.
              start: picks.flatMap((pick) => GENERATIONS[pick]?.map(fullName) ?? pick),
            })),
          ),
        ),
      );
      const latest = chart.groups.map(({ key }) => latestOf(key).row.id);
      for (const { raw, measures, scale, start } of views) {
        const view = measures.map((m) => ({ ...m, scales: [m.scales[scale]] }));
        const html = render(<History {...chart} measures={view} start={start} raw={raw} />, locale);
        const svg = canvas(html);
        const said = new Map(
          html.split('<button type="button" data-mark="').map((button) => [
            button.split('"')[0],
            /<\/svg><span>(.*?)<\/span><\/button>/.exec(button)?.[1],
          ]),
        );
        for (const { at, width, height, font, line, ring, out, corner, clear } of screens) {
          const px = (x: number, y: number) => [(x / 100) * width, (y / 100) * height];
          // Every line of the plot, a point every 2px.
          const ink = [...svg.matchAll(/<path (?![^>]*data-back)[^>]*d="([^"]+)"/g)].flatMap(([, d]) => {
            let [x, y] = [0, 0];
            return [...d.matchAll(/([MLHV])([\d.]+)(?: ([\d.]+))?/g)].flatMap(([, move, a, b]) => {
              const [from, to] = [[x, y], move === "H" ? [+a, y] : move === "V" ? [x, +a] : [+a, +b]];
              [x, y] = to;
              if (move === "M") return [];
              const [start, end] = [px(from[0], from[1]), px(x, y)];
              const steps = Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / 2);
              return Array.from({ length: steps + 1 }, (_, k) => start.map((v, axis) => v + ((end[axis] - v) * k) / (steps || 1)));
            });
          });
          const dots = [...html.matchAll(/<button type="button" data-mark="([^"]+)"([^>]*)style="--x:([\d.]+);--y:([\d.]+)"/g)]
            .map(([, id, traits, x, y]) => {
              const [cx, cy] = px(+x, 100 - +y);
              const side = new RegExp(`data-${at}="(\\w+)"`).exec(traits)?.[1];
              return { id, traits, cx, cy, side, r: traits.includes("data-ring") ? ring : traits.includes("data-faded") ? 2.5 : 4 };
            })
            .filter(({ traits }) => !traits.includes("disabled") && !traits.includes("data-beyond"));
          // A price read on its day has a tick over its mark, and another under it.
          for (const { traits, cx, cy } of dots)
            if (traits.includes("data-tick")) ink.push(...[-14, -10, 10, 14].map((dy) => [cx, cy + dy]));
          const names = dots
            .filter(({ side }) => side && side !== "none")
            .map(({ id, cx, cy, side }) => {
              const words = said.get(id)!;
              // A phone hides what is in <i>, and the price.
              const shown = at === "side" ? words.replace("<b>", " ") : words.replace(/<(i|b)>.*?<\/\1>/g, "");
              const text = decoded(shown.replace(/<[^>]+>/g, ""));
              expect(text.trim()).not.toBe("");
              const w = wide(text) * font;
              const x = side!.includes("e") ? cx + (side === "e" ? out : corner) : side!.includes("w") ? cx - (side === "w" ? out : corner) - w : Math.min(cx, width - w / 2) - w / 2;
              const y = side!.startsWith("n") ? cy - (side === "n" ? out : corner) - line : side!.startsWith("s") ? cy + (side === "s" ? out : corner) : cy - line / 2;
              return { id, text, x, y, w };
            });
          for (const { id, x, y, w } of names) {
            expect(x).toBeGreaterThanOrEqual(-1);
            expect(x + w).toBeLessThanOrEqual(width + 1);
            const under = ([a, b]: number[], r = 0) => Math.hypot(Math.max(x - a, 0, a - x - w), Math.max(y - b, 0, b - y - line)) <= r;
            expect(ink.filter((point) => under(point, clear))).toEqual([]);
            expect(dots.filter((dot) => dot.id !== id && under([dot.cx, dot.cy], dot.r)).map((dot) => dot.id)).toEqual([]);
            expect(names.filter((o) => o.id !== id && o.x < x + w && x < o.x + o.w && o.y < y + line && y < o.y + line)).toEqual([]);
          }
          // From the start, on the log axis, several have a place of their own. The latest
          // models are not among them: the column on the right names them.
          if (!start.length) for (const { id } of names) expect(latest).not.toContain(id);
          const least = at === "side" ? (raw ? 4 : 2) : raw ? 1 : 2;
          if (!start.length && !scale) expect(names.length).toBeGreaterThanOrEqual(least);
          // Without its price, the name of a phone would say nothing twice.
          if (at === "narrow") expect(new Set(names.map(({ text }) => text)).size).toBe(names.length);
        }
          }
    });

    test("can be read from the page alone: controls, milestones, table", () => {
      const html = decoded(band(render(body(data.slug, locale), locale), chapter.id));
      const { question, description } = data.chapters.at(-1)!;
      for (const words of [question, description]) expect(html).toContain(words);
      for (const words of locale === "fr"
        ? ["Prix le plus bas à date", "Prix bruts", "Sortie", "Entrée", "Log", "Linéaire", "Fournisseurs et générations", "Tout afficher"]
        : ["Lowest price to date", "Raw prices", "Output", "Input", "Log", "Linear", "Providers and generations", "Show all"])
        expect(html).toContain(words);
      // Each name in full, whatever a narrow screen shows of it.
      const text = html.split("<table>")[0].replace(/<\/?i>/g, "");
      for (const { row } of chart.points) expect(text).toContain(`aria-label="${row.model} (${row.provider})`);
      for (const { key } of chart.groups) {
        expect(text).toContain(`d="${stepPath(key, "valueOutput", chart.measures[0].scales[0].domain)}"`);
        const latest = latestOf(key);
        expect(text).toContain(`${written(at(latest, "valueOutput"))}</b><span>${plain(latest)}</span><small`);
      }
      const table = html.split("<table>")[1];
      for (const s of [...past, ...current]) {
        expect(table).toContain(`<a href="#${s.id}"`);
        expect(table).toContain(s.figure);
      }
    });
  });

  describe(`past releases, ${locale}`, () => {
    const data = dataset(RELEASES, locale);
    const dated = rows(data).filter(isDated);
    const past = dated.filter((s) => s.openWeights !== undefined);
    /** The years of every release, of those of the history, then of the others. */
    const spans = [dated, past, dated.filter((s) => !past.includes(s))].map(spanOf);
    const names = spans.map((span) => span.join("-"));
    const sections = story(data);
    const chart = only(sections.map(({ body }) => body), Lanes);

    test("open the page, before those of 2025", () => {
      expect(DATASETS[RELEASES][locale].chapters.slice(0, 3).map(({ id }) => id)).toEqual([
        "pionniers-2019-2022",
        "expansion-2023-2024",
        data.chapters[2].id,
      ]);
      expect(sections.slice(0, 4).map(({ id }) => id)).toEqual([
        "studio",
        "pionniers-2019-2022",
        "expansion-2023-2024",
        "vague-2025",
      ]);
      const [pioneers, growth] = data.chapters.map((c) => c.stats as Stat[]);
      expect([...pioneers, ...growth]).toEqual(past);
      // Those of the first fill are all there, whatever comes between them later.
      const ids = past.map(({ id }) => id);
      expect(ids).toEqual(expect.arrayContaining(Array.from({ length: 36 }, (_, i) => `rel-${37 + i}`)));
      expect(new Set(ids).size).toBe(ids.length);
    });

    test("run on one axis from the first year to the last, or by period", () => {
      expect(chart.periods).toEqual(names);
      expect(chart.scales.map(({ domain }) => domain)).toEqual(
        spans.map(([from, to]) => ({ min: dayOf(`${from}-01-01`), max: dayOf(`${to + 1}-01-01`) })),
      );
      for (const [i, [from, to]] of spans.entries()) {
        const ticks = chart.scales[i].ticks.map(({ text }) => text);
        const years = Array.from({ length: to - from + 1 }, (_, k) => String(from + k));
        // A mark per year, or per quarter over one or two years.
        if (years.length > 2) expect(ticks).toEqual(years);
        else expect(ticks).toHaveLength(4 * years.length);
      }
      // Every release is on the axis, and in one of the two periods.
      const drawn = chart.lanes.flatMap((lane) => lane.marks);
      expect(drawn.map(({ id }) => id).toSorted()).toEqual(dated.map(({ id }) => id).toSorted());
      const inside = (i: number) =>
        drawn.filter(({ x }) => x >= chart.scales[i].domain.min && x < chart.scales[i].domain.max);
      expect(inside(0)).toHaveLength(dated.length);
      expect(inside(1).map(({ id }) => id).toSorted()).toEqual(past.map(({ id }) => id).toSorted());
      expect(inside(1).length + inside(2).length).toBe(dated.length);
    });

    test("choose a period with buttons, the full view first", () => {
      const id = reader(data).anchor("cadence-generations");
      const html = band(render(body(data.slug, locale), locale), id);
      const buttons = [...html.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>(\d{4}-\d{4})</g)];
      expect(buttons.map(([, pressed, name]) => [name, pressed])).toEqual([
        [names[0], "true"],
        [names[1], "false"],
        [names[2], "false"],
      ]);
    });

    test("keep one lane per lab, and never set two names on each other", () => {
      expect(chart.lanes.map(({ key }) => key)).toContain("Google");
      expect(chart.lanes.map(({ key }) => key)).not.toContain("Google DeepMind");
      expect(new Set(chart.lanes.map(({ key }) => key)).size).toBe(chart.lanes.length);
      for (const i of chart.periods!.keys()) {
        // The chart as it stands once this period is picked.
        const html = render(<Lanes {...chart} scales={[chart.scales[i]]} periods={[chart.periods![i]]} />, locale);
        for (const lane of html.split('class="dh-lane"').slice(1)) {
          const names = [
            ...lane.matchAll(
              /class="dh-lane-mark"( data-flip="true")?[^>]*style="--at:([\d.]+);--level:(\d+)".*?<span>([^<]*)<\/span>/g,
            ),
          ].map(([, flip, at, level, text]) => {
            const x = (Number(at) / 100) * 760;
            const width = decoded(text).length * 6.9 + 20;
            return { level, from: flip ? x - width : x - 8, to: flip ? x + 10 : x + width };
          });
          expect(names.length).toBeGreaterThan(0);
          for (const [a, b] of names.flatMap((a, k) => names.slice(k + 1).map((b) => [a, b])))
            if (a.level === b.level) expect(a.to <= b.from + 0.01 || b.to <= a.from + 0.01).toBe(true);
          for (const { from, to } of names) {
            expect(from).toBeGreaterThanOrEqual(-8);
            expect(to).toBeLessThanOrEqual(770);
          }
        }
      }
    });

    test("give each lab its colour and its sign, a ring around its latest model", () => {
      const labs = chart.lanes.map(({ key }) => key);
      expect(chart.lanes.map(({ tone }) => tone)).toEqual(labs.map(labTone));
      const colours = labs.map((lab) => colourOf(labTone(lab)));
      expect(colours).not.toContain(undefined);
      expect(new Set(colours).size).toBe(labs.length);
      expect(new Set(chart.lanes.map(({ shape }) => shape)).size).toBe(labs.length);
      const html = render(<Lanes {...chart} />, locale);
      const drawn = html.split('<div class="dh-lane" ').slice(1);
      expect(drawn).toHaveLength(labs.length);
      drawn.forEach((lane, i) => {
        const { tone, marks } = chart.lanes[i];
        expect(lane).toStartWith(`data-tone="${tone}"`);
        // No mark of the lane takes another colour. The cursor opens on the last day.
        expect(lane).not.toMatch(/dh-lane-mark"[^>]*data-tone/);
        const latest = marks.toSorted((a, b) => a.x - b.x).at(-1)!;
        const ringed = [...lane.matchAll(/data-top="true".*?data-mark="([^"]+)"/g)].map(([, id]) => id);
        expect(ringed).toEqual([latest.id]);
      });
    });

    test("say which weights are open, on every drawing", () => {
      const open = new Set(past.filter((s) => s.openWeights).map(({ id }) => id));
      expect(open.has("rel-37")).toBe(true);
      expect(open.has("rel-45")).toBe(false);
      const lanes = chart.lanes.flatMap((lane) => lane.marks);
      const days = elements(sections.map(({ body }) => body), Calendar).flatMap(({ props }) => props.days);
      const studio = band(render(body(data.slug, locale), locale), "studio");
      for (const { id } of past) {
        expect(lanes.find((mark) => mark.id === id)!.group).toBe(open.has(id) ? "open" : "closed");
        expect(days.find((day) => day.id === id)!.tone).toBe(open.has(id) ? "twin" : "focus");
        expect(studio).toMatch(
          new RegExp(`data-kind="${open.has(id) ? "open" : "closed"}"[^>]*><a class="dh-tl-dot" href="#${id}"`),
        );
      }
    });

    test("have their chapters, their calendars and their tables on the page", () => {
      const html = decoded(render(body(data.slug, locale), locale));
      for (const { id, question, description, stats } of data.chapters.slice(0, 2)) {
        const own = band(html, id);
        for (const words of [question, description]) expect(own).toContain(words);
        const years = new Set((stats as Stat[]).map((s) => s.year));
        expect(own.match(/class="dh-year"/g)).toHaveLength(years.size);
        const tables = own.split("<table>").slice(1).join();
        for (const s of stats as Stat[]) {
          expect(tables).toContain(`<a href="#${s.id}"`);
          expect(tables).toContain(s.figure);
        }
      }
    });
  });

  test(`exports hold the history and its license, ${locale}`, async () => {
    for (const key of [PRICES, RELEASES]) {
      const data = dataset(key, locale);
      const added = rows(data).filter((s) => s.effectiveDate !== undefined || s.openWeights !== undefined);
      expect(added.length).toBeGreaterThan(0);
      for (const ext of extensions) {
        const response = await GET(new Request(absoluteUrl(downloadUrl(data, ext))), {
          params: Promise.resolve({ locale, file: fileName(data, ext) }),
        });
        expect(response.status).toBe(200);
        const text = await response.text();
        // A bare table has no line for it: the page and its JSON-LD give its license.
        if (ext !== "csv") expect(text).toContain(DATA_LICENSE);
        for (const s of added) {
          expect(text).toContain(ext === "md" ? s.model : s.id);
          if (s.effectiveDate) expect(text).toContain(s.effectiveDate);
          if (s.effectiveDate === null) expect(text).toContain(noDay(locale === "fr"));
        }
      }
    }
  });
}
