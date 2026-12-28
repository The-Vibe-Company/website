import { test, expect } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Explorer, Figure } from "@/components/data/Explorer";
import { GET } from "@/app/api/data/[locale]/route";
import { absoluteUrl } from "./site";
import { dataFor, dataSchemas, dataMetadata, highlights, downloadUrl, type Stat } from "./data-hub";

for (const locale of ["fr", "en"]) {
  const { hub, pricing } = dataFor(locale);
  const stats = pricing.chapters.flatMap<Stat>((c) => c.stats);
  test(locale + " catalogue agrees with the versioned data", () => {
    expect(hub.pages).toHaveLength(8);
    expect(hub.pages.filter((p) => p.status === "live")).toMatchObject([
      { url: pricing.slug, checkedAt: pricing.version },
    ]);
    expect(stats).toHaveLength(pricing.statsCount);
    expect(new Set(stats.map((s) => s.id)).size).toBe(stats.length);
    expect(highlights(pricing).map((s) => s.id)).toEqual(pricing.top6);
  });
  test(`/api/data/${locale} returns public pricing data without internal links`, async () => {
    const res = await GET(new Request(absoluteUrl(downloadUrl(pricing))), {
      params: Promise.resolve({ locale }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/json; charset=utf-8");
    const body = await res.text();
    expect(body).not.toContain("internalLinks");
    const data = JSON.parse(body);
    expect(data).not.toHaveProperty("internalLinks");
    expect(data).toMatchObject({
      top6: pricing.top6,
      chapters: pricing.chapters,
      methodology: pricing.methodology,
      faq: pricing.faq,
    });
  });
  test(locale + " renders every price and only plots API figures", () => {
    const html = renderToStaticMarkup(<Explorer locale={locale} chapters={pricing.chapters} />);
    for (const s of stats) {
      expect(html).toContain('id="' + s.id + '"');
      expect(html).toContain(s.figure);
      expect(html).toContain('href="' + s.url + '"');
    }
    const api = stats
      .filter((s) => s.kind === "api")
      .sort((a, b) => Number(b.valueOutput) - Number(a.valueOutput));
    expect([...html.matchAll(/<desc id="([^"]+)-desc">/g)].map((m) => m[1])).toEqual(api.map((s) => s.id));
    for (const s of highlights(pricing))
      expect(renderToStaticMarkup(<Figure figure={s.figure} />).replace(/<[^>]+>/g, "")).toBe(s.figure);
  });
  test(locale + " publishes reciprocal metadata and structured sources", () => {
    for (const page of [hub, pricing]) {
      const meta = dataMetadata(page);
      expect(meta.title).toEqual({ absolute: page.seoTitle });
      expect(meta.description).toBe(page.seoDescription);
      expect(meta.alternates?.canonical).toBe(absoluteUrl(page.slug));
      expect(meta.alternates?.languages?.[locale === "fr" ? "en" : "fr"]).toBe(absoluteUrl(page.alternate));
    }
    expect(dataSchemas(hub)).toMatchObject([{ "@type": "BreadcrumbList" }, { "@type": "CollectionPage" }]);
    expect(dataSchemas(pricing)).toMatchObject([
      { "@type": "BreadcrumbList" },
      {
        "@type": "Dataset",
        dateModified: pricing.version,
        isBasedOn: pricing.methodology.sources,
        distribution: { contentUrl: absoluteUrl(downloadUrl(pricing)) },
      },
      {
        "@type": "FAQPage",
        mainEntity: pricing.faq.map((f) => ({ name: f.q, acceptedAnswer: { text: f.a } })),
      },
      { "@type": "Article", author: { name: "Stan Girard" } },
    ]);
  });
}
