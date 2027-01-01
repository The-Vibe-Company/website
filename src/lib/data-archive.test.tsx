import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { GET } from "@/app/api/data/[locale]/[file]/route";
import { ArchiveLink } from "@/components/data/ArchiveLink";
import { Method } from "@/components/data/Method";
import { reader } from "./data-reader";
import { build, parseCsv } from "../../scripts/data-history";
import { archiveFields } from "./data-archive";
import { citation } from "./data-citation";
import { explorerRows } from "./data-explorer";
import { DATASETS, fileName, extensions } from "./data-hub";
import { body, locales, render } from "./data-test-kit";

const proof = {
  archive_url: "https://web.archive.org/web/20250901180204/https://www.anthropic.com/news/claude-3-7-sonnet",
  archived_at: "2025-09-01T18:02:04Z",
};

test("archive fields must form a public replay and UTC pair, only history switches", () => {
  for (const change of [
    { archive_url: "javascript:alert(1)" },
    { archived_at: undefined },
    { archived_at: "2025-02-31T02:03:04Z" },
    { archived_source: true },
  ]) expect(() => archiveFields({ ...proof, ...change }, "api")).toThrow();
});

for (const locale of locales) {
  const fr = locale === "fr";
  test(`${locale} Method labels a shared replay once per source role in either order`, () => {
    const data = DATASETS["prix-modeles-ia"][locale];
    const chapter = data.chapters[0];
    const url = "https://www.anthropic.com/news/claude-3-7-sonnet";
    const current = { ...chapter.stats[0], ...proof, url, kind: "api" };
    const history = { ...current, id: "past", kind: "api-history", archived_source: true };
    const duplicate = { ...current, id: "other", archived_source: false };
    for (const stats of [[history, current, duplicate], [current, duplicate, history]]) {
      const r = reader({
        ...data,
        chapters: [{ ...chapter, stats }],
        methodology: { ...data.methodology, sources: [url] },
      });
      const sources = render(<Method r={r} />, locale).split("<h3>Sources</h3>")[1].split("</ol>")[0];
      expect(sources.split(`href="${proof.archive_url}"`).length - 1).toBe(2);
      expect(sources).toContain(">archive</a>");
      expect(sources).toContain(fr ? ">source archivée</a>" : ">archived source</a>");
    }
  });

  test(`${locale} history keeps both dates and the primary URL when switching`, () => {
    const file = (name: string) => readFileSync("content/data/prix-modeles-ia/" + name, "utf8");
    const input = file("history.csv");
    const csv = input.trimEnd().split("\n").map((line, i) => line + (
      !i ? ",archive_url,archived_at,archived_source" :
      line.startsWith("prix-hist-45,") ? ",https://web.archive.org/web/20250901180204/https://api-docs.deepseek.com/news/news250120/," + proof.archived_at + ",true" : ",,,"
    )).join("\n");
    const page = JSON.parse(build("prix-modeles-ia", locale, csv, file(locale + ".json")));
    const row = page.chapters.flatMap((c: { stats: unknown[] }) => c.stats)
      .find((s: { id: string }) => s.id === "prix-hist-45");
    expect(row).toMatchObject({
      archived_at: proof.archived_at, archived_source: true,
      url: "https://api-docs.deepseek.com/news/news250120/", effectiveDate: "2025-01-20",
    });
    const html = render(<ArchiveLink row={row} fr={fr} />, locale);
    expect(html).toContain(fr ? ">source archivée<" : ">archived source<");
  });

  test(`${locale} SSR, downloads and both copied citations carry the same replay`, async () => {
    const data = DATASETS["sorties-modeles-ia"][locale];
    const row = explorerRows(data).find((s) => s.id === "rel-02")!;
    expect(row).toMatchObject(proof);
    for (const quote of [row.quote, row.quoteMarkdown]) {
      const text = citation(quote, row, fr);
      expect(text).toContain(proof.archive_url);
      expect(text).toContain(proof.archived_at);
    }
    const html = render(body(data.slug, locale), locale).split('<tr id="rel-02"')[1].split("</tr>")[0];
    expect(html).toContain(`href="${proof.archive_url}" target="_blank" rel="noopener noreferrer"`);
    expect(html).toContain(fr ? "archive · Anthropic" : "archive for Anthropic");
    for (const ext of extensions) {
      const params = Promise.resolve({ locale, file: fileName(data, ext) });
      const result = await GET(new Request("https://www.thevibecompany.co"), { params });
      const text = await result.text();
      expect(result.status).toBe(200);
      expect(text).toContain(proof.archive_url);
      expect(text).toContain(proof.archived_at);
      if (ext === "csv") expect(parseCsv(text).find((s) => s.id === row.id)).toMatchObject(proof);
      if (ext === "json") expect(JSON.parse(text).chapters.flatMap((c: { stats: unknown[] }) => c.stats)
        .find((s: { id: string }) => s.id === row.id)).toMatchObject(proof);
    }
  });
}
