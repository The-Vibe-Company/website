import { readFileSync } from "node:fs";
import { join } from "node:path";
import fr from "../../content/data/prix-intelligence-ia/fr.json";
import en from "../../content/data/prix-intelligence-ia/en.json";
import { hash } from "../../src/lib/enterprise-series-store";
import { blendedCost, paretoFrontier, weaklyDominatedBy } from "../../src/lib/observation-derived";
import type { Proof } from "../../src/lib/observations";
import { frenchCaptureRules } from "./citation-rules/prix-fr";
import { archive } from "./connector";
import { anthropic, apiPrices, compact, elements, only, openAI, openAIRows, tables, usd } from "./market";
import rulesJson from "./fixtures/prix-intelligence/rules.json";

const edition = "Artificial Analysis Intelligence Index v5.1.1";
const aliases = new Map([
  ["DeepSeek V4.1 Flash", "DeepSeek V4.1 Flash 1214"],
  ["Grok 5 (beta)", "Grok 5"],
]);
type Row = {
  id: string;
  model: string;
  url: string;
  priceUrl: string;
  intelligenceUrl: string;
  intelligenceIndex: number;
  intelligenceConfig?: string | null;
  intelligenceIndexName: string;
  valueInput: number;
  valueOutput: number;
  blendedPrice: number;
  blendedFormula: string;
  paretoFrontier: boolean;
  paretoFrontierWeak: boolean;
  dominatedBy: string[];
  weaklyDominatedBy: string[];
};
type Pin = {
  url: string;
  archive: Proof;
  extracts: { file: string; sha256: string }[];
};
const rules: Record<string, { index: Pin; price?: Pin }> = rulesJson;

export function publishedRows(): Record<"fr" | "en", Row[]> {
  return {
    fr: fr.chapters.flatMap<Row>(chapter => chapter.stats),
    en: en.chapters.flatMap<Row>(chapter => chapter.stats),
  };
}

function requireMatch(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}

function verifiedExtracts(body: string, dir: string, extracts: Pin["extracts"]) {
  return extracts.map(({ file, sha256 }) => {
    const bytes = readFileSync(join(import.meta.dir, dir, file));
    requireMatch(hash(bytes) === sha256, "Fixture checksum: " + file);
    const extract = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    requireMatch(extract.trim() && body.includes(extract), "Fixture absent from archive: " + file);
    return extract;
  });
}

function indexFromCapture(row: Row, pin: Pin, body: string) {
  requireMatch(row.intelligenceUrl === pin.url, "Artificial Analysis URL differs from the pin");
  requireMatch(only(elements(body, 'link[rel="canonical"]', "href")) === pin.url, "Wrong Artificial Analysis model URL");
  const summary = only(verifiedExtracts(body, "fixtures/prix-intelligence", pin.extracts));
  const pattern = /^(.+?)(?: \((Max, Default Fallback|Max|Xhigh|High)\))? scores (\d{1,3}) on the Artificial Analysis Intelligence Index,/;
  const matches = elements(body, "p").map(compact).filter(text => pattern.test(text) && text.includes("When evaluating the Intelligence Index,"));
  const text = compact(only(elements(summary, "p")));
  requireMatch(matches.length === 1 && matches[0] === text, "Missing or ambiguous Artificial Analysis score");
  const match = pattern.exec(text);
  requireMatch(match && match[1] === (aliases.get(row.model) ?? row.model) && Number(match[3]) <= 100, "Invalid Artificial Analysis model or score");
  const datasets = elements(body, 'script[type="application/ld+json"]').map(text => JSON.parse(text))
    .filter(item => item["@type"] === "Dataset" && item.name === "Artificial Analysis Intelligence Index");
  const definition = only(datasets);
  requireMatch(definition.creator?.name === "Artificial Analysis" && definition.description?.startsWith(edition + " incorporates "), "Wrong Artificial Analysis index edition");
  return { intelligenceIndex: Number(match[3]), intelligenceConfig: match[2] ?? null };
}

type Rate = [number, number];

