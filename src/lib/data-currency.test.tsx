import { describe, expect, test } from "bun:test";
import { Fragment } from "react";

import { FLAGSHIPS } from "@/components/data/hero/flagships";
import { Hero } from "@/components/data/hero/Hero";
import { Scenario, type ScenarioItem } from "@/components/data/kit/Scenario";
import { Explorer } from "@/components/data/live";
import { STORIES } from "@/components/data/stories";
import { body, decoded, locales, render } from "./data-test-kit";
import { explorerProps } from "./data-explorer";
import { currencyOf, moneyOf, price, type Money } from "./data-format";
import { publicDataFor, type PublicDataset, type Stat } from "./data-hub";
import { reader, type Reader } from "./data-reader";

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
const agents = (locale: Locale) =>
  publicDataFor(locale).datasets.find(({ slug }) => slug.endsWith("coding-agents"))!;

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
      ["milliards de dollars", { ...USD, scale: "B" }],
      ["billion USD", { ...USD, scale: "B" }],
      // Counts something else first, or no money at all.
      ["millions MAU / millions $ mensuels", null],
      ["milliards de paramètres", null],
      ["%", null],
    ];
    for (const [unit, money] of units) expect([unit, moneyOf(unit)]).toEqual([unit, money]);
  });

  test("is the one of the page's own file: a plan may sell in euros in France only", () => {
    const sold = (locale: Locale, unit: string) => {
      const data = structuredClone(agents(locale));
      for (const { stats } of data.chapters)
        for (const s of stats) if (s.id === "coding-05") s.unit = unit;
      return reader(data);
    };
    const [french, english] = [sold("fr", "EUR / mois"), sold("en", "USD / month")];
    expect(plain(french.paid("coding-05", 103))).toBe("103 €");
    expect(english.paid("coding-05", 100)).toBe("$100");
    // Its neighbours keep theirs, and no axis takes both.
    expect(plain(french.paid("coding-06", 10))).toBe("10 $");
    expect(() => french.paid(["coding-06", "coding-05"], 10)).toThrow("Not one currency");
    // A price its sentence gives in dollars is not shown in euros either.
    expect(() => french.read("coding-05", "note", "à # $, # $ ou # $ par mois")).toThrow(
      "Not one currency",
    );
    // Each page reads the wording of its own file, held to the currency of its row.
    const tiers = ["# €, # € ou # € TTC par mois", "$#, $#, or $# per month"] as const;
    for (const r of [french, english])
      expect(r.read("coding-05", "figure", ...tiers)[0]).toBe(r.value("coding-05"));
    for (const [locale, unit] of [["fr", "USD / mois"], ["en", "EUR / month"]] as const)
      expect(() => sold(locale, unit).read("coding-05", "figure", ...tiers)).toThrow(
        "Not one currency",
      );
  });

  test("is never guessed, nor shared by two", () => {
    expect(currencyOf("USD / mois", "USD / siège / mois")).toBe("USD");
    expect(() => currencyOf("%")).toThrow("Not one currency");
    expect(() => currencyOf("USD / mois", "EUR / an")).toThrow("Not one currency");
    const r = reader(agents("fr"));
    expect(r.currency("coding-01", "coding-06")).toBe("USD");
    expect(() => r.currency()).toThrow("Not one currency");
    expect(() => r.money("coding-23")).toThrow("No amount");
  });
});

