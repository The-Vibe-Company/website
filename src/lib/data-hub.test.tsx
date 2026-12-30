import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import {
  GET as fileGET,
  generateStaticParams,
} from "@/app/api/data/[locale]/[file]/route";
import {
  previewStats,
  comparableHighlights,
  topicFractions,
  barFraction,
  metric,
  apiPrice,
  compareNullable,
  monthlyUsd,
  monthlyCost,
  orbit,
  scale,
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
} from "./data-hub";
import { readdirSync, readFileSync } from "node:fs";
import { test, expect } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Explorer } from "@/components/data/Explorer";
import { GET } from "@/app/api/data/[locale]/route";
import { absoluteUrl } from "./site";
import {
  dataFor,
  dataSchemas,
  dataMetadata,
  highlights,
  downloadUrl,
  type Stat,
} from "./data-hub";

for (const locale of ["fr", "en"]) {
  const { hub, pricing, datasets } = dataFor(locale);
  const stats = pricing.chapters.flatMap<Stat>((c) => c.stats);
  test(locale + " topic bars use the largest dataset as the full width", () => {
    const counts = datasets.map((d) => d.statsCount);
    expect(topicFractions(datasets)).toEqual(
      counts.map((n) => n / Math.max(...counts)),
    );
  });
  test(
    locale + " highlight bars compare only matching metrics and units",
    () => {
      const cards = highlights(toPublicDataset(pricing));
      expect(comparableHighlights(cards)).toEqual(cards.filter(apiPrice));
      expect(comparableHighlights(cards)).toHaveLength(5);
      const coding = datasets.find((d) => d.slug.endsWith("/coding-agents"))!;
      expect(comparableHighlights(highlights(toPublicDataset(coding)))).toEqual(
        [],
      );
      const plans = coding.chapters[0].stats;
      const cheapest = plans
        .filter(monthlyUsd)
        .sort((a, b) => a.valueInput - b.valueInput)[0];
      expect(barFraction(cheapest, plans, true)).toBeGreaterThan(
        barFraction(cheapest, plans),
      );
    },
  );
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
    const html = renderToStaticMarkup(
      <Explorer data={toPublicDataset(pricing)} />,
    );
    for (const s of stats) {
      expect(html).toContain('id="' + s.id + '"');
      expect(html).toContain(s.figure);
      expect(html).toContain('href="' + s.url + '"');
    }
    expect(html).toContain("<table");
    expect(html.match(/<tr id=/g)).toHaveLength(stats.length);
    expect(html.match(/role="button"/g)).toHaveLength(apiRows(locale).length);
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
    expect(md).toContain('verified_at: "' + pricing.version + '"');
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
        dateModified: pricing.version,
        isBasedOn: pricing.methodology.sources,
        distribution: extensions.map((ext) => ({
          "@type": "DataDownload",
          contentUrl: absoluteUrl(downloadUrl(pricing, ext)),
          encodingFormat: formats[ext],
        })),
        temporalCoverage: pricing.version.slice(0, 7),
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
// Plans by chapter and displayed currency, not by the unit that monthlyUsd reads.
function dollarPlans(locale: string) {
  return dataFor(locale)
    .pricing.chapters.filter((c) =>
      ["abonnements", "entreprise", "coding"].includes(c.id),
    )
    .flatMap<Stat>((c) => c.stats)
    .filter((s) => s.figure.includes("$"));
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
  const { input, output } = presets[1];
  expect(
    monthlyCost(
      api.find((s) => s.model === "GPT-6.3 Astra")!,
      input,
      output,
    ),
  ).toBe(1000);
  expect(
    monthlyCost(
      api.find((s) => s.model === "GPT-6 Luna")!,
      input,
      output,
    ),
  ).toBe(12.5);
  const plans = stats.filter(monthlyUsd);
  expect(plans.map((s) => s.id)).toEqual(dollarPlans("fr").map((s) => s.id));
  for (const unit of ["EUR / an", "USD / year", "EUR / mois"])
    expect(monthlyUsd({ ...plans[0], unit })).toBeFalse();
  for (const value of [null, 0, -1, NaN, Infinity])
    expect(scale(value, 0.1, 8, true)).toBe(0);
  expect(scale(1, 0, 8, true)).toBe(0);
  expect(scale(0.1, 0.05, 40, true)).toBeGreaterThan(0);
  for (const size of [2, 3]) {
    const points = Array.from({ length: size }, (_, i) => orbit(i, size));
    expect(new Set(points.map((p) => p.join())).size).toBe(size);
    for (const point of points)
      expect(Math.hypot(...point)).toBeCloseTo(size === 2 ? 10 : 12);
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
test("data UI punctuation", () => {
  for (const file of readdirSync("src/components/data"))
    expect(readFileSync("src/components/data/" + file, "utf8")).not.toMatch(
      dashes,
    );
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
        const html = renderToStaticMarkup(<Explorer data={data} />);
        expect(html).not.toMatch(privateKeys);
        expect(html).not.toMatch(dashes);
        expect(html.match(/<tr id=/g)).toHaveLength(stats.length);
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
          expect(stats).toHaveLength(18);
          expect(datasetToCsv(data)).toContain(
            "blended_price,intelligence_index",
          );
          expect(datasetToMarkdown(data)).toContain("ARC-AGI-2 (%)");
          expect(stats.filter((s) => s.paretoFrontierWeak)).toHaveLength(7);
          expect(html.match(/role="button"/g)).toHaveLength(18);
          expect(html.match(/tabindex="0"/gi)).toHaveLength(18);
          const points =
            html.match(/<polyline[^>]*points="([^"]+)"/)?.[1].split(" ") ?? [];
          expect(points).toHaveLength(7);
          const prices = points.map((p) => Number(p.split(",")[0]));
          expect(prices).toEqual([...prices].sort((a, b) => a - b));
          expect(html).toContain(
            locale === "fr"
              ? "(3 x entrée + sortie) / 4"
              : "(3 x input + output) / 4",
          );
          expect(comparableHighlights(highlights(data))).toEqual([]);
          return;
        }
        const preview = previewStats(stats);
        expect(preview).toHaveLength(4);
        if (dataset === dataFor(locale).pricing) {
          expect(
            preview.every((s) => apiPrice(s) && s.unit === "USD / 1M tokens"),
          ).toBeTrue();
          expect(preview[0].valueOutput).toBe(40);
          expect(preview[3].valueOutput).toBe(0.5);
        } else if (data.slug.endsWith("/coding-agents")) {
          expect(
            preview.every((s) => metric(s) === "Terminal-Bench 4.1"),
          ).toBeTrue();
          const euros = stats.filter((s) => s.unit === "EUR / an");
          expect(euros).toHaveLength(2);
          for (const s of euros) {
            expect(monthlyUsd(s)).toBeFalse();
            expect(
              html
                .split(locale === "fr" ? "Hors échelle" : "Off scale")[1]
                .split("</section>")[0],
            ).toContain(s.figure);
            expect(html).not.toContain('id="' + s.id + '-desc"');
          }
        } else {
          expect(new Set(preview.map((s) => s.unit)).size).toBe(1);
          expect(new Set(preview.map(metric)).size).toBe(1);
          if (stats.some((s) => s.kind === "index"))
            expect(preview.every((s) => s.kind === "index")).toBeTrue();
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
