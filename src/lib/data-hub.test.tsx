import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import {
  GET as fileGET,
  generateStaticParams,
} from "@/app/api/data/[locale]/[file]/route";
import {
  barFraction,
  apiPrice,
  compareNullable,
  monthlyUsd,
  monthlyCost,
  presets,
} from "./data-viz";
import {
  DATA_LICENSE,
  formats,
  toPublicDataset,
  extensions,
  fileName,
  formatUnit,
  datasetToCsv,
  datasetToMarkdown,
  freshness,
} from "./data-hub";
import { readdirSync, readFileSync } from "node:fs";
import { test, expect } from "bun:test";
import { Explorer } from "@/components/data/Explorer";
import { GET } from "@/app/api/data/[locale]/route";
import { absoluteUrl } from "./site";
import {
  dataFor,
  dataSchemas,
  dataMetadata,
  DATASETS,
  cardStat,
  highlights,
  downloadUrl,
  type Stat,
} from "./data-hub";
import { citation } from "./data-citation";
import { longDate } from "./data-format";
import { explorerProps, explorerRows } from "./data-explorer";
import { band, body, decoded, marks, render } from "./data-test-kit";
import { project } from "./data-scale";

const table = (data: Parameters<typeof explorerProps>[0]) =>
  render(<Explorer {...explorerProps(data)} />, data.locale);
const page = (slug: string, locale: string) => render(body(slug, locale), locale);

