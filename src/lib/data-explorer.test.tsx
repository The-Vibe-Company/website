import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Explorer } from "@/components/data/Explorer";
import { spectrum } from "@/components/data/spectra";
import { explorerProps, explorerRows } from "./data-explorer";
import { publicDataFor, type Stat } from "./data-hub";
import { searchHub } from "./data-search";
import { absoluteUrl } from "./site";

test("a dataset match suggests its card without counting unrelated rows", () => {
  const index = {
    sets: [
      { topic: "models", text: "chatgpt pricing" },
      { topic: "enterprise", text: "adoption" },
    ],
    rays: [
      { set: 0, text: "claude" },
      { set: 0, text: "chatgpt plus" },
      { set: 1, text: "chatgpt enterprise" },
    ],
  };
  expect(searchHub(index, "ChatGPT", "")).toMatchObject({
    shown: [true, true], lit: [false, true, true], hits: [1, 2],
  });
  expect(searchHub(index, "pricing", "")).toMatchObject({
    shown: [true, false], lit: [false, false, false], hits: [],
  });
  expect(searchHub(index, "ChatGPT", "enterprise")).toMatchObject({
    shown: [false, true], lit: [false, false, true], hits: [2],
  });
  expect(searchHub(index, " ", "models")).toMatchObject({
    shown: [true, false], lit: [true, true, false], hits: [],
  });
});

const pricing = publicDataFor("fr").datasets.find((data) => data.slug.endsWith("/prix-modeles-ia"))!;
const chapter = pricing.chapters[0];
const sample = {
  id: "sample", provider: "lab", model: "example", kind: "api", unit: "USD / 1M tokens",
  valueInput: 1, valueOutput: 1, figure: "1", label: "amount", note: "",
  source: "lab", year: "2026", checkedAt: "2026-03-01", sample: "", country: "",
  url: "https://example.com", citationText: "", citationMarkdown: "",
} satisfies Stat;
const dataset = (stats: Stat[]) => ({ ...pricing, chapters: [{ ...chapter, stats }] });

test("date ranks keep ties and a lone numeric value still has a finite height", () => {
  const dates = [20260301, 20260101, 20260101, 20260201].map((valueInput) => ({
    ...sample, kind: "release", unit: "date", valueInput, valueOutput: null,
  }));
  expect(spectrum(dataset(dates)).lines.map((l) => l.h)).toEqual([96, 29, 29, 74]);
  expect(spectrum(dataset([{ ...sample, valueOutput: 1 }])).lines[0].h).toBe(96);
});

test("history and current prices have separate scales for each price column", () => {
  const data = dataset([
    { ...sample, id: "a", kind: "api", valueInput: 2, valueOutput: 30 },
    { ...sample, id: "b", kind: "api", valueInput: 4, valueOutput: 10 },
    { ...sample, id: "c", kind: "api-history", valueInput: 20, valueOutput: 50 },
  ]);
  expect(explorerRows(data).map(({ share }) => share)).toEqual([1, 0.333, 1]);
  const props = explorerProps(data);
  expect(props.canonical).toBe(absoluteUrl(data.slug));
  const html = renderToStaticMarkup(<Explorer {...props} />);
  const bars = [...html.matchAll(/style="--w:([^"]+)"/g)].map(([, width]) => Number(width));
  expect(bars).toEqual([0.5, 1, 1, 1 / 3, 1, 1]);
});

test("one large group does not rescan all its peers for every row", () => {
  // Count reads, not milliseconds. A peer scan per row would need at least n².
  let reads = 0;
  const rows = Array.from({ length: 300 }, (_, i) => ({
    ...sample, kind: "api", id: String(i), valueInput: i + 1, valueOutput: i + 2,
    get unit() { reads++; return "USD / 1M tokens"; },
  }));
  const data = dataset(rows);
  expect(spectrum(data).lines.at(-1)?.h).toBe(96);
  const props = explorerProps(data);
  expect(reads).toBeLessThan(40 * rows.length);
  const observed = props.rows.map((row) => ({
    ...row, get unit() { reads++; return row.unit; },
  }));
  reads = 0;
  renderToStaticMarkup(<Explorer {...props} rows={observed} />);
  expect(reads).toBeLessThan(40 * rows.length);
});