describe("a simulation", () => {
  /** An offer per person, billed in one currency. */
  const offer = (name: string, rate: number, currency: Money, more: Partial<ScenarioItem> = {}) => ({
    id: name,
    name,
    rate,
    currency,
    ...more,
  });
  /** The offers as a page draws them, from the first line to the last. */
  const lines = (html: string) =>
    [...html.matchAll(/<li class="dh-row" data-tone="(\w+)" style="--i:(\d+);--v:([\d.]+)">(.*?)<\/li>/g)]
      .sort(([, , a], [, , b]) => Number(a) - Number(b))
      .map(([, tone, , share, line]) => {
        const [name, track, value] = line.split(/<div[^>]*>|<\/div>/);
        const plainly = (part: string) => plain(decoded(part.replace(/<[^>]+>/g, "")));
        return {
          name: plainly(name.replace(/<small>.*?<\/small>/, "")),
          amount: plainly(value).trim(),
          bar: track.includes("dh-bar") ? Number(share) : null,
          lowest: tone === "focus",
          says: plainly(track),
        };
      });
  /** Twelve people to equip, in dollars unless an offer says otherwise. */
  const simulated = (items: ScenarioItem[], locale: Locale = "fr") =>
    lines(
      render(
        <Scenario
          fr={locale === "fr"}
          unit={USD}
          dial={{ label: "", unit: "", min: 1, max: 50, start: 12 }}
          items={items}
          note=""
        />,
        locale,
      ),
    );

  test("sorts, draws and flags the offers of each currency apart", () => {
    const offers = [
      offer("B", 30, EUR),
      offer("D", 10, USD),
      offer("C", 15, EUR),
      offer("A", 20, USD),
      offer("E", 1, EUR, { max: 5, beyond: "trop petit" }),
    ];
    expect(simulated(offers)).toEqual([
      { name: "D", amount: "120 $", bar: 50, lowest: true, says: "" },
      { name: "A", amount: "240 $", bar: 100, lowest: false, says: "" },
      // Between the two in figures, after them in the other currency.
      { name: "C", amount: "180 €", bar: 50, lowest: true, says: "" },
      { name: "B", amount: "360 €", bar: 100, lowest: false, says: "" },
      // Past its size, an offer is neither the lowest nor the scale of the others.
      { name: "E", amount: "trop petit", bar: 0, lowest: false, says: "" },
    ]);
  });

  test("compares an offer alone in its currency with nothing, and says so", () => {
    const dollars = [offer("A", 20, USD), offer("D", 10, USD)];
    const [alone, says] = [offer("C", 1, EUR), "seule offre en euros, non comparée"];
    // The others are drawn as if it were not there, though its figure is the lowest.
    expect(simulated([alone, ...dollars])).toEqual([
      ...simulated(dollars),
      { name: "C", amount: "12 €", bar: null, lowest: false, says },
    ]);
    expect(simulated([alone, ...dollars], "en").at(-1)).toEqual({
      name: "C",
      amount: "€12",
      bar: null,
      lowest: false,
      says: "only offer in euros, not compared",
    });
    // So is the only one in the currency of the simulation, and one too small for the team.
    const [first] = simulated([dollars[0], alone, offer("B", 2, EUR)]);
    expect(first).toMatchObject({ bar: null, lowest: false, says: "seule offre en dollars, non comparée" });
    const small = offer("C", 1, EUR, { max: 5, beyond: "trop petit" });
    expect(simulated([small, ...dollars]).at(-1)).toEqual({
      name: "C",
      amount: "trop petit",
      bar: null,
      lowest: false,
      says,
    });
  });

  test("of one currency compares every offer, a single one included", () => {
    expect(simulated([offer("A", 20, USD)])).toEqual([
      { name: "A", amount: "240 $", bar: 100, lowest: true, says: "" },
    ]);
  });

  test.each(locales)("of the team plans follows that rule on the page (%s)", (locale) => {
    const { slug } = agents(locale);
    const offers = lines(page(slug, locale));
    expect(offers.length).toBeGreaterThan(5);
    const sign = ({ amount }: (typeof offers)[number]) => /[$€]/.exec(amount)![0];
    for (const one of offers) {
      const alone = offers.filter((other) => sign(other) === sign(one)).length === 1;
      expect([one.name, one.bar === null, one.says !== ""]).toEqual([one.name, alone, alone]);
      if (alone) expect(one.lowest).toBe(false);
    }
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
  // Both ends of a range have the sign it gives once: "€300,000-400,000".
  const read = {
    fr: (text: string) =>
      [...text.matchAll(/(?:(\d[\d\s]*)-)?(\d[\d\s]*(?:,\d+)?)\s?(k|M|Md)?\s?([$€])/g)].flatMap(
        ([, from, to, scale, sign]) =>
          [from, to]
            .filter(Boolean)
            .map((v) => full(Number(v.replace(/\s/g, "").replace(",", ".")), scale, sign)),
      ),
    en: (text: string) =>
      [...text.matchAll(/([$€])(\d[\d,]*(?:\.\d+)?)(?:-(\d[\d,]*))?(k|M|B)?/g)].flatMap(
        ([, sign, from, to, scale]) =>
          [from, to]
            .filter(Boolean)
            .map((v) => full(Number(v.replaceAll(",", "")), scale, sign)),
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

  test.each(pages)("%s and %s show no amount their file does not hold", async (fr, en) => {
    for (const [i, locale] of locales.entries()) {
      const slug = [fr, en][i];
      const { hub, datasets } = [french, english][i];
      const files = datasets
        .filter((data) => [hub.slug, data.slug].includes(slug))
        .flatMap((data) => held(data, locale));
      // Only the simulators compute, and they say so. A caption gives a scale.
      const measured = await new HTMLRewriter()
        .on("[data-simulated], .dh-flag figcaption", { element: (e) => void e.remove() })
        .transform(new Response(page(slug, locale)))
        .text();
      const shown = texts(measured).flatMap(read[locale]);
      expect(shown.filter((amount) => !files.includes(amount))).toEqual([]);
    }
  });

  /** A text, its euros in dollars and its dollars in euros. */
  const OTHER: Record<string, string> = { $: "€", "€": "$", USD: "EUR", EUR: "USD", euros: "dollars" };
  const swapped = (text: string) =>
    text.replace(/[$€]|\b(?:USD|EUR|euros)\b/g, (name) => OTHER[name]);
  /** What a dataset draws and writes, tooltips and spoken labels included. */
  const drawn = (data: PublicDataset, { read, readIntro } = reader(data)) => {
    const r = { ...reader(data), read, readIntro };
    const html = render(
      <>
        <Hero r={r} id={r.key} />
        {STORIES[r.key](r).map(({ id, body, wide }) => (
          <Fragment key={id}>
            {body}
            {wide}
          </Fragment>
        ))}
        <Explorer {...explorerProps(data, {}, [...r.sent.values()])} />
      </>,
      data.locale,
    );
    return [...html.matchAll(/[^<>"]*[$€][^<>"]*/g)].map(([text]) => text);
  };

  test.each([...french.datasets, ...english.datasets].map((data) => [data.slug, data] as const))(
    "%s takes every sign from its file",
    (_, data) => {
      // The same numbers in the other currency: every sign follows, nothing else moves.
      const other: PublicDataset = JSON.parse(swapped(JSON.stringify(data)));
      expect(drawn(other, reader(data))).toEqual(drawn(data).map(swapped));
    },
  );

  test.each(locales)("the coding agents caption names the currency its plans share (%s)", (locale) => {
    const data = agents(locale);
    const other: PublicDataset = JSON.parse(swapped(JSON.stringify(data)));
    const { read, readIntro } = reader(data);
    const named = (r: Reader) => {
      const { label, caption } = FLAGSHIPS[r.key](r);
      return [label, caption].map((text) => /\b(?:euros|dollars)\b/.exec(text)?.[0]);
    };
    expect(named(reader(data))).toEqual(["dollars", "dollars"]);
    expect(named({ ...reader(other), read, readIntro })).toEqual(["euros", "euros"]);
  });

  test.each([...french.datasets, ...english.datasets].map((data) => [data.slug, data] as const))(
    "the sentences of %s name no currency but those of its rows",
    (_, data) => {
      const file = JSON.stringify(data);
      const units = data.chapters.flatMap<Stat>(({ stats }) => stats).map(({ unit }) => unit);
      const held = units.flatMap((unit) => moneyOf(unit)?.currency ?? []);
      // What a row says itself is in its file, word for word.
      const ours = texts(page(data.slug, data.locale as Locale)).filter(
        (text) => !file.includes(JSON.stringify(text).slice(1, -1)),
      );
      for (const text of ours)
        for (const [word] of text.matchAll(/\b(?:euros|dollars)\b/g))
          expect({ text, held }).toEqual({
            text,
            held: expect.arrayContaining([word === "euros" ? "EUR" : "USD"]),
          });
    },
  );

  test.each([
    ["prix-01", "8,00 $", "$8.00"],
    ["coding-01", "17 $", "$17"],
    ["coding-04", "23 €", "$20"],
    ["coding-12", "120 €", "$100"],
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
