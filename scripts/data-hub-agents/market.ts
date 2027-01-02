import type { Connector, Context, Fact } from "./connector";

export const openAI = "https://developers.openai.com/api/docs/pricing";
export const anthropic = "https://platform.claude.com/docs/en/about-claude/pricing";
const deepSeek = "https://api-docs.deepseek.com/quick_start/pricing";
const miniMax = "https://platform.minimax.io/docs/pricing/overview";
export const copilot = "https://github.com/features/copilot/plans";
const seats = "https://docs.github.com/en/copilot/get-started/plans";
export const claude = "https://claude.com/pricing";
const devin = "https://devin.ai/pricing";

export function check(valid: unknown): asserts valid {
  if (!valid) throw Error("Unexpected market source");
}

export function only<T>(values: T[]): T {
  check(values.length === 1);
  return values[0];
}

export function compact(value: string) {
  return value.replaceAll("&nbsp;", " ").replace(/\s+/g, " ").trim();
}

export function elements(html: string, selector: string, attr?: string) {
  const values: string[] = [];
  new HTMLRewriter().on(selector, {
    element(el) { values.push(attr ? el.getAttribute(attr) ?? "" : ""); },
    text(chunk) {
      if (!attr) values[values.length - 1] += chunk.text + (chunk.lastInTextNode ? " " : "");
    },
  }).transform(html);
  return values;
}

// Scope each result to a real table and its column headings, ignoring HTML inside scripts.
export function tables(html: string, selector = "table") {
  const all: string[][][] = [];
  const cell: HTMLRewriterTypes.HTMLRewriterElementContentHandlers = {
    element() { all.at(-1)!.at(-1)!.push(""); },
    text(chunk) {
      const row = all.at(-1)!.at(-1)!;
      row[row.length - 1] += chunk.text + (chunk.lastInTextNode ? " " : "");
    },
  };
  new HTMLRewriter()
    .on(selector, { element() { all.push([]); } })
    .on(selector + " tr", { element() { all.at(-1)!.push([]); } })
    .on(selector + " tr td", cell)
    .on(selector + " tr th", cell)
    .transform(html);
  return all.map(table => table.map(row => row.map(compact)));
}

export function usd(text: string) {
  check(/^\$\d+(?:\.\d{1,6})?$/.test(text));
  const price = Number(text.slice(1));
  check(price > 0 && price < 1_000_000);
  return price;
}

export function openAIRows(html: string, mode: "standard" | "batch") {
  check(elements(html, "small.flagship-pricing-meta").some(s => compact(s) === "Prices per 1M tokens."));
  const table = only(tables(html, `#content-switcher-latest-pricing [data-value="${mode}"] astro-island[component-export="TextTokenPricingTables"] table[data-pricing-context="short"]`));
  check(table[1]?.join("|") === "Model|Input|Output|Cached input|30m write|12h write");
  return table.slice(2);
}

export function short(cell: string) {
  const pair = /^Short (\$[\d.]+) Long (\$[\d.]+)$/.exec(cell);
  check(pair && usd(pair[2]) >= usd(pair[1]));
  return pair[1];
}

type Rates = Map<string, [number, number]>;

