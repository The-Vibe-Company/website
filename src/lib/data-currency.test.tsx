import { describe, expect, test } from "bun:test";

import { body, decoded, locales, render } from "./data-test-kit";
import { currencyOf, moneyOf, price, type Money } from "./data-format";
import { dataFor, publicDataFor, type PublicDataset, type Stat } from "./data-hub";
import { reader } from "./data-reader";

/*
 * An amount is shown in the currency its file gives it, written the way the
 * language of the page writes it, and never converted.
 */

const USD: Money = { currency: "USD" };
const EUR: Money = { currency: "EUR" };

/** The pages use non-breaking spaces; the expected texts below, plain ones. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");

/** Texts of a page. A figure and its smaller unit, one word long, are one text. */
const texts = (html: string) =>
  decoded(
    html
      .replace(/<small(?: data-(?:pre|tight)="true")?>(\u00a0?[^<\s]+)<\/small>/g, "$1")
      .replace(/<[^>]+>/g, "\n"),
  ).split("\n");

type Locale = (typeof locales)[number];
const page = (slug: string, locale: Locale) => render(body(slug, locale), locale);
const rows = (locale: Locale) =>
  dataFor(locale).datasets.flatMap((data) =>
    data.chapters.flatMap<Stat>((chapter) => chapter.stats),
  );

describe("an amount", () => {
  test.each([
    // value, currency and digits, in French, in English
    [103, { ...EUR, min: 0 }, "103 €", "€103"],
    [100, { ...USD, min: 0 }, "100 $", "$100"],
    [9.99, EUR, "9,99 €", "€9.99"],
    [8, USD, "8,00 $", "$8.00"],
    [0.2625, { ...USD, max: 4 }, "0,2625 $", "$0.2625"],
    [400_000, { ...EUR, min: 0 }, "400 000 €", "€400,000"],
    [1200, { ...USD, min: 0 }, "1 200 $", "$1,200"],
    [354.8, { ...EUR, scale: "M", min: 0, max: 1 }, "354,8 M€", "€354.8M"],
    [200, { ...EUR, scale: "B", min: 0 }, "200 Md€", "€200B"],
    [2746, { ...USD, scale: "B", min: 0 }, "2 746 Md$", "$2,746B"],
  ] as [number, Money & { min?: number; max?: number }, string, string][])(
    "%p %o is written %p, then %p",
    (value, options, french, english) => {
      expect(plain(price(value, true, options))).toBe(french);
      expect(price(value, false, options)).toBe(english);
    },
  );

  test("holds on one line in French", () => {
    expect(price(1200, true, { ...EUR, min: 0 })).toBe("1\u00a0200\u00a0€");
  });
});

describe("a currency", () => {
  test("is the one the unit of the row names, with its scale", () => {
    const units: [string, Money | null][] = [
      ["USD / 1M tokens", USD],
      ["$ / 1M tokens (entrée / sortie)", USD],
      ["EUR / an", EUR],
      ["EUR excl. VAT", EUR],
      ["millions d'euros", { ...EUR, scale: "M" }],
      ["M€ / % CA mondial", { ...EUR, scale: "M" }],
      ["million USD annual MaaS revenue", { ...USD, scale: "M" }],
      ["milliards d'euros", { ...EUR, scale: "B" }],
      ["billion USD", { ...USD, scale: "B" }],
      // Counts something else first, or no money at all.
      ["millions MAU / millions $ mensuels", null],
      ["milliards de paramètres", null],
      ["%", null],
    ];
    for (const [unit, money] of units) expect([unit, moneyOf(unit)]).toEqual([unit, money]);
  });

  test("is the same for a row in both languages", () => {
    const [french, english] = locales.map((locale) =>
      rows(locale).map(({ id, unit }) => [id, moneyOf(unit)]),
    );
    expect(french).toEqual(english);
    const named = new Set(french.map(([, money]) => (money as Money | null)?.currency));
    expect(named).toEqual(new Set([undefined, "USD", "EUR"]));
  });

  test("is never guessed, nor shared by two", () => {
    expect(currencyOf("USD / mois", "USD / siège / mois")).toBe("USD");
    expect(() => currencyOf("%")).toThrow("Not one currency");
    expect(() => currencyOf("USD / mois", "EUR / an")).toThrow("Not one currency");
    const agents = reader(publicDataFor("fr").datasets.find((d) => d.slug.endsWith("coding-agents"))!);
    expect(agents.currency("coding-01", "coding-06")).toBe("USD");
    expect(() => agents.currency()).toThrow("Not one currency");
    expect(() => agents.money("coding-23")).toThrow("No amount");
  });
});

