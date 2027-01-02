import type { Connector, Context, Fact } from "./connector";
import { apiPrices } from "./market";

type Row = Context["rows"]["fr"][number];
const benchmarks = "benchmarks-modeles-ia";
const openWeight = "modeles-open-weight";
const indexName = "Artificial Analysis Intelligence Index v5.1.1";
const modelUrl = /^https:\/\/artificialanalysis\.ai\/models\/([a-z0-9-]+)$/;

function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw Error(detail);
}

function one<T>(values: T[], field: string): T {
  check(values.length === 1, "Missing or ambiguous " + field);
  return values[0];
}

/** Select actual elements. Embedded copies in scripts, comments and attribute values are not evidence. */
function texts(html: string, selector: string) {
  const values: string[] = [];
  new HTMLRewriter().on(selector, {
    element() { values.push(""); },
    text(part) { values[values.length - 1] += part.text; },
  }).transform(html);
  return values.map(value => value.replace(/\s+/g, " ").trim());
}

function canonical(html: string, url: string) {
  const links: (string | null)[] = [];
  new HTMLRewriter().on('link[rel="canonical"]', {
    element(el) { links.push(el.getAttribute("href")); },
  }).transform(html);
  check(one(links, "canonical") === url, "Wrong model or leaderboard URL");
}

function score(input: string) {
  check(/^\d{1,3}(?:\.\d+)?$/.test(input) && Number(input) <= 100, "Invalid score");
  return Number(input);
}

function message(error: unknown) {
  if (error instanceof Error && "code" in error && error.code === "ENOENT") return "NO_CAPTURE";
  return error instanceof Error ? error.message : "Unreadable model source";
}

/** FR/EN rows select the source and reject conflicts. No editorial number supplies a fact. */
function linked(ctx: Context, select: (row: Row) => boolean, extract: (fr: Row, en: Row) => Omit<Fact, "key" | "related">) {
  const en = new Map(ctx.rows.en.map(row => [row.id, row]));
  const facts: Fact[] = [];
  for (const row of ctx.rows.fr.filter(select)) {
    try {
      const pair = en.get(row.id);
      check(pair && select(pair) && row.url === pair.url && row.model === pair.model, "Conflicting translations");
      facts.push({ key: row.id, related: [row.id], ...extract(row, pair) });
    } catch (error) {
      ctx.hold(row.id, message(error));
    }
  }
  return facts;
}

const aliases = new Map([
  ["Grok 5 (beta)", "Grok 5"],
  ["DeepSeek V4.1 Flash", "DeepSeek V4.1 Flash 1214"],
  ["DeepSeek-V4.1-Flash (1214)", "DeepSeek V4.1 Flash 1214"],
  ["Mistral Large 4 (Le Chonk)", "Mistral Large 4"],
  ["Qwen4-35B-A3B", "Qwen4 35B A3B"],
]);

/** The summary binds the score to a specific effort. The FAQ lists results for that same effort. */
function analysis(html: string, url: string, model: string) {
  check(modelUrl.test(url), "Unregistered analysis host");
  canonical(html, url);
  const paragraphs = texts(html, "p");
  const summary = /^([A-Za-z0-9. -]+) \((Max, Default Fallback|Max|Xhigh|High)\) scores (\d+) on the Artificial Analysis Intelligence Index,/;
  const [, name, effort, index] = one(paragraphs.flatMap(text => {
    const match = text.match(summary);
    return match ? [match] : [];
  }), "configured score");
  check(name === (aliases.get(model) ?? model), "Unexpected analysis model");
  const configured = name + " (" + effort + ")";
  const metadata = texts(html, 'script[type="application/ld+json"]').map(s => JSON.parse(s));
  const dataset = one(metadata.filter(d => d["@type"] === "Dataset" && d.name === "Artificial Analysis Intelligence Index"), "index definition");
  check(dataset.creator?.name === "Artificial Analysis" && dataset.description.startsWith(indexName + " incorporates "), "Unexpected index edition");
  function benchmark(metric: string) {
    const faq = one(metadata.filter(d => d["@type"] === "FAQPage"), "benchmark FAQ");
    const questions = faq.mainEntity.filter((q: { name: string }) => q.name === "Which benchmarks has " + name + " been evaluated on?");
    const result = one<{ acceptedAnswer: { text: string } }>(questions, "benchmark results").acceptedAnswer.text;
    const prefix = "Artificial Analysis has evaluated " + configured + " on the following benchmarks. ";
    check(result.startsWith(prefix), "Unexpected benchmark configuration");
    const item = one(result.slice(prefix.length).split(", ").filter(s => s.startsWith(metric + " ")), metric);
    const visible = texts(html, "li").filter(s => s.startsWith(metric + " ("));
    check(one(visible, "displayed " + metric) === item, "Conflicting displayed result");
    const match = item.slice(metric.length).match(/^ \(([\d.]+)%\)$/);
    check(match, "Unexpected benchmark unit");
    return score(match[1]);
  }
  return { name, configured, effort, index: score(index), benchmark, paragraphs };
}