/** USD per million tokens, normal processing, short prompt, uncached input. */
export function apiPrices(url: string, html: string): Rates {
  const rates: Rates = new Map();
  function add(name: string, input: string, output: string) {
    check(!rates.has(name));
    rates.set(name, [usd(input), usd(output)]);
  }
  check(only(elements(html, 'link[rel="canonical"]', "href")).replace(/\/$/, "") === url);
  if (url === openAI) {
    const rows = openAIRows(html, "standard");
    for (const row of rows) {
      const model = /^gpt-(\d+(?:\.\d+)?)-([a-z]+)$/.exec(row[0]);
      check(row.length === 6 && model);
      add("GPT-" + model[1] + " " + model[2][0].toUpperCase() + model[2].slice(1), short(row[1]), short(row[2]));
    }
  } else if (url === anthropic) {
    const table = only(tables(html, "table.docs-table").filter(t =>
      t[0]?.join("|") === "Model|Base tokens|Prompt caching" &&
      t[1]?.join("|") === "Name|Input|Output|5m writes|1h writes|Hits and refreshes"));
    for (const row of table.slice(2)) {
      const model = /^(Claude [A-Za-z]+ \d+(?:\.\d+)?)(?: For .+| The .+)?$/.exec(row[0]);
      if (!model) continue; // Exclude long context, deprecated and restricted access rows.
      check(row.length === 6 && row[2].endsWith(" / MTok"));
      const input = /^(\$[\d.]+) \/ MTok(?: for prompts up to 100,000 tokens)?$/.exec(row[1]);
      check(input);
      add(model[1], input[1], row[2].slice(0, -" / MTok".length));
    }
  } else if (url === deepSeek) {
    const table = only(tables(html).filter(t => t[0]?.join("|") === "MODEL|deepseek-flash (1)|deepseek-v4-pro"));
    const versions = only(table.filter(r => r[0] === "MODEL VERSION"));
    const input = only(table.filter(r => r[0] === "1M INPUT TOKENS (CACHE MISS)" && r[1] === "OFF-PEAK"));
    const output = only(table.filter(r => r[0] === "1M OUTPUT TOKENS" && r[1] === "OFF-PEAK"));
    check(versions.length === 3 && input.length === 4 && output.length === 4);
    for (const [i, version] of versions.slice(1).entries()) {
      const model = /^DeepSeek-(V\d+(?:\.\d+)?)-(Flash|Pro)-\d{4}$/.exec(version);
      check(model && model[2] === (i ? "Pro" : "Flash"));
      add("DeepSeek " + model[1] + " " + model[2], input[i + 2], output[i + 2]);
    }
  } else if (url === miniMax) {
    const table = only(tables(html).filter(t =>
      t[0]?.join("|") === "Model|Input $ / M tokens|Output $ / M tokens|Prompt caching Read $ / M tokens" &&
      t.some(r => /^MiniMax-M\d+(?:\.\d+)?$/.test(r[0]))));
    for (const row of table.slice(1)) {
      if (!/^MiniMax-M\d+(?:\.\d+)?(?:-(?:Highspeed|Flash))?$/.test(row[0])) continue;
      check(row.length === 4);
      add(row[0], row[1], row[2]);
    }
  }
  check(rates.size);
  return rates;
}

export function monthlyPrices(url: string, html: string) {
  check(only(elements(html, 'meta[property="og:url"]', "content")) === url);
  const plans = new Map<string, number>();
  function add(name: string, amount: string) {
    check(!plans.has(name));
    plans.set(name, usd(amount));
  }
  if (url === copilot) {
    const script = only(elements(html, 'script[data-target="react-app.embeddedData"][type="application/json"]'));
    const entries = JSON.parse(script).payload.contentfulRawJsonResponse.includes.Entry;
    for (const { fields } of entries) {
      if (!fields.currentPrice) continue;
      const name = fields.heading.content[0].content[0].value;
      if (!["Pro", "Pro+", "Max"].includes(name)) continue;
      check(fields.title === "/features/copilot/plans PricingOptions: " + name &&
        fields.currencyCode === "USD" && fields.currencySymbol === "$" && fields.priceTrailingText === "per user / month");
      const price = fields.currentPrice.content;
      check(price.length === 1 && price[0].content.length === 1);
      add("GitHub Copilot " + name, "$" + price[0].content[0].value);
    }
  } else if (url === seats) {
    const table = only(tables(html).filter(t => t[0]?.join("|") === "Plan|Price per granted seat per month|GitHub AI Credits per user per month"));
    for (const row of table.slice(1)) {
      check(row.length === 3 && /^Copilot (Business|Enterprise)$/.test(row[0]) && row[1].endsWith(" USD"));
      add("GitHub " + row[0], row[1].slice(0, -4));
    }
  } else if (url === claude) {
    add("Claude Pro", compact(only(elements(html, 'p[data-plan="pro_annual"][data-plan-field="amount_per_month"]'))));
  } else if (url === devin) {
    for (const card of elements(html, "div.px-4.pt-5.pb-4")) {
      const match = /^(Pro|Max) (\$[\d.]+)\/month Get \1$/.exec(compact(card));
      if (match) add("Devin " + match[1], match[2]);
    }
  }
  check(plans.size);
  return plans;
}

function keyFor(model: string) {
  return model.toLowerCase().replaceAll("+", "-plus").replaceAll(" ", "-");
}

// Bind published monthly keys to their editorial rows even if both translations drift.
const monthlyIds = new Map([
  ["Claude Pro", "coding-01"], ["GitHub Copilot Pro", "coding-06"],
  ["GitHub Copilot Pro+", "coding-07"], ["GitHub Copilot Max", "coding-08"],
  ["Devin Pro", "coding-09"], ["Devin Max", "coding-10"],
  ["GitHub Copilot Business", "coding-16"], ["GitHub Copilot Enterprise", "coding-17"],
]);

