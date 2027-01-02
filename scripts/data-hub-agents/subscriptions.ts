import type { Connector, Context, Duo, Fact } from "./connector";

const chat = "https://chatgpt.com/fr-FR/pricing/";
const help = "https://help.openai.com/fr-fr/articles/9793128-about-chatgpt-pro-tiers";
const business = "https://openai.com/fr-FR/business/pricing/";
// From France the English ChatGPT pages serve euros too. The Codex pricing
// link now redirects here and lists the same subscriptions in dollars.
const codex = "https://learn.chatgpt.com/docs/pricing";
const developer = "https://developers.openai.com/codex/pricing";
const google = "https://gemini.google/subscriptions/";
const us = "https://gemini.google/us/subscriptions/?hl=en";
const mistral = "https://mistral.ai/pricing/";
const perplexity = "https://www.perplexity.ai/pro";

function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Unexpected subscription card");
}

function only<T>(items: T[]) {
  check(items.length === 1);
  return items[0];
}

function elements(html: string, selector: string, attr?: string) {
  const values: string[] = [];
  new HTMLRewriter().on(selector, {
    element(el) { values.push(attr ? el.getAttribute(attr) ?? "" : ""); },
    text(chunk) {
      if (!attr) values[values.length - 1] += chunk.text + (chunk.lastInTextNode ? " " : "");
    },
  }).transform(html);
  return values.map(s => s.replaceAll("&nbsp;", " ").replace(/\s+/g, " ").trim());
}

export function subscriptionCapture(url: string) {
  if ([chat, help, google, mistral].includes(url))
    return { requireCountry: "FR", requireCurrency: "EUR" } as const;
  return {};
}