function aaMetric(metric: string, test?: string): Connector {
  return {
    dataset: benchmarks, metric,
    label: test ? [test + " (AA)", test + " (AA)"] : ["Indice AA v5.1.1", "AA Index v5.1.1"],
    unit: test ? ["%", "%"] : ["points", "points"], precision: test ? 1 : 0,
    description: [
      "Mesures d’Artificial Analysis par modèle et configuration. Indice v5.1.1.",
      "Artificial Analysis results by model and configuration. Index v5.1.1.",
    ],
    extract(ctx) {
      // A new AA model in any benchmark chapter brings all its measured results into scope.
      const byUrl = new Map<string, Row[]>();
      for (const row of ctx.rows.fr) {
        if (!modelUrl.test(row.url)) continue;
        const group = byUrl.get(row.url) ?? [];
        group.push(row);
        byUrl.set(row.url, group);
      }
      const en = new Map(ctx.rows.en.map(row => [row.id, row]));
      const facts: Fact[] = [];
      const matches = (row: Row) => test ? row.kind === "benchmark" && row.label.includes(" " + test + ",") : row.kind === "index";
      for (const [url, rows] of byUrl) {
        const key = modelUrl.exec(url)![1];
        try {
          const model = rows[0].model;
          check(model && rows.every(r => r.model === model), "Ambiguous model");
          const aa = analysis(ctx.read(url), url, model);
          const value = test ? aa.benchmark(test) : aa.index;
          const related: string[] = [];
          for (const fr of rows) {
            const pair = en.get(fr.id);
            check(pair && pair.url === url && pair.model === model && matches(fr) === matches(pair), "Conflicting translations");
            if (!matches(fr)) continue;
            check(fr.label.endsWith("configuration " + aa.effort) && pair.label.endsWith(", " + aa.effort + " configuration"), "Conflicting effort");
            check(fr.valueInput === value && pair.valueInput === value, "Conflicting score " + fr.id);
            related.push(fr.id);
          }
          facts.push({ key, name: [aa.configured, aa.configured], value, sources: [url], related });
        } catch (error) {
          ctx.hold(key, message(error));
        }
      }
      return facts;
    },
  };
}

function arc(version: 2 | 3): Connector {
  const title = version === 2 ? "ARC-AGI-2" : "ARC-AGI-3 Standard";
  const url = "https://arcprize.org/leaderboard";
  return {
    dataset: benchmarks, metric: "benchmarks.arc_agi_" + version,
    label: [title, title], unit: ["%", "%"], precision: 1,
    description: ["Meilleur résultat par modèle sur le jeu Semi-Private d’ARC Prize.", "Best result per model from the ARC Prize Semi-Private set."],
    extract(ctx) {
      return linked(ctx, row => row.url === url && row.label.includes(title), (fr, en) => {
        const html = ctx.read(url);
        canonical(html, url);
        const model = fr.model;
        check(model && /^[A-Za-z0-9. -]+$/.test(model), "Invalid model");
        const selector = 'table[aria-label="' + model + ' best result per benchmark"] td[data-effort-column="v' + version + '_Semi_Private"]';
        const raw = one(texts(html, selector), title);
        check(raw.endsWith("%"), "Unexpected ARC unit");
        const value = score(raw.slice(0, -1));
        check(fr.valueInput === value && en.valueInput === value, "Conflicting ARC score");
        return { name: [model, model], value, sources: [url] };
      });
    },
  };
}