function prices(ctx: Context, direction: "input" | "output" | "monthly") {
  const monthly = direction === "monthly";
  const urls = monthly ? [copilot, seats, claude, devin] : [openAI, anthropic, miniMax, deepSeek];
  const facts: Fact[] = [];
  for (const url of urls) {
    const expected = ctx.rows.fr.filter(r => r.url === url &&
      (monthly ? (url !== claude || r.model === "Claude Pro") && r.model !== "Devin Teams" : r.kind === "api"));
    let rates: Map<string, number | [number, number]>;
    try {
      rates = monthly ? monthlyPrices(url, ctx.read(url)) : apiPrices(url, ctx.read(url));
    } catch {
      ctx.hold(new URL(url).hostname, "MISSING_OR_CHANGED_TABLE");
      continue;
    }
    for (const row of expected) {
      if (!rates.has(row.model)) ctx.hold(keyFor(row.model), "MODEL_NOT_FOUND");
    }
    for (const [model, rate] of rates) {
      const key = keyFor(model);
      const [input, output] = typeof rate === "number" ? [rate, null] : rate;
      const unit = monthly ? (url === seats ? "USD / siège / mois" : "USD / mois") : "USD / 1M tokens";
      const fr = expected.filter(r => r.model === model);
      const en = ctx.rows.en.filter(r => r.model === model && r.url === url && (monthly || r.kind === "api"));
      const kind = url === seats ? "entreprise" : url === claude ? "abonnement" : "coding";
      const id = monthlyIds.get(model);
      if (monthly && id && [ctx.rows.fr, ctx.rows.en].some(rows => {
        const matches = rows.filter(r => r.id === id);
        return matches.length !== 1 || matches[0].model !== model || matches[0].url !== url || matches[0].kind !== kind;
      })) {
        ctx.hold(key, "EDITORIAL_MISMATCH");
        continue;
      }
      if (fr.length !== en.length || fr.length > 1 || fr[0]?.id !== en[0]?.id ||
          [...fr,...en].some(row => row.valueInput !== input || row.valueOutput !== output || row.unit !== unit)) {
        ctx.hold(key, "EDITORIAL_MISMATCH");
        continue;
      }
      facts.push({
        key, name: [model, model], value: direction === "output" ? output! : input,
        related: fr.map(r => r.id), sources: [url],
      });
    }
  }
  return facts;
}

function calendarDate(text: string) {
  const numeric = /^(\d{4})[-/](\d{2})[-/](\d{2})(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d))?$/.exec(text);
  let iso: string;
  if (numeric) {
    // Preserve the publisher's date in its local time zone.
    iso = numeric.slice(1).join("-");
  } else {
    const english = /^([A-Z][a-z]+) (\d{1,2}), (\d{4})$/.exec(text);
    check(english);
    const month = "January February March April May June July August September October November December".split(" ").indexOf(english[1]) + 1;
    iso = [english[3], String(month).padStart(2, "0"), english[2].padStart(2, "0")].join("-");
  }
  check(new Date(iso).toISOString().slice(0, 10) === iso);
  return Number(iso.replaceAll("-", ""));
}