describe("the pages", () => {
  const [french, english] = locales.map((locale) => publicDataFor(locale));
  const pages = [french.hub, ...french.datasets].map(
    ({ slug }, i) => [slug, [english.hub, ...english.datasets][i].slug] as const,
  );

  test.each(pages)("%s and %s write the sign on the side of their language", (fr, en) => {
    const wrong = (slug: string, locale: Locale, pattern: RegExp) =>
      texts(page(slug, locale)).filter((text) => pattern.test(text));
    expect(wrong(fr, "fr", /[$€]\s?\d/)).toEqual([]);
    expect(wrong(en, "en", /\d\s?(?:k|M|B|Md)?\s?[$€]/)).toEqual([]);
  });

  /** Amounts written in a text, in full: "200 Md€" is 200000000000€. */
  const SCALES: Record<string, number> = { k: 1e3, M: 1e6, B: 1e9, Md: 1e9 };
  const full = (value: number, scale: string | undefined, sign: string) =>
    +(value * (scale ? SCALES[scale] : 1)).toPrecision(12) + sign;
  const read = {
    fr: (text: string) =>
      [...text.matchAll(/(\d[\d\s]*(?:,\d+)?)\s?(k|M|Md)?\s?([$€])/g)].map(([, v, scale, sign]) =>
        full(Number(v.replace(/\s/g, "").replace(",", ".")), scale, sign),
      ),
    en: (text: string) =>
      [...text.matchAll(/([$€])(\d[\d,]*(?:\.\d+)?)(k|M|B)?/g)].map(([, sign, v, scale]) =>
        full(Number(v.replaceAll(",", "")), scale, sign),
      ),
  };
  const SIGNS = { USD: "$", EUR: "€" };

  /** Amounts a file holds, in its sentences and in the values its units qualify. */
  const held = (data: PublicDataset, locale: Locale) => {
    const found: string[] = [];
    JSON.stringify(data, (_, value) => {
      if (typeof value === "string") found.push(...read[locale](value));
      return value;
    });
    for (const s of data.chapters.flatMap<Stat>((chapter) => chapter.stats)) {
      const money = moneyOf(s.unit);
      for (const value of [s.valueInput, s.valueOutput, "blendedPrice" in s && s.blendedPrice])
        if (money && typeof value === "number")
          found.push(full(value, money.scale, SIGNS[money.currency]));
    }
    return found;
  };

  test.each(pages)("%s and %s show no amount their files do not hold", async (fr, en) => {
    // Both languages: a range gives its sign once, last in French, first in English.
    const files = [french, english].flatMap(({ hub, datasets }, i) =>
      datasets
        .filter(({ slug }) => [hub.slug, slug].includes([fr, en][i]))
        .flatMap((data) => held(data, locales[i])),
    );
    for (const [i, locale] of locales.entries()) {
      // Only the simulators compute, and they say so.
      const measured = await new HTMLRewriter()
        .on("[data-simulated]", { element: (e) => void e.remove() })
        .transform(new Response(page([fr, en][i], locale)))
        .text();
      const shown = texts(measured).flatMap(read[locale]);
      expect(shown.filter((amount) => !files.includes(amount))).toEqual([]);
    }
  });

  test.each([
    ["prix-01", "8,00 $", "$8.00"],
    ["coding-01", "17 $", "$17"],
    ["coding-12", "100 €", "€100"],
    ["ow-17", "1 000 M$", "$1,000M"],
    ["souv-02", "354,8 M€", "€354.8M"],
    ["souv-09", "200 Md€", "€200B"],
    ["cout-01", "2 746 Md$", "$2,746B"],
    ["cout-07", "10 000 €", "€10,000"],
  ])("the row %s reads %p, then %p", (id, ...written) => {
    locales.forEach((locale, i) => {
      const data = publicDataFor(locale).datasets.find((d) =>
        d.chapters.some((c) => c.stats.some((s) => s.id === id)),
      )!;
      const [, row] = page(data.slug, locale).split(`<tr id="${id}"`);
      expect(plain(row.split("</tr>")[0])).toContain(`>${written[i]}<`);
    });
  });
});
