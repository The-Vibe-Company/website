import type { Connector, Duo } from "./connector";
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

export const connectors: Connector[] = [
  {
    dataset: "coding-agents", metric: "coding.subscription", valueType: "localized_money",
    label: ["Abonnement ChatGPT", "ChatGPT subscription"], unit: ["/ mois", "/ month"], precision: 2,
    description: ["Tarif mensuel du premier palier avec Codex.", "Monthly entry price including Codex."],
    extract: codingSubscriptions,
  },
  measure("coding.subscription_usd", plans, ["Abonnement mensuel", "Monthly subscription"], ["USD / mois", "USD / month"],
    ["Amazon Q par utilisateur, Devin Teams par équipe et offre Plus pour X.", "Amazon Q per user, Devin Teams per team and the Plus plan for X."]),
  measure("coding.seat_usd", seats, ["Prix mensuel par siège", "Monthly seat price"], ["USD / siège / mois", "USD / seat / month"],
    ["Siège Standard en annuel pour Claude et Gemini, premier palier Teams pour X.", "Annual Standard seat for Claude and Gemini, entry Teams tier for X."]),
];