const blended: Connector = {
  dataset: "prix-intelligence-ia", metric: "models.blended_usd",
  label: ["Coût 3:1 et indice AA", "3:1 cost and AA Index"],
  unit: ["USD / 1 M tokens", "USD / 1M tokens"], precision: 4,
  description: [
    "Trois tokens en entrée hors cache pour un en sortie, au tarif court du fournisseur. DeepSeek en heures creuses. Indice AA v5.1.1 en points.",
    "Three uncached input tokens per output token at each provider’s short-context rate. Off-peak for DeepSeek. AA Index v5.1.1 in points.",
  ],
  extract(ctx) {
    const prices = new Map<string, ReturnType<typeof apiPrices>>();
    return linked(ctx, row => row.kind === "pareto", (fr, en) => {
      check("intelligenceUrl" in fr && "intelligenceUrl" in en && fr.model && fr.intelligenceUrl === en.intelligenceUrl, "Missing model reference");
      const aa = analysis(ctx.read(fr.intelligenceUrl), fr.intelligenceUrl, fr.model);
      const tariff = ctx.read(fr.url);
      if (!prices.has(fr.url)) prices.set(fr.url, apiPrices(fr.url, tariff));
      // The provider exposes a moving API alias. Never pair a new release with the old score.
      if (fr.model.startsWith("DeepSeek ")) {
        const prefix = fr.model.replaceAll(" ", "-") + "-";
        const version = one(texts(tariff, "table td").filter(cell => cell.startsWith(prefix)), "DeepSeek version");
        check(version.replaceAll("-", " ") === aa.name, "Conflicting DeepSeek version");
      }
      const pair = prices.get(fr.url)!.get(fr.model);
      check(pair, "Missing official price");
      const [input, output] = pair;
      const value = Number(((3 * input + output) / 4).toFixed(8));
      for (const row of [fr, en]) {
        check(row.intelligenceIndexName === indexName && row.intelligenceConfig === aa.effort && row.intelligenceIndex === aa.index, "Conflicting index");
        check(row.priceUrl === row.url && row.valueInput === input && row.valueOutput === output, "Conflicting official price");
        check(row.blendedFormula === "(3 x input + output) / 4" && row.blendedPrice === value, "Conflicting blended cost");
      }
      const name = aa.configured + " · " + aa.index + " pts";
      return { name: [name, name], value, sources: [fr.url, fr.intelligenceUrl] };
    });
  },
};

const openIndex: Connector = {
  dataset: openWeight, metric: "models.open_index",
  label: ["Indice AA v5.1.1", "AA Index v5.1.1"], unit: ["points", "points"], precision: 0,
  description: [
    "Indice d’Artificial Analysis par configuration des modèles à poids ouverts.",
    "Artificial Analysis Intelligence Index by configuration for open-weight models.",
  ],
  extract(ctx) {
    return linked(ctx, row => row.kind === "index", (fr, en) => {
      check(fr.model, "Missing model");
      const html = ctx.read(fr.url);
      const aa = analysis(html, fr.url, fr.model);
      check(aa.paragraphs.some(p => p.startsWith("Yes, " + aa.name + " is open weights.")), "Expected open weights");
      check(aa.index === fr.valueInput && aa.index === en.valueInput, "Conflicting open model score");
      // A throughput discrepancy must be reported separately from the independently measured index.
      const speed = texts(html, 'div[aria-labelledby="performance-title"]').flatMap(text =>
        Array.from(text.matchAll(/Output speed (\d+(?:\.\d+)?) tok\/s/g), m => Number(m[1])));
      if (speed.length !== 1 || speed[0] !== fr.valueOutput || speed[0] !== en.valueOutput) {
        ctx.hold(fr.id + ".speed", "Missing or conflicting output speed (tok/s)");
      }
      return { name: [aa.configured, aa.configured], value: aa.index, sources: [fr.url] };
    });
  },
};

