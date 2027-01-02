import type { Connector, Context, Duo, Fact } from "./connector";
import {
  anthropic, check, claude, compact, copilot, elements, monthlyPrices, only,
  openAI, openAIRows, short, tables, usd,
} from "./market";

const kimi = "https://platform.moonshot.ai/docs/pricing/chat";
const grok = "https://docs.grok.com/developers/models/grok-5-beta";
const google = "https://ai.google.dev/gemini-api/docs/pricing";
const x = "https://docs.x.ai/x-subscription/pricing";

function canonical(html: string, url: string) {
  const href = only(elements(html, 'link[rel="canonical"]', "href"));
  check(href === url || (url === google && href.replace(/^https:\/\/web\.archive\.org\/web\/\d{14}\//, "") === url));
}

type Pair = [number, number];

function kimiRate(html: string, model: string): Pair {
  canonical(html, "https://platform.kimi.ai/docs/pricing/chat");
  // Mintlify ships the table as compiled MDX. Read the literal cells, never execute it.
  const manifest = JSON.parse(only(elements(html, 'template[data-mint="manifest"]')));
  const source: string = manifest.page.mdx.mdxSource.compiledSource;
  const section = only([...source.matchAll(/id:`k3-series-models`.*?_jsx\(DocTable,\{(.*?)\]\]\}\)/gs)])[1];
  const [header, rows] = section.split("rows:[[");
  check(header.includes("groups:[{title:`Base tokens`,span:2},{title:`Prompt caching`,span:3}]"));
  const titles = [...header.matchAll(/(?:title|children):`([^`]+)`/g)].map(m => m[1]);
  check(titles.join("|") === "Base tokens|Prompt caching|Model|Input|Output|Cached Input|5m writes|1h writes");
  const row = only(rows.split("],[").filter(r => r.includes("children:`" + model + "`")));
  const cells = row.split("}),")[1].split(",");
  check(cells.length === 5);
  function price(cell: string) {
    const match = /^`(\$[\d.]+) \/ MTok`$/.exec(cell);
    check(match);
    return usd(match[1]);
  }
  return [price(cells[0]), price(cells[1])];
}

function grokBeta(html: string): Pair {
  canonical(html, grok);
  check(compact(only(elements(html, "h1#grok-5-beta"))) === "Grok 5");
  // The summary quotes the short-prompt rates. Require agreement with the visible prices.
  const rows = elements(html, "dl > div").map(compact);
  function price(direction: string) {
    const row = only(rows.filter(r => r.startsWith(direction + " ") && r.endsWith("/ 1M tokens")));
    const match = /^(?:Input|Output) List price (\$[\d.]+), beta price (\$[\d.]+) \/ 1M tokens \1 \2 \/ 1M tokens$/.exec(row);
    check(match && usd(match[2]) < usd(match[1]));
    return usd(match[2]);
  }
  return [price("Input"), price("Output")];
}

function astraBatch(html: string): Pair {
  canonical(html, openAI);
  const row = only(openAIRows(html, "batch").filter(r => r[0] === "gpt-6.3-astra"));
  check(row.length === 6);
  return [usd(short(row[1])), usd(short(row[2]))];
}

function discount(html: string, url: string) {
  canonical(html, url);
  let match;
  if (url === anthropic) {
    const copy = elements(html, "h3#batch-processing, p").map(compact);
    const heading = copy.indexOf("Batch processing");
    check(heading >= 0 && heading === copy.lastIndexOf("Batch processing"));
    match = /^The Batch API allows asynchronous processing of large volumes of requests with a (\d+) percent discount on both input and output tokens\.$/
      .exec(copy[heading + 1]);
  } else {
    const items = elements(html, "li").map(compact);
    match = only(items.map(s => /^check_circle Batch API \((\d+)% cost reduction\)$/.exec(s)).filter(Boolean));
  }
  check(match && Number(match[1]) > 0 && Number(match[1]) <= 100);
  return Number(match[1]);
}

export function claudePlan(html: string, name: string, plan: string) {
  canonical(html, claude);
  const card = only(elements(html, 'div[class*="__card "]').map(compact).filter(s => s.startsWith(name + " ")));
  if (name === "Enterprise") {
    const match = /Seat price \+ usage at API rates US(\$[\d.]+)\/seat\/month \+ tax, billed annually, 20 seat minimum\./.exec(card);
    check(match);
    return usd(match[1]);
  }
  const field = plan.includes("annual") ? '[data-plan-field="amount_per_month"]' : "";
  const amount = compact(only(elements(html, `p[data-plan="${plan}"]${field}`)));
  if (name === "Team") {
    check(card.includes("Standard seat ") && card.includes(amount + " Per seat / month if billed annually."));
  } else if (name === "Pro") {
    check(card.includes(amount + " Per month with annual subscription discount"));
  } else {
    check(card.includes(amount + " Per month"));
  }
  return usd(amount);
}

function xPlus(html: string) {
  canonical(html, "https://docs.grok.com/x-subscription/pricing");
  const table = only(tables(html).filter(t => t[0]?.join("|") === "Plan|Monthly|Annual|Included usage"));
  const row = only(table.filter(r => r[0] === "Plus"));
  check(row.length === 4 && row[1].endsWith("/mo"));
  return usd(row[1].slice(0, -3));
}

export type Price = {
  id: string;
  model: string | Duo;
  url: string;
  kind: "api" | "batch" | "discount" | "subscription" | "coding" | "business" | "abonnement" | "entreprise";
  parse: (html: string, url: string) => number | Pair;
};

const api: Price[] = [
  { id: "prix-08", model: "Kimi K3.1 Pro", url: kimi, kind: "api", parse: h => kimiRate(h, "kimi-k3.1-pro") },
  { id: "prix-17", model: "Kimi K3.2 Flash", url: kimi, kind: "api", parse: h => kimiRate(h, "kimi-k3.2-flash") },
  { id: "prix-43", model: "Grok 5 (beta)", url: grok, kind: "api", parse: grokBeta },
];
const batch: Price[] = [
  { id: "prix-18", model: "GPT-6.3 Astra (Batch)", url: openAI, kind: "batch", parse: astraBatch },
];
const discounts: Price[] = [
  { id: "prix-19", model: "Claude (Batch)", url: anthropic, kind: "discount", parse: discount },
  { id: "prix-20", model: "Gemini (Batch)", url: google, kind: "discount", parse: discount },
];
const plans: Price[] = [
  { id: "prix-24", model: "Claude Pro", url: claude, kind: "subscription", parse: h => claudePlan(h, "Pro", "pro_annual") },
  { id: "prix-25", model: "Claude Max", url: claude, kind: "subscription", parse: h => claudePlan(h, "Max", "max_5x_monthly") },
  { id: "prix-26", model: "Claude Ultra", url: claude, kind: "subscription", parse: h => claudePlan(h, "Ultra", "max_20x_monthly") },
  { id: "prix-40", model: "The X Subscription", url: x, kind: "subscription", parse: xPlus },
  ...["Pro", "Pro+", "Max"].map((tier, i): Price => {
    const model = "GitHub Copilot " + tier;
    return { id: "prix-" + (35 + i), model, url: copilot, kind: "coding", parse: h => monthlyPrices(copilot, h).get(model)! };
  }),
];
const seats: Price[] = [
  { id: "prix-32", model: ["Claude Team (siège Standard)", "Claude Team (Standard seat)"], url: claude,
    kind: "business", parse: h => claudePlan(h, "Team", "team_annual_per_seat") },
  { id: "prix-33", model: "Claude Enterprise", url: claude, kind: "business", parse: h => claudePlan(h, "Enterprise", "") },
];

export function extractPrices(ctx: Context, prices: Price[], unit: string, output = false) {
  const facts: Fact[] = [];
  for (const { id, model, url, kind, parse } of prices) {
    let rate;
    try {
      rate = parse(ctx.read(url), url);
      check(Array.isArray(rate) || Number.isFinite(rate));
    } catch {
      ctx.hold(id, "MISSING_OR_CHANGED_TABLE");
      continue;
    }
    const [input, out] = typeof rate === "number" ? [rate, null] : rate;
    const name: Duo = typeof model === "string" ? [model, model] : model;
    const matches = (["fr", "en"] as const).every((locale, i) => {
      const rows = ctx.rows[locale].filter(r => r.id === id);
      const row = rows[0];
      if (rows.length !== 1 || row.model !== name[i] || row.kind !== kind || row.url !== url ||
          row.unit !== unit || row.valueOutput !== out) return false;
      if (kind !== "discount") return row.valueInput === input;
      const pattern = locale === "fr" ? /^(\d+) % de (?:remise|réduction)$/ : /^(\d+)% (?:discount|cost reduction)$/;
      return row.valueInput === null && Number(pattern.exec(row.figure)?.[1]) === input;
    });
    if (!matches) ctx.hold(id, "EDITORIAL_MISMATCH");
    else facts.push({ key: id, name, value: output ? out! : input, related: [id], sources: [url] });
  }
  return facts;
}

function measure(metric: string, prices: Price[], label: Duo, unit: Duo, description: Duo, precision: number, output = false): Connector {
  return {
    dataset: "prix-modeles-ia", metric: "pricing." + metric, label, unit, description, precision,
    extract: ctx => extractPrices(ctx, prices, unit[0], output),
  };
}

const tokens: Duo = ["USD / 1M tokens", "USD / 1M tokens"];
export const connectors: Connector[] = [
  ...(["input", "output"] as const).flatMap(side => {
    const output = side === "output";
    return [
      measure("api_" + side + "_usd", api, output ? ["Sortie API", "API output"] : ["Entrée API", "API input"], tokens,
        ["Tarif court hors cache, prix bêta pour Grok 5.", "Short uncached prompts, beta price for Grok 5."], 6, output),
      measure("batch_" + side + "_usd", batch, output ? ["Sortie Batch", "Batch output"] : ["Entrée Batch", "Batch input"], tokens,
        ["Traitement par lots, contexte court hors cache.", "Batch processing, short uncached prompts."], 6, output),
    ];
  }),
  measure("batch_discount_pct", discounts, ["Remise Batch", "Batch discount"], ["%", "%"],
    ["Réduction annoncée pour la Batch API.", "Advertised Batch API discount."], 0),
  measure("monthly_usd", plans, ["Abonnement mensuel", "Monthly subscription"], ["USD / mois", "USD / month"],
    ["Claude Pro en annuel et offre Plus pour X.", "Annual billing for Claude Pro and the Plus plan for X."], 2),
  measure("seat_usd", seats, ["Prix mensuel par siège", "Monthly seat price"], ["USD / siège / mois", "USD / seat / month"],
    ["Facturation annuelle, hors usage Enterprise.", "Annual billing, excluding Enterprise usage."], 2),
];