for (const locale of ["fr", "en"]) {
  const { hub, pricing, datasets } = dataFor(locale);
  const stats = pricing.chapters.flatMap<Stat>((c) => c.stats);
  test(locale + " bars compare only matching metrics and units", () => {
    const api = stats.filter(apiPrice);
    const dearest = Math.max(...api.map((s) => s.valueOutput));
    for (const s of api.filter((s) => s.unit === "USD / 1M tokens"))
      expect(barFraction(s, stats)).toBe(s.valueOutput / dearest);
    const coding = datasets.find((d) => d.slug.endsWith("/coding-agents"))!;
    const rows = coding.chapters.flatMap<Stat>((c) => c.stats);
    const plans = rows.filter(monthlyUsd);
    for (const s of plans) {
      const alike = plans.filter((peer) => peer.unit === s.unit);
      const most = Math.max(...alike.map((peer) => peer.valueInput));
      expect(barFraction(s, rows)).toBe(s.valueInput / most);
    }
    for (const s of rows.filter((s) => s.unit.startsWith("%")))
      expect(barFraction(s, rows)).toBeCloseTo(s.valueInput! / 100);
  });
  test(locale + " citations reach the browser word for word", () => {
    for (const data of datasets) {
      const rows = new Map(explorerRows(toPublicDataset(data)).map((row) => [row.id, row]));
      for (const s of data.chapters.flatMap<Stat>((c) => c.stats)) {
        const row = rows.get(s.id)!;
        expect(citation(row.quote, row, locale === "fr")).toBe(s.citationText);
        expect(citation(row.quoteMarkdown, row, locale === "fr")).toBe(s.citationMarkdown);
      }
    }
  });
  test(locale + " every citation links to the unique row in its own language", () => {
    for (const data of datasets) {
      const html = page(data.slug, locale);
      const markdown = datasetToMarkdown(data);
      for (const s of data.chapters.flatMap<Stat>((c) => c.stats)) {
        const url = absoluteUrl(`${data.slug}#${s.id}`);
        // In the HTML of the server, once on the page, on the row that gets the buttons.
        expect(html.split(` id="${s.id}"`)).toHaveLength(2);
        expect(html).toContain(`<tr id="${s.id}"`);
        // What those buttons copy leads back there, in the same language.
        expect(s.citationText).toEndWith(url);
        expect(s.citationMarkdown).toContain(`](${url})`);
        expect(markdown).toContain(`[The Vibe Company](${url})`);
      }
    }
  });
  test(locale + " links the Alice Recoque table label to its supplementary source", () => {
    const data = datasets.find((d) => d.slug.endsWith(locale === "fr" ? "/ia-souveraine" : "/sovereign-ai"))!;
    const stat = data.chapters.flatMap<Stat>((c) => c.stats).find(({ id }) => id === "souv-02")!;
    const html = decoded(page(data.slug, locale));
    const [, alice] = html.split('<tr id="souv-02"');
    expect(alice.split("</tr>")[0]).toContain(
      `<small><a class="underline" href="${stat.labelCitationUrl}">${stat.label}</a></small>`,
    );
    expect(html).not.toContain(">Alice Recoque</a>");
  });
  test(locale + " study citations distinguish the population, study year and retrieval date", () => {
    const fr = locale === "fr";
    for (const data of datasets.filter((d) => d.titleYearSource === "study")) {
      for (const row of data.chapters.flatMap<Stat>((c) => c.stats)) {
        const checked = (fr ? "relevé du " : "checked ") + longDate(row.checkedAt, fr);
        for (const text of [row.citationText, row.citationMarkdown]) {
          for (const part of [row.label, row.figure, row.country, row.sample, row.url, checked])
            expect(text).toContain(part);
          expect(text).toContain(`${row.source}, ${row.year}`);
          if (row.forecast) expect(text).toContain(fr ? "Prévision" : "Forecast");
        }
      }
    }
  });
  test(locale + " datasets are served with the line that credits them, the hub with its license", () => {
    const fr = locale === "fr";
    const title = fr ? "Comment citer cette page" : "How to cite this page";
    const button = fr ? ">Copier la citation</button>" : ">Copy the citation</button>";
    for (const data of datasets) {
      const html = decoded(page(data.slug, locale));
      expect(html.split(`<h3>${title}</h3>`)).toHaveLength(2);
      const [credit] = decoded(band(html, "method"))
        .split(`<h3>${title}</h3>`)[1]
        .split("</section>");
      const day = longDate(freshness(data), fr);
      const [open, close] = fr ? ["« ", " »"] : ["“", "”"];
      const url = `https://www.thevibecompany.co${data.slug}`;
      expect(credit).toContain(
        `<p>${open}${data.title}${close}, The Vibe Company, ${url}, ${fr ? "relevé du" : "checked"} ${day}, CC BY 4.0</p>`,
      );
      expect(credit).toContain(button);
      // The license stands there, and nowhere else on the page.
      expect(html.split('rel="license"')).toHaveLength(2);
      expect(credit).toContain(`href="${DATA_LICENSE}" rel="license"`);
    }
    const html = page(hub.slug, locale);
    expect(html).not.toContain(title);
    expect(html.split('<div class="dh-cc">')[1]).toContain('rel="license"');
    expect(html).toContain(button);
  });
  test(locale + " explorer is served with every row, and without the buttons of its script", () => {
    for (const data of datasets) {
      const html = decoded(table(toPublicDataset(data)));
      const rows = html.split('<tr id="').slice(1).map((row) => row.split("</tr>")[0]);
      const stats = data.chapters.flatMap<Stat>((c) => c.stats);
      expect(rows).toHaveLength(stats.length);
      for (const [i, s] of stats.entries()) {
        for (const said of [s.id, s.model, s.provider, s.figure, s.label, s.note, s.url])
          expect(rows[i]).toContain(said);
        expect(rows[i]).not.toContain("<button");
      }
    }
  });
  test(locale + " Grok 5 row links its article under the model name, outside the note", () => {
    const fr = locale === "fr";
    const [, rest] = decoded(page(pricing.slug, locale)).split('<tr id="prix-43"');
    // The subject stays in sight on a phone, where the other columns scroll.
    const [subject, others] = rest.split("</tr>")[0].split("</th>");
    const link = fr
      ? `<a href="/fr/resources/articles/grok-5">Lire l'analyse de Grok 5</a>`
      : `<a href="/en/resources/articles/grok-5-beta">Read the Grok 5 analysis</a>`;
    expect(subject).toContain(link);
    expect(others).not.toContain("/resources/articles/");
  });
  test(locale + " catalogue agrees with the versioned data", () => {
    expect(hub.pages).toHaveLength(9);
    expect(hub.pages.filter((p) => p.status === "live")).toMatchObject(
      datasets.map((d) => ({ url: d.slug, checkedAt: d.version })),
    );
    expect(stats).toHaveLength(pricing.statsCount);
    expect(new Set(stats.map((s) => s.id)).size).toBe(stats.length);
    expect(highlights(pricing).map((s) => s.id)).toEqual(pricing.top6);
  });
  test(`/api/data/${locale} returns public pricing data without internal links`, async () => {
    const res = await GET(new Request(absoluteUrl(downloadUrl(pricing))), {
      params: Promise.resolve({ locale }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe(
      "application/json; charset=utf-8",
    );
    const body = await res.text();
    expect(body).not.toMatch(privateKeys);
    checkHeaders(res, "json", pricing.slug, locale);
    const data = JSON.parse(body);
    expect(data.datasets).toEqual(datasets.map(toPublicDataset));
    expect(data).not.toHaveProperty("internalLinks");
    expect(data).toMatchObject({
      top6: pricing.top6,
      chapters: pricing.chapters,
      methodology: pricing.methodology,
      faq: pricing.faq,
    });
  });
  test(locale + " renders every price and only plots API figures", () => {
    const html = page(pricing.slug, locale);
    for (const s of stats) {
      expect(html).toContain('id="' + s.id + '"');
      expect(html).toContain(s.figure);
      expect(html).toContain('href="' + s.url + '"');
    }
    expect(html).toContain("<table");
    expect(html.match(/<tr id=/g)).toHaveLength(stats.length);
    expect(marks(html, "studio").sort()).toEqual(
      stats.filter(apiPrice).map((s) => s.id).sort(),
    );
    expect(marks(html, "studio")).toHaveLength(apiRows(locale).length);
    expect(html).not.toMatch(privateKeys);
    expect(html).not.toMatch(dashes);
    expect(html.match(/<table[\s\S]*?<\/table>/)?.[0]).not.toMatch(
      /<(br|strong|b)\b/,
    );
  });
  test(locale + " public formats", async () => {
    const data = toPublicDataset(pricing);
    expect(JSON.stringify(data)).not.toMatch(privateKeys);
    expect(pricing).toHaveProperty("internalLinks");
    const csv = datasetToCsv(data),
      md = datasetToMarkdown(data);
    expect(csv.trim().split("\r\n")).toHaveLength(stats.length + 1);
    expect(md).toContain('verified_at: "' + freshness(pricing) + '"');
    expect(md).toContain("\nstats_count: " + stats.length + "\n");
    if (locale === "en") expect(md).not.toContain("USD / mois");
    for (const ext of extensions) {
      const file = fileName(data, ext);
      const res = await fileGET(
        new Request(absoluteUrl(downloadUrl(data, ext))),
        { params: Promise.resolve({ locale, file }) },
      );
      checkHeaders(res, ext, pricing.slug, locale);
      const body = await res.text();
      expect(body).not.toMatch(privateKeys);
      expect(body).not.toMatch(dashes);
      expect(body).toBe(
        ext === "json" ? JSON.stringify(data) : ext === "csv" ? csv : md,
      );
      expect(dataMetadata(pricing).alternates?.types?.[formats[ext]]).toBe(
        absoluteUrl(downloadUrl(data, ext)),
      );
    }
  });
  test(locale + " strips the trailing slash without losing query parameters", () => {
    for (const { slug } of [hub, ...datasets]) {
      const req = new NextRequest(absoluteUrl(slug + "/?source=test"));
      const res = middleware(req);
      expect(res.status).toBe(308);
      expect(res.headers.get("location")).toBe(absoluteUrl(slug + "?source=test"));
    }
  });
  test(locale + " publishes reciprocal metadata and structured sources", () => {
    expect(dataMetadata(hub).alternates?.types).toEqual({
      [formats.json]: absoluteUrl(`/api/data/${locale}`),
    });
    for (const page of [hub, ...datasets]) {
      const meta = dataMetadata(page);
      expect(meta.title).toEqual({ absolute: page.seoTitle });
      expect(meta.description).toBe(page.seoDescription);
      expect(meta.alternates?.canonical).toBe(absoluteUrl(page.slug));
      expect(meta.alternates?.languages?.[locale === "fr" ? "en" : "fr"]).toBe(
        absoluteUrl(page.alternate),
      );
    }
    expect(dataSchemas(hub)).toMatchObject([
      { "@type": "BreadcrumbList" },
      { "@type": "CollectionPage" },
      ...datasets.map(() => ({ "@type": "Dataset", license: DATA_LICENSE })),
    ]);
    expect(dataSchemas(pricing)).toMatchObject([
      { "@type": "BreadcrumbList" },
      {
        "@type": "Dataset",
        dateModified: freshness(pricing),
        isBasedOn: pricing.methodology.sources,
        distribution: extensions.map((ext) => ({
          "@type": "DataDownload",
          contentUrl: absoluteUrl(downloadUrl(pricing, ext)),
          encodingFormat: formats[ext],
        })),
        temporalCoverage: "2023-03-01/" + stats.filter((s) => s.kind === "api").map((s) => s.checkedAt).sort().at(-1),
        isAccessibleForFree: true,
      },
      {
        "@type": "FAQPage",
        mainEntity: pricing.faq.map((f) => ({
          name: f.q,
          acceptedAnswer: { text: f.a },
        })),
      },
      { "@type": "Article", author: { name: "Stan Girard" } },
    ]);
  });
  test(locale + " the collection and detail pages describe the same observed periods", () => {
    const collection = dataSchemas(hub).slice(2);
    for (const [i, data] of datasets.entries()) {
      const schema = dataSchemas(data)[1];
      expect(collection[i]).toEqual(schema);
      if (data.titleYearSource === "release") {
        const dates = data.chapters.flatMap((c) => c.stats)
          .filter((s) => s.kind === "release" && !s.forecast)
          .map((s) => String(s.valueInput).replace(/^(....)(..)(..)$/, "$1-$2-$3"))
          .sort();
        expect(schema).toMatchObject({ temporalCoverage: dates[0] + "/" + dates.at(-1) });
      } else if (data !== pricing) {
        expect(schema).not.toHaveProperty("temporalCoverage");
      }
    }
  });
}
const privateKeys = /internalLinks|toThisPage|impressions|clicks/i;
const dashes = /[\u2013\u2014]/;
function checkHeaders(
  res: Response,
  ext: keyof typeof formats,
  slug: string,
  locale: string,
) {
  expect(res.status).toBe(200);
  expect(res.headers.get("Content-Type")).toBe(
    formats[ext] + "; charset=utf-8",
  );
  expect(res.headers.get("Cache-Control")).toBe(
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
  );
  expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
  expect(res.headers.get("Content-Disposition")).toBe(
    `inline; filename="tvc-${slug.split("/").pop()}-${locale}.${ext}"`,
  );
  expect(res.headers.get("X-Robots-Tag")).toBe("noindex, follow");
}
// API prices by chapter, so the tests do not reuse the rule inside apiPrice.
function apiRows(locale: string) {
  return dataFor(locale)
    .pricing.chapters.filter((c) => c.id.startsWith("api-"))
    .flatMap<Stat>((c) => c.stats);
}
const stats = dataFor("fr").pricing.chapters.flatMap<Stat>((c) => c.stats);
test("all static routes, localized units and CSV escaping", () => {
  expect(generateStaticParams()).toHaveLength(54);
  expect(formatUnit("USD / siège / mois", "en")).toBe("USD / seat / month");
  expect(formatUnit("USD / utilisateur / mois", "en")).toBe(
    "USD / user / month",
  );
  const fixture = structuredClone(toPublicDataset(dataFor("en").pricing));
  fixture.chapters[0].stats[0].note = 'a, "quote"';
  expect(datasetToCsv(fixture)).toContain('"a, ""quote"""');
});
test("standard rates, bounded scales and monthly USD only", () => {
  const api = stats.filter(apiPrice);
  expect(api.map((s) => s.id)).toEqual(apiRows("fr").map((s) => s.id));
  const bill = (model: string) => {
    const s = api.find((row) => row.model === model)!;
    return monthlyCost({ input: s.valueInput, output: s.valueOutput }, presets[1]);
  };
  expect(bill("GPT-6.3 Astra")).toBe(1000);
  expect(bill("GPT-6 Luna")).toBe(12.5);
  const plans = stats.filter(monthlyUsd);
  // Paid plans shown in dollars per month, read from the displayed price only.
  const shown = stats.filter((s) => /^(?!0 \$)[^€]+\$.*mois/.test(s.figure));
  expect(plans.map((s) => s.id)).toEqual(shown.map((s) => s.id));
  for (const unit of ["EUR / an", "USD / year", "EUR / mois"])
    expect(monthlyUsd({ ...plans[0], unit })).toBeFalse();
  for (const log of [true, false]) {
    const domain = { min: 0.1, max: 40, log };
    expect(project(0.1, domain)).toBe(0);
    expect(project(40, domain)).toBe(100);
    for (const value of [0.105, 0.5, 8, 39])
      expect(project(value, domain)).toBeWithin(0, 100);
  }
});
test("missing prices always sort last", () => {
  for (const key of ["valueInput", "valueOutput"] as const)
    for (const desc of [true, false]) {
      const sorted = stats
        .map((s) => s[key])
        .sort((a, b) => compareNullable(a, b, desc));
      const prices = sorted.filter((n): n is number => n !== null);
      expect(sorted.slice(prices.length).every((n) => n === null)).toBeTrue();
      expect(prices).toEqual(
        [...prices].sort((a, b) => (desc ? b - a : a - b)),
      );
    }
});
test("prices sold in euros in France carry the euro everywhere", () => {
  const find = (key: string, id: string) =>
    DATASETS[key].fr.chapters.flatMap<Stat>((c) => c.stats).find((s) => s.id === id)!;
  const plus = find("prix-modeles-ia", "prix-22");
  const { figure, valueInput, unit, country, url } = plus;
  expect(find("coding-agents", "coding-04")).toMatchObject({ figure, valueInput, unit, country, url });
  const team = find("prix-modeles-ia", "prix-34");
  expect(team).toMatchObject({ valueInput: 24.99, unit: "EUR / utilisateur / mois" });
  expect(find("prix-modeles-ia", "prix-38").label).toContain(
    `Mistral Team à ${team.figure}`,
  );
  const html = page("/fr/data/prix-modeles-ia", "fr").replace(/\u00a0/g, " ");
  expect(html).toContain("24,99 €");
  // The changelog quotes the price it corrects.
  const { change } = DATASETS["prix-modeles-ia"].fr.methodology.changelog.find((c) =>
    c.change.includes("24,99 $"),
  )!;
  expect(html).toContain(change);
  expect(html.replace(change, "")).not.toContain("24,99 $");
});
test("the coding agents card shows Claude Pro with its annual billing", () => {
  for (const [locale, billing] of [["fr", "en annuel"], ["en", "billed annually"]] as const) {
    const data = DATASETS["coding-agents"][locale];
    const stat = cardStat(data);
    expect(stat.id).toBe("coding-01");
    expect(stat.figure).toContain(billing);
    expect(JSON.stringify(dataMetadata(data).openGraph)).toContain(stat.figure);
  }
});
test("data UI punctuation", () => {
  const files = readdirSync("src/components/data", {
    recursive: true,
    withFileTypes: true,
  }).filter((entry) => entry.isFile());
  expect(files.length).toBeGreaterThan(40);
  for (const { parentPath, name } of files)
    expect(readFileSync(parentPath + "/" + name, "utf8")).not.toMatch(dashes);
});

for (const locale of ["fr", "en"]) {
  const { datasets } = dataFor(locale);
  for (const dataset of datasets) {
    test(
      dataset.slug + " publishes only public fields in SSR and downloads",
      async () => {
        const data = toPublicDataset(dataset);
        const stats = data.chapters.flatMap<Stat>((c) => c.stats);
        expect(stats).toHaveLength(data.statsCount);
        expect(highlights(data)).toHaveLength(6);
        expect(JSON.stringify(data)).not.toMatch(privateKeys);
        for (const html of [table(data), page(data.slug, locale)]) {
          expect(html).not.toMatch(privateKeys);
          expect(html).not.toMatch(dashes);
          expect(html.match(/<tr id=/g)).toHaveLength(stats.length);
        }
        const html = page(data.slug, locale);
        expect(dataSchemas(data)).toMatchObject([
          { "@type": "BreadcrumbList" },
          {
            "@type": "Dataset",
            license: DATA_LICENSE,
            image: absoluteUrl(`/og${data.slug}.jpg`),
            distribution: extensions.map((ext) => ({
              "@type": "DataDownload",
              contentUrl: absoluteUrl(downloadUrl(data, ext)),
            })),
          },
          { "@type": "FAQPage" },
          { "@type": "Article" },
        ]);
        for (const ext of extensions) {
          const file = fileName(data, ext);
          const response = await fileGET(
            new Request(absoluteUrl(downloadUrl(data, ext))),
            { params: Promise.resolve({ locale, file }) },
          );
          checkHeaders(response, ext, data.slug, locale);
          const body = await response.text();
          expect(body).not.toMatch(privateKeys);
          expect(body).not.toMatch(dashes);
          if (ext === "json") {
            expect(JSON.parse(body)).toEqual({
              ...data,
              jsonLd: dataset.jsonLd,
              license: DATA_LICENSE,
            });
          }
          if (ext === "md") {
            const header = body.split("\n---\n")[0].split("\n");
            expect(header).toContain(
              "license: " + JSON.stringify(dataset.jsonLd.datasetLicense),
            );
            expect(header).toContain("dataLicense: " + JSON.stringify(DATA_LICENSE));
          }
        }
        if (stats.every((s) => "blendedPrice" in s)) {
          expect(stats).toHaveLength(19);
          expect(datasetToCsv(data)).toContain(
            "blended_price,intelligence_index",
          );
          expect(datasetToMarkdown(data)).toContain("ARC-AGI-2 (%)");
          expect(stats.filter((s) => s.paretoFrontierWeak)).toHaveLength(6);
          // Every model is a button, and the plot is one stop of the Tab key.
          expect(marks(html, "studio").sort()).toEqual(
            stats.map((s) => s.id).sort(),
          );
          const buttons = band(html, "studio").match(
            /<button[^>]*data-mark="[^>]*>/g,
          )!;
          expect(buttons).toHaveLength(19);
          expect(buttons.filter((b) => /tabindex="0"/i.test(b))).toHaveLength(1);
          const points =
            html.match(/<polyline[^>]*points="([^"]+)"/)?.[1].split(" ") ?? [];
          expect(points).toHaveLength(6);
          const prices = points.map((p) => Number(p.split(",")[0]));
          expect(prices).toEqual([...prices].sort((a, b) => a - b));
          expect(html).toContain(
            locale === "fr"
              ? "(3 x prix en entrée + prix en sortie) / 4"
              : "(3 x input price + output price) / 4",
          );
          return;
        }
        if (data.slug.endsWith("/coding-agents")) {
          const yearly = stats.filter((s) => s.unit === (locale === "fr" ? "EUR / an" : "USD / an"));
          expect(yearly).toHaveLength(2);
          const off = html
            .split(locale === "fr" ? "Hors échelle" : "Off scale")[1]
            .split("</section>")[0];
          // A yearly price and a free plan have no place on a scale of paid months.
          const drawn = marks(html, "prix-individuels");
          const plans = data.chapters.find((c) => c.id === "prix-individuels")!;
          for (const s of plans.stats as Stat[]) {
            const apart = yearly.includes(s) || !/[1-9]/.test(s.figure);
            expect(monthlyUsd(s)).toBe(s.unit === "USD / mois" && s.valueInput! > 0);
            expect(drawn.some((id) => id.startsWith(s.id))).toBe(!apart);
            expect(off.includes(s.figure)).toBe(apart);
          }
        }
      },
    );
  }
}

test("shared coding-agents slug resolves locally in both languages", async () => {
  const { generateMetadata } = await import("@/app/[locale]/data/[slug]/page");
  for (const locale of ["fr", "en"]) {
    const meta = await generateMetadata({
      params: Promise.resolve({ locale, slug: "coding-agents" }),
    });
    expect(meta.alternates?.canonical).toBe(
      absoluteUrl(`/${locale}/data/coding-agents`),
    );
  }
});