// Units belong to the capture. A T in a model card means 1,000 billions.
function parameters(url: string, model: string, html: string) {
  function pair(text: string, pattern: RegExp, multiplier = 1, reversed = false) {
    const [, first, second] = one([...text.matchAll(pattern)], "model size");
    const total = Number(reversed ? second : first) * multiplier;
    const active = Number(reversed ? first : second);
    check(Number.isFinite(total) && total >= active && active > 0, "Invalid parameter counts");
    return { total, active };
  }

  if (url === "https://huggingface.co/moonshotai/Kimi-K3.1-Pro/raw/main/README.md") {
    check(model === "Kimi K3.1 Pro" && html.includes('license_name: "kimi-k3.1-pro"'), "Wrong model card");
    return pair(texts(html, "td").join(" "), /Total Parameters ([\d.]+)T Activated Parameters ([\d.]+)B /g, 1000);
  }
  canonical(html, url);
  const paragraphs = texts(html, "p");
  if (modelUrl.test(url)) {
    const name = aliases.get(model) ?? model;
    check(paragraphs.some(p => p.startsWith("Yes, " + name + " is open weights.")), "Expected open weights");
    const description = one(paragraphs.filter(p => p.startsWith(name + " has ") && p.includes(" parameters (")), "model size FAQ");
    return pair(description.slice(name.length), /^ has ([\d.]+)B parameters \(([\d.]+)B active\)\.$/g);
  }
  const text = paragraphs.join(" ");
  if (url === "https://api-docs.deepseek.com/news/news260424/" && model === "DeepSeek-V4-Pro") {
    return pair(text, /DeepSeek-V4-Pro: ([\d.]+)T total \/ ([\d.]+)B active params\./g, 1000);
  }
  if (url === "https://api-docs.deepseek.com/news/news260910/" && model === "DeepSeek-V4.1-Flash") {
    check(text.includes("Introducing DeepSeek-V4.1-Flash:"), "Wrong DeepSeek release");
    // Encoder and decoder differ. The comparison uses the output token.
    return pair(text, / (\d+)B-parameter MoE\. [^\d]{1,60} \d+B active parameters for input, (\d+)B for output\./g);
  }
  if (url === "https://mistral.ai/news/mistral-large-4/" && model === "Mistral Large 4 (Le Chonk)") {
    check(text.includes("Mistral Large 4. Unofficially ML4"), "Wrong Mistral release");
    return pair(text, /ML4 is a ([\d.]+) trillion-parameter natively multimodal model with ([\d.]+) billion active parameters\./g, 1000);
  }
  if (url === "https://mistral.ai/news/mistral-5/") {
    if (model === "Mistral 5 Nano") return pair(text, /Mistral 5 Nano delivers [^.]{1,160} at (\d+)B parameters \((\d+)B active\)/g);
    if (model === "Mistral 5 Flash") return pair(text, /Mistral 5 Flash is [^.]{1,180} size of (\d+)B \((\d+)B active\)/g);
  }
  if (url === "https://ai.meta.com/blog/llama-4-multimodal-intelligence/" && model === "Llama 4 Maverick") {
    return pair(text, /Llama 4 Maverick models have (\d+)B active parameters and (\d+)B total parameters\./g, 1, true);
  }
  if (url === "https://openai.com/index/introducing-gpt-oss/" && model === "gpt-oss-120b") {
    return pair(texts(html, "td").join(" "), /Model Layers Total Params Active Params Per Token Total Experts Active Experts Per Token Context Length gpt-oss-120b \d+ ([\d.]+)B ([\d.]+)B /g);
  }
  throw Error("No matching single-model parameter table");
}

function size(field: "total" | "active"): Connector {
  return {
    dataset: openWeight, metric: "models." + field + "_parameters",
    label: field === "total" ? ["Paramètres totaux", "Total parameters"] : ["Paramètres actifs", "Active parameters"],
    unit: ["milliards", "billion"], precision: 1,
    description: field === "total" ? [
      "Nombre total de paramètres par modèle, en milliards.",
      "Total parameter count per model, in billions.",
    ] : [
      "Paramètres activés par token, en milliards. Valeur en sortie pour les architectures asymétriques.",
      "Active parameters per token, in billions. Output value for asymmetric architectures.",
    ],
    extract(ctx) {
      return linked(ctx, row => row.kind === "params", (fr, en) => {
        check(fr.model, "Missing model");
        const value = parameters(fr.url, fr.model, ctx.read(fr.url))[field];
        const expected = field === "total" ? "valueInput" : "valueOutput";
        check(value === fr[expected] && value === en[expected], "Conflicting parameter count");
        return { name: [fr.model, fr.model], value, sources: [fr.url] };
      });
    },
  };
}

export const connectors: Connector[] = [
  aaMetric("benchmarks.aa_index"),
  aaMetric("benchmarks.hle_diamond", "HLE-Diamond"),
  aaMetric("benchmarks.terminal_bench", "Terminal-Bench 4.1"),
  aaMetric("benchmarks.frontier_code", "FrontierCode-AA 2.0"),
  arc(2), arc(3), blended, size("total"), size("active"), openIndex,
];