// Select publication fields, never modification dates, other articles' timestamps or a year in a URL.
function announcement(url: string, html: string) {
  const { hostname, pathname } = new URL(url);
  const canonical = elements(html, 'link[rel="canonical"]', "href");
  const source = only(canonical.length ? canonical : elements(html, 'meta[property="og:url"]', "content"));
  check(source.replace(/\/$/, "") === url.replace(/\/$/, ""));
  switch (hostname) {
    case "blog.google":
    case "research.meta.ai":
    case "www.aboutamazon.com":
    case "qwenlm.github.io":
    case "www.anthropic.com":
      if (hostname === "www.anthropic.com" && pathname.startsWith("/claude-")) {
        return calendarDate(only(elements(html, "dd time[datetime]", "datetime")));
      }
      return calendarDate(only(elements(html, 'meta[property="article:published_time"]', "content")));
    case "thinkingmachines.ai":
      return calendarDate(only(elements(html, 'meta[itemprop="datePublished"]', "content")));
    case "arxiv.org":
      return calendarDate(only(elements(html, 'meta[name="citation_date"]', "content")));
    case "api-docs.deepseek.com": {
      const breadcrumb = only(elements(html, 'article li.breadcrumbs__item--active span[itemprop="name"]'));
      const match = /^(?:Introducing )?DeepSeek.+ (\d{4}\/\d\d\/\d\d)$/.exec(compact(breadcrumb));
      check(match);
      return calendarDate(match[1]);
    }
    case "ai.meta.com":
      return calendarDate(compact(only(elements(html, "span._amum, p._8w6f._8wl0._8w6h"))));
    case "mistral.ai":
    case "www.kimi.com": {
      const schema = JSON.parse(only(elements(html, 'script[type="application/ld+json"]')));
      const articles = schema["@graph"] ?? [schema];
      const article = only<{datePublished: string}>(articles.filter((node: Record<string,string>) =>
        node["@type"] === "BlogPosting" || node["@type"] === "Article"));
      return calendarDate(article.datePublished);
    }
    case "openai.com": {
      const dates: string[] = [];
      for (const script of elements(html, "script")) {
        if (!script.startsWith("self.__next_f.push(")) continue;
        const decoded = script.replaceAll('\\"', '"');
        for (const match of decoded.matchAll(/"slug":"([^"]+)","publicationDateText":"([^"]+)","pageType":"Article"/g)) {
          if ("/" + match[1] + "/" === pathname) dates.push(match[2]);
        }
      }
      return calendarDate(only(dates));
    }
    default:
      throw Error("Unsupported publication format");
  }
}

function releases(ctx: Context) {
  const facts: Fact[] = [];
  const en = new Map(ctx.rows.en.map(r => [r.id, r]));
  for (const row of ctx.rows.fr) {
    if (row.kind !== "release") continue;
    const {id: key, url} = row;
    const translated = en.get(key);
    if (!translated || translated.kind !== "release" || translated.url !== url ||
        translated.unit !== "release date" || row.unit !== "date de sortie") {
      ctx.hold(key, "EDITORIAL_MISMATCH");
      continue;
    }
    let value: number;
    try {
      const html = ctx.read(url);
      value = announcement(url, html);
      // Announcements can cover a family. Bind the first model named in both editions.
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]/g, "");
      const primary = norm(row.model.split(/ \(| et /)[0]);
      const copy = elements(html, "title, h1, p, blockquote").map(norm);
      check(primary.length >= 3 && norm(translated.model.split(/ \(| and /)[0]) === primary &&
        copy.some(text => text.includes(primary)));
    } catch {
      ctx.hold(key, "MISSING_OR_CHANGED_ANNOUNCEMENT");
      continue;
    }
    const year = Math.floor(value / 10000);
    if ([row,translated].some(r => r.valueInput !== value || r.valueOutput !== null || r.year !== String(year))) {
      ctx.hold(key, "EDITORIAL_MISMATCH");
      continue;
    }
    facts.push({key, value, year, name: [row.model, translated.model], related: [key], sources: [url]});
  }
  return facts;
}

export const connectors: Connector[] = [
  ...(["input", "output"] as const).map((direction): Connector => ({
    dataset: "prix-modeles-ia", metric: "pricing." + direction + "_usd",
    label: direction === "input" ? ["Prix API en entrée", "API input price"] : ["Prix API en sortie", "API output price"],
    unit: ["USD / 1M tokens", "USD / 1M tokens"], precision: 6,
    description: [
      "Tarif standard par million de tokens pour un prompt court sans cache, en heures creuses chez DeepSeek. Hors traitement par lots.",
      "Standard price per million tokens for a short uncached prompt, off-peak for DeepSeek. Batch pricing excluded.",
    ],
    extract: ctx => prices(ctx, direction),
  })),
  {
    dataset: "coding-agents", metric: "coding.monthly_usd",
    label: ["Abonnement mensuel", "Monthly subscription"], unit: ["USD / mois", "USD / month"], precision: 2,
    description: [
      "Prix mensuel pour une personne ou un siège attribué. Claude Pro suppose un abonnement annuel.",
      "Monthly price for one person or one assigned seat. Claude Pro assumes annual billing.",
    ],
    extract: ctx => prices(ctx, "monthly"),
  },
  {
    dataset: "sorties-modeles-ia", metric: "releases.announcement", format: "date",
    label: ["Date d’annonce", "Announcement date"], unit: ["date", "date"], precision: 0,
    description: [
      "Date de publication de l’annonce ou de la première version de l’article scientifique, confirmée par les deux fiches linguistiques.",
      "Publication date of the announcement or first paper version, matched to both language editions.",
    ],
    extract: releases,
  },
];
