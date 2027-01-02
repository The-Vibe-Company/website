import type { Proof } from "../../src/lib/observations";
import { archive } from "./connector";
import { anthropic, claude, compact, copilot, elements, only, openAI, openAIRows, tables, usd } from "./market";
import captures from "./prix-modeles-ia-captures.json";

// These rates appear in prose fields that the pricing charts also read.
export function replayPricingNotes(publishedProofs: Record<string, Proof>) {
  const proofs: Record<string, Proof> = { ...publishedProofs, ...captures };
  function body(url: string) {
    if (!Object.hasOwn(proofs, url)) throw Error("Missing pricing capture for " + url);
    return archive(url, proofs[url]).body;
  }
  const openAIPage = body(openAI);
  const openAIRates = openAIRows(openAIPage, "standard");
  const threshold = only(elements(openAIPage, "p").map(compact).flatMap(p =>
    [...p.matchAll(/use Short for requests with up to ([\d,]+) input tokens/g)]))[1];
  function longRates(model: string) {
    const row = only(openAIRates.filter(([name]) => name === model));
    return row.slice(1, 3).map(cell => usd(only([...cell.matchAll(/^Short \$[\d.]+ Long (\$[\d.]+)$/g)])[1]));
  }

  const claudeRates = only(tables(body(anthropic), "table.docs-table").filter(table =>
    table[1]?.join("|") === "Name|Input|Output|5m writes|1h writes|Hits and refreshes"));
  const opus = only(claudeRates.filter(([model]) => model.startsWith("Claude Opus 5.6 ")));
  const haiku = only(claudeRates.filter(([input]) => /^\$[\d.]+ \/ MTok for prompts over 100,000 tokens$/.test(input)));
  const perMTok = (cell: string) => usd(cell.split(" / MTok")[0]);

  const deepSeek = only(tables(body("https://api-docs.deepseek.com/quick_start/pricing")).filter(table =>
    table[0]?.join("|") === "MODEL|deepseek-flash (1)|deepseek-v4-pro"));
  function peak(metric: string) {
    const index = deepSeek.findIndex(([name, period]) => name === metric && period === "OFF-PEAK");
    const [period, flash, pro] = deepSeek[index + 1];
    if (index < 0 || period !== "PEAK") throw Error("Missing DeepSeek peak prices");
    return [usd(flash), usd(pro)];
  }
  const [peakFlashIn, peakProIn] = peak("1M INPUT TOKENS (CACHE MISS)");
  const [peakFlashOut, peakProOut] = peak("1M OUTPUT TOKENS");

  const kimi = JSON.parse(only(elements(body("https://platform.moonshot.ai/docs/pricing/chat"),
    'template[data-mint="manifest"]')));
  const source: string = kimi.page.mdx.mdxSource.compiledSource;
  function kimiCache(model: string) {
    const row = only(source.split("children:`" + model + "`}),").slice(1).filter(s => s.startsWith("`$")));
    return usd(only([...row.matchAll(/^`\$[\d.]+ \/ MTok`,`\$[\d.]+ \/ MTok`,`(\$[\d.]+) \/ MTok`/g)])[1]);
  }

  const claudeTeam = only(elements(body(claude), 'div[class*="__card "]').map(compact)
    .filter(s => s.startsWith("Team ")));
  const [, claudeAnnual, claudeMonthly] = only([...claudeTeam.matchAll(
    /Premium seat 5x more usage than standard seats\* (\$[\d.]+) Per seat \/ month if billed annually\. (\$[\d.]+) if billed monthly\./g)]);
  const team = [usd(claudeAnnual), usd(claudeMonthly)];
  const businessFr = only(elements(body("https://openai.com/fr-FR/business/pricing/"), "section")
    .map(compact).filter(s => s.startsWith("Licence Premium ")));
  const [, annualFr, monthlyFr] = only([...businessFr.matchAll(
    /^Licence Premium \d+ € \/ mois [^€]+ (\d+) €\/mois avec facturation annuelle\. (\d+) €\/mois avec facturation mensuelle\./g)]);
  const businessEn = elements(body("https://help.openai.com/en/articles/8792828-chatgpt-business-overview"), "p")
    .map(compact).join("\n");
  const [, annualEn, monthlyEn] = only([...businessEn.matchAll(
    /Premium seats cost (\$[\d.]+) per user per month when billed annually, or (\$[\d.]+) per user per month when billed monthly\./g)]);

  const credits = elements(body(copilot), "li").map(compact);
  function monthlyCredits(plan: string) {
    const text = only(credits.filter(s => s.endsWith(" monthly total credits for " + plan)));
    return usd(text.split(" ")[0]);
  }

  const grok = elements(body("https://docs.grok.com/developers/models/grok-5-beta"), "dl > div").map(compact);
  function grokRate(direction: string, suffix: string, index: number) {
    const rows = grok.filter(s => s.startsWith(direction + " List price ") && s.endsWith(suffix));
    const [, list, beta] = only([...rows[index].matchAll(/List price (\$[\d.]+), beta price (\$[\d.]+)/g)]);
    return [usd(list), usd(beta)];
  }
  const listPrices = [grokRate("Input", "/ 1M tokens", 0)[0], grokRate("Output", "/ 1M tokens", 0)[0]];
  const [longListIn, longBetaIn] = grokRate("Input", "/ 1M", 1);
  const [longListOut, longBetaOut] = grokRate("Output", "/ 1M", 1);

  return {
    listPrices,
    thresholds: new Map([
      ["prix-01", Number(threshold.replaceAll(",", ""))],
      ["prix-12", Number(/over ([\d,]+) tokens/.exec(haiku[0])![1].replaceAll(",", ""))],
    ]),
    business: { fr: [Number(annualFr), Number(monthlyFr)], en: [usd(annualEn), usd(monthlyEn)] },
    shared: new Map<string, number[]>([
      ["prix-01", longRates("gpt-6.3-astra")],
      ["prix-02", longRates("gpt-6.2-sol")],
      ["prix-03", [perMTok(opus[3]), perMTok(opus[5])]],
      ["prix-08", [kimiCache("kimi-k3.1-pro")]],
      ["prix-12", [perMTok(haiku[0]), perMTok(haiku[1])]],
      ["prix-15", [peakProIn, peakProOut]],
      ["prix-16", [peakFlashIn, peakFlashOut]],
      ["prix-17", [kimiCache("kimi-k3.2-flash")]],
      ["prix-32", team],
      ["prix-35", [monthlyCredits("Pro")]],
      ["prix-36", [monthlyCredits("Pro+")]],
      ["prix-37", [monthlyCredits("Max")]],
      ["prix-43", [...listPrices, longBetaIn, longBetaOut, longListIn, longListOut, grokRate("Cached input", "/ 1M", 0)[1]]],
    ]),
  };
}