function page(ctx: Context, url: string) {
  const html = ctx.read(url, subscriptionCapture(url).requireCountry);
  const href = only(elements(html, 'link[rel="canonical"]', "href"));
  check((url === developer ? href.replace(/^https:\/\/web\.archive\.org\/web\/\d{14}\//, "") : href) === url);
  // Business is a switchable Codex tab and the French seat section is
  // delivered inside a React streaming segment.
  const hidden = url === business ? "[hidden]:not([id^='S:'])"
    : url === codex || url === developer ? "[hidden]:not([data-value='business-enterprise'])" : "[hidden]";
  return new HTMLRewriter().on("script, style, template, noscript, .hidden, [aria-hidden=true], " + hidden, {
    element(el) { el.remove(); },
  }).transform(html);
}

function amount(text: string, pattern: RegExp) {
  const match = only([...text.matchAll(pattern)]);
  const price = Number(match[1].replace(",", "."));
  check(price > 0 && Number.isFinite(price));
  return price;
}

function googlePrice(html: string, plan: string, fr: boolean) {
  const card = only(elements(html, '[class^="_card_"]').filter(s =>
    s.replace(/^Includes Gemini \w+ /, "").startsWith("Google AI " + plan + " ")));
  // Ultra also lists 20x. Read only the first (5x) offer.
  if (plan === "Ultra") check(fr ? card.includes("cinq fois") : (card.includes("5x 20x") ||
    /5x higher usage limits vs\. AI Pro .*20x higher usage limits vs\. AI Pro/.test(card)));
  return amount(card, fr ? /^[^€$]{1,220}€ (\d+,\d\d) EUR\s*\/\s*mois\b/g
    : /^[^€$]{1,220}\$(\d+\.\d\d)\s*(?:per|\/)\s*month\b/g);
}

function mistralPrices(html: string, plan: string) {
  const index = ["Free", "Pro", "Max", "Team"].indexOf(plan);
  const selector = 'mistral-block-card-plan[data-index="' + index + '"]';
  const card = only(elements(html, selector));
  check(card.replace(/^Popular /, "").startsWith(plan + " "));
  check(card.includes(plan === "Team" ? "€ /user/mo Including taxes" : "€ /mo Including taxes"));
  const price = only(elements(html, selector +
    ' mistral-atom-text-price[data-currency="eur"][data-taxemention="true"][data-multiplier="1"]', "data-prices"));
  // The rendered French total includes VAT. Both untaxed base amounts are
  // supplied by the vendor, so no division by a tax rate or FX conversion.
  const { priceEur, priceUsd } = JSON.parse(price.replaceAll("&quot;", '"'));
  check([priceEur, priceUsd].every(n => Number.isFinite(n) && n > 0));
  return [priceEur, priceUsd];
}

type Offer = { prices: number[]; figures?: Duo };

function openAIPrices(ctx: Context, url: string, plan: string, codingSource?: string): Offer {
  const html = page(ctx, url);
  const cards = elements(page(ctx, codingSource ?? codex), "div.not-prose.rounded-xl");
  const card = only(cards.filter(s => s.startsWith(plan + " ")));
  if (url === business) {
    const seat = only(elements(html, "section").filter(s => s.startsWith("Licence Standard ")));
    check(card.includes("billed annually"));
    const prices = [amount(seat, /^Licence Standard (\d+) € \/ mois [^€]+ \1 €\/mois avec facturation annuelle/g),
      amount(card, /\$(\d+) \/ user \/ month\* Get Business/g)];
    if (!codingSource) return { prices };
    const eurMonthly = amount(seat, /avec facturation annuelle\. (\d+) €\/mois avec facturation mensuelle\./g);
    const usdMonthly = amount(card, /billed annually\. \$(\d+) per user per month when billed monthly\./g);
    return { prices, figures: [
      `${prices[0]} € par utilisateur et par mois en annuel, ${eurMonthly} € en mensuel`,
      `$${prices[1]} per user per month billed annually, $${usdMonthly} billed monthly`,
    ] };
  }
  if (plan === "Free") {
    const fr = only([...only(elements(html, "body")).matchAll(/\bFree [^€$]{1,70} (0) € \/ mois Commencer gratuitement/g)]);
    const en = only([...card.matchAll(/\$(0) \/month Get Free\b/g)]);
    return { prices: [Number(fr[1]), Number(en[1])] };
  }
  const usd = amount(card, new RegExp("\\$(\\d+) /month Get " + plan + "\\b", "g"));
  if (url === help) {
    const rows = elements(html, "article tr");
    check(rows[0].startsWith("Forfait Tarif mensuel ( EUR )"));
    const tier = (name: string) => amount(only(rows.filter(s => s.startsWith(name + " "))), /^Pro \d+ (\d+) €/g);
    const prices = [tier("Pro 100"), usd];
    if (!codingSource) return { prices };
    const tiers = only([...card.matchAll(/Plans at \$(\d+), \$(\d+), or \$(\d+) USD per month\b/g)]);
    check(Number(tiers[1]) === usd);
    return { prices, figures: [
      `${prices[0]} €, ${tier("Pro 200")} € ou ${tier("Pro 500")} € TTC par mois`,
      `$${tiers[1]}, $${tiers[2]}, or $${tiers[3]} per month`,
    ] };
  }
  const price = new RegExp("\\b" + plan + " [^€$]{1,70} (\\d+) € / mois Passer à " + plan + "\\b", "g");
  return { prices: [amount(only(elements(html, "body")), price), usd] };
}

// As for prix-23, the developer link advertises only the starting price.
// The Learn card supplies all three USD tiers for the same Pro plan.
const codingPlans = [
  { id: "coding-40", plan: "Free", url: chat, source: codex },
  { id: "coding-41", plan: "Go", url: chat, source: codex, tax: "ttc" },
  { id: "coding-04", plan: "Plus", url: chat, source: developer, tax: "ttc" },
  { id: "coding-05", plan: "Pro", url: help, source: codex, tax: "ttc" },
  { id: "coding-15", plan: "Business", url: business, source: developer },
] as const;

export function codingSubscriptions(ctx: Context) {
  const facts: Fact[] = [];
  for (const offer of codingPlans) {
    const { id, plan, url, source } = offer;
    const name: Duo = [`ChatGPT ${plan} (Codex inclus)`, `ChatGPT ${plan} (includes Codex)`];
    const seat = url === business;
    const enLink = url === help ? developer + "/" : source;
    let result: Offer;
    try {
      result = openAIPrices(ctx, url, plan, source);
    } catch {
      ctx.hold(id, "MISSING_OR_CHANGED_PLAN");
      continue;
    }
    const figures = result.figures ?? [
      `${result.prices[0]} €${"tax" in offer ? " TTC" : ""} par mois`,
      `$${result.prices[1]} per month`,
    ];
    const matches = (["fr", "en"] as const).every((locale, i) => {
      const rows = ctx.rows[locale].filter(row => row.id === id);
      const row = rows[0];
      return rows.length === 1 && row.model === name[i] && row.kind === (seat ? "entreprise" : "abonnement") &&
        row.url === (i ? enLink : url) && row.unit === (i ? "USD" : "EUR") + (seat ? " / utilisateur / mois" : " / mois") &&
        row.valueInput === result.prices[i] && row.valueOutput === null &&
        row.figure === figures[i];
    });
    if (!matches) {
      ctx.hold(id, "EDITORIAL_MISMATCH");
      continue;
    }
    // studies.csv explicitly records TTC only for Go, Plus and Pro.
    if (!("tax" in offer)) {
      ctx.hold(id, "UNSPECIFIED_FR_TAX");
      continue;
    }
    facts.push({ key: id, related: [id], name, sources: [url, source], value: {
      fr: { currency: "EUR", tax: offer.tax, value: result.prices[0] },
      en: { currency: "USD", value: result.prices[1] },
    } });
  }
  return facts;
}

function proAnnual(html: string) {
  const card = only(elements(html, "div.relative.w-full.rounded-xl.p-6").filter(s => s.endsWith("Obtenir Pro")));
  return amount(card, / (\d+) \$US \/mois ou équivalent, en cas de facturation annuelle/g);
}

type Plan = { id: string; plan: string; url: string; names?: Duo };
const personal: Plan[] = [
  { id: "prix-21", plan: "Go", url: chat },
  { id: "prix-22", plan: "Plus", url: chat },
  { id: "prix-23", plan: "Pro", url: help },
  { id: "prix-27", plan: "Plus", url: google },
  { id: "prix-28", plan: "Pro", url: google },
  { id: "prix-29", plan: "Ultra", url: google },
  { id: "prix-30", plan: "Pro", url: mistral },
  { id: "prix-38", plan: "Max", url: mistral },
];
const seats: Plan[] = [
  { id: "prix-31", plan: "Business", url: business,
    names: ["ChatGPT Business (siège Standard)", "ChatGPT Business (Standard seat)"] },
  { id: "prix-34", plan: "Team", url: mistral },
];
const annual: Plan[] = [
  { id: "prix-39", plan: "Pro", url: perplexity, names: ["Perplexity Pro et Max", "Perplexity Pro and Max"] },
];

function subscriptions(ctx: Context, plans: Plan[]) {
  const facts: Fact[] = [];
  for (const { id, url, plan, names } of plans) {
    const provider = url === google ? "Google AI" : url === mistral ? "Mistral" : "ChatGPT";
    const model = provider + " " + plan;
    const name: Duo = names ?? [model, model];
    const enUrl = url === google ? us : url === mistral || url === perplexity ? url : codex;
    const sources = [...new Set([url, enUrl])];
    let prices: number[];
    try {
      if (url === google) prices = [googlePrice(page(ctx, url), plan, true), googlePrice(page(ctx, us), plan, false)];
      else if (url === mistral) prices = mistralPrices(page(ctx, url), plan);
      else if (url === perplexity) prices = Array(2).fill(proAnnual(page(ctx, url)));
      else prices = openAIPrices(ctx, url, plan).prices;
    } catch {
      ctx.hold(id, "MISSING_OR_CHANGED_PLAN");
      continue;
    }
    const enLink = url === chat ? "https://chatgpt.com/pricing/" :
      url === help ? "https://developers.openai.com/codex/pricing/" :
      url === business ? "https://openai.com/business/pricing/" : id === "prix-28" ? us : url;
    const seat = url === business ? "siège / " : plan === "Team" ? "utilisateur / " : "";
    const matches = (["fr", "en"] as const).every((locale, i) => {
      const rows = ctx.rows[locale].filter(row => row.id === id);
      const currency = i || url === perplexity ? "USD" : "EUR";
      return rows.length === 1 && rows[0].model === name[i] &&
        rows[0].kind === (seat ? "business" : "subscription") &&
        rows[0].url.replace(/\/$/, "") === (i ? enLink : url).replace(/\/$/, "") &&
        rows[0].unit === currency + " / " + seat + "mois" &&
        rows[0].valueInput === prices[i] && rows[0].valueOutput === null;
    });
    if (!matches) {
      ctx.hold(id, "EDITORIAL_MISMATCH");
      continue;
    }
    // The Standard seat has no published tax basis. #516 requires one.
    if (url === business) {
      ctx.hold(id, "UNSPECIFIED_FR_TAX");
      continue;
    }
    facts.push({
      key: id, related: [id], sources,
      name: url === perplexity ? ["Perplexity Pro", "Perplexity Pro"] : name,
      value: url === perplexity ? prices[0] : {
        fr: { currency: "EUR", tax: url === mistral ? "ht" : "ttc", value: prices[0] },
        en: { currency: "USD", value: prices[1] },
      },
    });
  }
  return facts;
}

export const connectors: Connector[] = [
  {
    dataset: "prix-modeles-ia", metric: "pricing.subscription", valueType: "localized_money",
    label: ["Abonnement individuel", "Individual subscription"], unit: ["/ mois", "/ month"], precision: 2,
    description: ["Tarif mensuel du premier palier de chaque offre.", "Monthly price for each plan’s entry tier."],
    extract: ctx => subscriptions(ctx, personal),
  },
  {
    dataset: "prix-modeles-ia", metric: "pricing.seat", valueType: "localized_money",
    label: ["Abonnement par siège", "Seat subscription"], unit: ["/ siège / mois", "/ seat / month"], precision: 2,
    description: ["Prix mensuel par utilisateur.", "Monthly price per user."],
    extract: ctx => subscriptions(ctx, seats),
  },
  {
    dataset: "prix-modeles-ia", metric: "pricing.annual_monthly_usd",
    label: ["Abonnement annuel", "Annual subscription"], unit: ["USD / mois", "USD / month"], precision: 2,
    description: ["Équivalent mensuel en facturation annuelle.", "Monthly equivalent billed annually."],
    extract: ctx => subscriptions(ctx, annual),
  },
];
