import type { Connector, Context, Duo, Fact } from "./connector";
import { check, claude, compact, elements, only, tables, usd } from "./market";
import { claudePlan, extractPrices, type Price } from "./pricing";
import { codingSubscriptions } from "./subscriptions";

const aws = "https://aws.amazon.com/q/developer/pricing/";
const devin = "https://devin.ai/pricing";
const cursor = "https://cursor.com/help/account-and-billing/pricing";
const google = "https://antigravity.google/pricing/";

function canonical(html: string, url: string) {
  const href = only(elements(html, 'link[rel="canonical"]', "href"));
  check((url === cursor ? href.replace(/^https:\/\/web\.archive\.org\/web\/\d{14}\//, "") : href) === url);
}

function amazonPro(html: string) {
  canonical(html, aws);
  check(compact(only(elements(html, "h1"))) === "Amazon Q Developer pricing");
  const header = only(tables(html).map(t => t[0]).filter(r =>
    r?.length === 3 && r[1] === "Free Tier: Advanced capabilities at zero cost"));
  const match = /^Pro Tier: Expanded limits (\$[\d.]+)\/mo\. per user$/.exec(header[2]);
  check(match);
  return usd(match[1]);
}

function devinTeams(html: string) {
  canonical(html, devin);
  const card = only(elements(html, "div.px-4.pt-5.pb-4").map(compact).filter(s => s.startsWith("Teams ")));
  const match = /^Teams (\$[\d.]+)\/month Start$/.exec(card);
  check(match);
  return usd(match[1]);
}

function xPlan(html: string, tier: "Plus" | "Teams") {
  canonical(html, cursor);
  const copy = elements(html, "main p").map(compact);
  check(copy.some(s => s.startsWith("Cursor is part of The X Subscription ")));
  check(copy.some(s => s.endsWith("Prices exclude tax.")));
  // Cursor renders the same table twice. Both copies must agree, excluding legacy plans.
  const plans = tables(html, "main table").filter(t => t[0]?.join("|") === "Plan|Price|Included usage");
  check(plans.length > 0 && plans.every(t => JSON.stringify(t) === JSON.stringify(plans[0])));
  const row = only(plans[0].filter(r => r[0] === tier));
  check(row.length === 3);
  const pattern = tier === "Plus" ? /^(\$[\d.]+)\/mo$/ : /^(\$[\d.]+), \$[\d.]+, or \$[\d.]+ per seat\/mo$/;
  const match = pattern.exec(row[1]);
  check(match);
  return usd(match[1]);
}

function individual(html: string) {
  canonical(html, google);
  const title = compact(only(elements(html, '.pricing-card[data-plan-id="free"] h2')));
  // Require a literal monthly zero, never infer it from the word "free".
  const match = /^For individuals \$(0)\/month$/.exec(title);
  check(match);
  return Number(match[1]);
}

function geminiTeam(html: string) {
  canonical(html, google);
  const card = only(elements(html, ".ws-v2-card__top").map(compact).filter(s => s.includes("Gemini Team plans ")));
  const match = /Gemini Team plans Get your team started with Antigravity Starting at (\$[\d.]+) USD Per seat per month billed annually\./.exec(card);
  check(match && card.includes("Get Team Standard"));
  return usd(match[1]);
}

const plans: Price[] = [
  { id: "coding-02", model: "Claude Max", url: claude, kind: "abonnement", parse: h => claudePlan(h, "Max", "max_5x_monthly") },
  { id: "coding-03", model: "Claude Ultra", url: claude, kind: "abonnement", parse: h => claudePlan(h, "Ultra", "max_20x_monthly") },
  { id: "coding-11", model: "Amazon Q Developer Pro", url: aws, kind: "coding", parse: amazonPro },
  { id: "coding-18", model: "Devin Teams", url: devin, kind: "entreprise", parse: devinTeams },
  { id: "coding-36", model: ["The X Subscription (Grok Build inclus)", "The X Subscription (includes Grok Build)"],
    url: cursor, kind: "abonnement", parse: h => xPlan(h, "Plus") },
  { id: "coding-38", model: "Google Antigravity", url: google, kind: "coding", parse: individual },
];
const seats: Price[] = [
  { id: "coding-14", model: ["Claude Team, siège Standard", "Claude Team, Standard seat"],
    url: claude, kind: "entreprise", parse: h => claudePlan(h, "Team", "team_annual_per_seat") },
  { id: "coding-37", model: ["The X Subscription, siège Teams", "The X Subscription, Teams seat"],
    url: cursor, kind: "entreprise", parse: h => xPlan(h, "Teams") },
  { id: "coding-39", model: ["Google Antigravity, siège Gemini Team", "Google Antigravity, Gemini Team seat"],
    url: google, kind: "entreprise", parse: geminiTeam },
];

function measure(metric: string, prices: Price[], label: Duo, unit: Duo, description: Duo): Connector {
  return {
    dataset: "coding-agents", metric, label, unit, description, precision: 2,
    extract: ctx => extractPrices(ctx, prices, unit[0]),
  };
}

const swebench = "https://www.swebench.com/";
const benchmarks = [
  {
    id: "coding-27", split: "Verified", entry: "Claude 4.5 Opus (high)", model: "Claude 4.5 Opus",
    labels: {
      fr: "Part des tâches résolues sur SWE-bench Verified, vue Bash only, par Claude 4.5 Opus avec mini-SWE-agent",
      en: "Share of tasks resolved on SWE-bench Verified, Bash only view, by Claude 4.5 Opus with mini-SWE-agent",
    },
  },
  {
    id: "coding-28", split: "Multilingual", entry: "Gemini 3 Flash", model: "Gemini 3 Flash",
    labels: {
      fr: "Part des tâches résolues sur SWE-bench Multilingual par Gemini 3 Flash avec mini-SWE-agent, rang 1",
      en: "Share of tasks resolved on SWE-bench Multilingual by Gemini 3 Flash with mini-SWE-agent, rank 1",
    },
  },
];

type Leaderboard = {
  name: string;
  results: { name: string; agent: string; model_display: string; resolved: number }[];
};

function swebenchScores(ctx: Context) {
  let boards: Leaderboard[];
  try {
    const html = ctx.read(swebench);
    boards = JSON.parse(only(elements(html, 'script#leaderboard-data[type="application/json"]')));
    check(Array.isArray(boards));
  } catch {
    for (const { id } of benchmarks) ctx.hold(id, "MISSING_OR_CHANGED_TABLE");
    return [];
  }

  const facts: Fact[] = [];
  for (const { id, split, entry, model, labels } of benchmarks) {
    let value: number;
    try {
      const board = only(boards.filter(b => b.name === split));
      const result = only(board.results.filter(r => r.name === entry));
      // The Verified Bash only view uses mini-SWE-agent within the full board.
      check(result.agent === "mini-SWE-agent" && result.model_display === model);
      check(Number.isFinite(result.resolved) && result.resolved >= 0 && result.resolved <= 100);
      value = Math.round(result.resolved * 10) / 10;
    } catch {
      ctx.hold(id, "MISSING_OR_CHANGED_TABLE");
      continue;
    }

    const name = model + " + mini-SWE-agent";
    const matches = (["fr", "en"] as const).every(locale => {
      const rows = ctx.rows[locale].filter(r => r.id === id);
      const row = rows[0];
      return rows.length === 1 && row.model === name && row.kind === "benchmark" &&
        row.url === swebench && row.unit === "% résolu" && row.valueInput === value && row.valueOutput === null &&
        row.label === labels[locale];
    });
    if (!matches) ctx.hold(id, "EDITORIAL_MISMATCH");
    else facts.push({ key: id, name: [name, name], value, related: [id], sources: [swebench] });
  }
  return facts;
}

export const connectors: Connector[] = [
  {
    dataset: "coding-agents", metric: "coding.swebench_pct", precision: 1,
    label: ["Tâches SWE-bench résolues", "SWE-bench tasks resolved"], unit: ["%", "%"],
    description: ["Part des tâches résolues par mini-SWE-agent sur Verified (Bash only) ou Multilingual.",
      "Share of tasks resolved by mini-SWE-agent on Verified (Bash only) or Multilingual."],
    extract: swebenchScores,
  },
  {
    dataset: "coding-agents", metric: "coding.subscription", valueType: "localized_money",
    label: ["Abonnement mensuel (EUR TTC)", "Monthly subscription (ChatGPT, USD)"], unit: ["/ mois", "/ month"], precision: 2,
    description: ["Tarif mensuel du premier palier avec Codex.", "Monthly entry price including Codex."],
    extract: codingSubscriptions,
  },
  measure("coding.subscription_usd", plans, ["Abonnement mensuel (USD)", "Monthly subscription (USD)"], ["USD / mois", "USD / month"],
    ["Amazon Q par utilisateur, Devin Teams par équipe et offre Plus pour X.", "Amazon Q per user, Devin Teams per team and the Plus plan for X."]),
  measure("coding.seat_usd", seats, ["Prix mensuel par siège (USD)", "Monthly seat price (USD)"], ["USD / siège / mois", "USD / seat / month"],
    ["Siège Standard en annuel pour Claude et Gemini, premier palier Teams pour X.", "Annual Standard seat for Claude and Gemini, entry Teams tier for X."]),
];