function readMovedPrice(row: Row, read: (url: string, proof: Proof) => string): Rate {
  const rules = frenchCaptureRules.filter(rule => rule.publishedModel === row.model && rule.publishedPriceUrl === row.url);
  function rate(metric: string) {
    const rule = only(rules.filter(rule => rule.metric === metric));
    const body = read(rule.sourceUrl, rule.archive);
    const scope = rule.archiveSection
      ? only(body.split(/^## /m).map(s => "## " + s).filter(s => s.startsWith(rule.archiveSection + "\n")))
      : body;
    const [extract] = verifiedExtracts(scope, "citation-rules", [{ file: rule.fixturePath, sha256: rule.sha256 }]);
    const matches = [...extract.matchAll(new RegExp(rule.extractor.source, rule.extractor.flags.replace("g", "") + "g"))];
    requireMatch(matches.length === 1, "Missing or ambiguous moved tariff");
    const [match] = matches;
    return usd("$" + match[1]);
  }
  return [rate("pricing.input_usd"), rate("pricing.output_usd")];
}

function directPrice(row: Row, pin: Pin, body: string): Rate {
  const url = pin.url;
  requireMatch(row.url === url, "Tariff URL differs from the pin");
  const extract = only(verifiedExtracts(body, "fixtures/prix-intelligence", pin.extracts));
  function corroborate(cells: string[]) {
    const fixtureRow = only(only(tables("<table>" + extract + "</table>")));
    requireMatch(JSON.stringify(fixtureRow) === JSON.stringify(cells), "Tariff row differs from the fixture");
  }

  switch (url) {
    case openAI:
    case anthropic:
    case "https://api-docs.deepseek.com/quick_start/pricing": {
      if (url === openAI) {
        const model = row.model.toLowerCase().replaceAll(" ", "-");
        corroborate(only(openAIRows(body, "standard").filter(cells => cells[0] === model)));
      } else if (url === anthropic) {
        const table = only(tables(body, "table.docs-table").filter(t =>
          t[0]?.join("|") === "Model|Base tokens|Prompt caching" &&
          t[1]?.join("|") === "Name|Input|Output|5m writes|1h writes|Hits and refreshes"));
        corroborate(only(table.slice(2).filter(cells => cells[0] === row.model ||
          cells[0].startsWith(row.model + " For ") || cells[0].startsWith(row.model + " The "))));
      } else {
        const versions = elements(extract, "td").map(compact).filter(cell => cell.startsWith("DeepSeek-V4.1-Flash-"));
        requireMatch(only(versions).replaceAll("-", " ") === aliases.get(row.model), "DeepSeek tariff and benchmark versions differ");
        const table = only(tables(body).filter(t => t[0]?.join("|") === "MODEL|deepseek-flash (1)|deepseek-v4-pro"));
        requireMatch(JSON.stringify(only(tables(extract))) === JSON.stringify(table), "DeepSeek tariff table differs from the fixture");
      }
      const pair = apiPrices(url, body).get(row.model);
      requireMatch(pair, "Missing official tariff");
      return pair;
    }
    case "https://platform.moonshot.ai/docs/pricing/chat": {
      requireMatch(only(elements(body, 'link[rel="canonical"]', "href")) === "https://platform.kimi.ai/docs/pricing/chat", "Wrong Kimi pricing page");
      const manifest = JSON.parse(only(elements(body, 'template[data-mint="manifest"]')));
      const mdx: string = manifest.page.mdx.mdxSource.compiledSource;
      const section = only([...mdx.matchAll(/id:`k3-series-models`.*?_jsx\(DocTable,\{(.*?)\]\]\}\)/gs)])[1];
      const [header, rows] = section.split("rows:[[");
      const titles = [...header.matchAll(/(?:title|children):`([^`]+)`/g)].map(m => m[1]);
      requireMatch(titles.join("|") === "Base tokens|Prompt caching|Model|Input|Output|Cached Input|5m writes|1h writes", "Wrong Kimi columns");
      const id = row.model.toLowerCase().replaceAll(" ", "-");
      const cell = only(rows.split("],[").filter(cell => cell.includes("children:`" + id + "`")));
      const match = /^children:`[\w.-]+`\}\),`(\$[\d.]+) \/ MTok`,`(\$[\d.]+) \/ MTok`,/.exec(extract);
      requireMatch(match && cell.includes(extract), "Missing uncached Kimi tariff");
      return [usd(match[1]), usd(match[2])];
    }
    case "https://docs.grok.com/developers/models/grok-5-beta": {
      requireMatch(only(elements(body, 'link[rel="canonical"]', "href")) === url &&
        compact(only(elements(body, "h1#grok-5-beta"))) === "Grok 5", "Wrong Grok catalogue");
      function listPrice(direction: string) {
        const row = only(elements(extract, "dl > div").map(compact).filter(s => s.startsWith(direction + " ")));
        const match = /^(?:Input|Output) List price (\$[\d.]+), beta price (\$[\d.]+) \/ 1M tokens \1 \2 \/ 1M tokens$/.exec(row);
        requireMatch(match && usd(match[2]) < usd(match[1]), "Missing Grok catalogue tariff");
        return usd(match[1]);
      }
      return [listPrice("Input"), listPrice("Output")];
    }
    case "https://docs.mistral.ai/inference/pricing": {
      requireMatch(elements(body, "p").map(compact).includes("Prices /M Tokens") &&
        elements(body, "button span").map(compact).includes("USD ( $ )"), "Wrong Mistral currency or price unit");
      const table = only(tables(body).filter(t => t[0]?.join("|") === "Model|Input|Cached input|Output" && t.some(cells => cells[0] === row.model)));
      const cells = only(table.filter(cells => cells[0] === row.model));
      requireMatch(cells.length === 4, "Missing Mistral tariff");
      corroborate(cells);
      return [usd(cells[1].replaceAll(" ", "")), usd(cells[3].replaceAll(" ", ""))];
    }
    case "https://www.alibabacloud.com/help/en/model-studio/model-pricing": {
      const matches = tables(body).filter(t =>
        t[0]?.[4] === "Input unit price (per million tokens)" &&
        t[0]?.[5] === "Output unit price (per million tokens) Chain-of-thought + response")
        .flatMap(t => t.slice(1))
        .filter(cells => cells[0] === "qwen4-max Context cache enjoys discounts" &&
          cells[1] === "International" && cells[2] === "Non-thinking and thinking modes" && cells[3] === "0&lt;Token≤1M");
      // The price page repeats this table for two selectors. Conflicting rates are ambiguous.
      const cells = JSON.parse(only([...new Set(matches.map(cells => JSON.stringify(cells)))])) as string[];
      corroborate(cells);
      return [usd(cells[4]), usd(cells[5])];
    }
    default:
      throw Error("Unsupported tariff source");
  }
}

function differences(row: Row, replay: Partial<Row>) {
  return Object.entries(replay).flatMap(([field, value]) => {
    const raw = row[field as keyof Row];
    const published = field === "intelligenceConfig" ? raw ?? null : raw;
    return JSON.stringify(value) === JSON.stringify(published) ? [] :
      [`${field}: replay ${JSON.stringify(value)}, published ${JSON.stringify(published)}`];
  });
}

type ReplayRow = {
  locale: "fr" | "en";
  id: string;
  fields: Partial<Row>;
  status: "blocked" | "replayed";
  problems: string[];
};

export function reconstructPrixIntelligence(rows = publishedRows()): ReplayRow[] {
  const cache = new Map<string, string>();
  function read(url: string, proof: Proof) {
    const key = JSON.stringify([url, proof.digest, proof.capturedAt]);
    if (!cache.has(key)) cache.set(key, archive(url, proof).body);
    return cache.get(key)!;
  }
  const ids = Object.keys(rules).sort();
  return (["fr", "en"] as const).flatMap<ReplayRow>(locale => {
    const published = rows[locale];
    const counts = new Map<string, number>();
    for (const row of published) counts.set(row.id, (counts.get(row.id) ?? 0) + 1);
    const scope = [...new Set([...ids, ...counts.keys()])].sort();
    const invalid = scope.filter(id => !Object.hasOwn(rules, id) || counts.get(id) !== 1);
    if (invalid.length) {
      return scope.map(id => ({
        locale, id, fields: {}, status: "blocked", problems: ["Row coverage differs from replay rules: " + invalid.join(", ")],
      }));
    }
    const replay = published.map(row => {
      const { index, price } = rules[row.id];
      const problems: string[] = [];
      function extract<T>(field: string, parse: () => T) {
        try {
          return parse();
        } catch (error) {
          problems.push(`${field}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      const aa = extract("index", () => indexFromCapture(row, index, read(index.url, index.archive)));
      const rate = extract("tariff", () => price ? directPrice(row, price, read(price.url, price.archive)) : readMovedPrice(row, read));
      const fields = {
        ...(aa && { ...aa, intelligenceIndexName: edition }),
        ...(rate && {
          valueInput: rate[0], valueOutput: rate[1], priceUrl: row.url,
          blendedPrice: blendedCost(...rate), blendedFormula: "(3 x input + output) / 4",
        }),
      };
      problems.push(...differences(row, fields));
      const point = aa && rate && {
        id: row.id, model: row.model, intelligenceIndex: aa.intelligenceIndex, blendedPrice: blendedCost(...rate),
      };
      return { row, fields, point, problems };
    });
    const points = replay.flatMap(({ point }) => point ? [point] : []).sort((a, b) => a.id.localeCompare(b.id));
    const missing = replay.filter(({ point }) => !point).map(({ row }) => row.id).sort();
    const weakFrontier = paretoFrontier(points);
    return replay.map(({ row, fields, point, problems }) => {
      let derived: Partial<Row> = {};
      if (point && !missing.length) {
        const dominatedBy = points.filter(candidate => candidate.blendedPrice < point.blendedPrice &&
          candidate.intelligenceIndex > point.intelligenceIndex).map(candidate => candidate.model);
        derived = {
          dominatedBy, weaklyDominatedBy: weaklyDominatedBy(point, points),
          paretoFrontier: dominatedBy.length === 0, paretoFrontierWeak: weakFrontier.includes(point),
        };
        problems.push(...differences(row, derived));
      }
      if (missing.length) problems.push("Full Pareto replay requires evidence for " + missing.join(", "));
      return { locale, id: row.id, fields: { ...fields, ...derived }, status: problems.length ? "blocked" : "replayed", problems };
    });
  });
}

export function replayPrixIntelligence(rows = publishedRows()) {
  return reconstructPrixIntelligence(rows).map(({ locale, id, status, problems }) => ({ locale, id, status, problems }));
}

if (import.meta.main) {
  const report = replayPrixIntelligence();
  for (const { locale, id, status, problems } of report) {
    console.log(`[${status}] ${locale}/${id}${problems.length ? " " + problems.join("; ") : ""}`);
  }
  if (report.some(row => row.status === "blocked")) process.exitCode = 1;
}
