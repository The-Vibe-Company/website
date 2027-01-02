import { readFileSync } from "node:fs";
import type { Group } from "../../src/lib/observation-store";
import { archive } from "./connector";
import { compact, elements, only, tables } from "./market";

// Charts also read secondary tiers, credits and comparison counts from localized text.
// Use the publication pins and the passages verified by replayCitationRules.
export function replayCodingCharts(groups: Group[]) {
  const facts = groups.flatMap(group => [...group.rows.values()]);
  function body(id: string, host?: string) {
    const fact = only(facts.filter(f => f.related?.includes(id)));
    const url = only(fact.sources.filter(url => !host || new URL(url).hostname === host));
    const pin = fact.evidence[url];
    if (!pin) throw Error(id + ": missing archive pin");
    return archive(url, pin).body;
  }
  function numbers(text: string, pattern: RegExp) {
    const match = only([...text.matchAll(pattern)]);
    return match.slice(1).map(Number);
  }
  const text = (id: string) => compact(only(elements(body(id), "body")));
  const claude = (id: string, plan: string) => only(elements(body(id), 'div[class*="__card "]').map(compact).filter(s => s.startsWith(plan + " ")));
  const team = claude("coding-14", "Team");
  const google = text("coding-38");
  const cursor = tables(body("coding-36"), "main table")[0];
  const plan = (name: string) => only(cursor.filter(row => row[0] === name))[1];
  const fr = elements(body("coding-05", "help.openai.com"), "article tr").map(compact);
  const en = elements(body("coding-05", "learn.chatgpt.com"), "div.not-prose.rounded-xl").map(compact);
  const tiers = {
    fr: ["200", "500"].map(name => numbers(only(fr.filter(s => s.startsWith("Pro " + name + " "))), /^Pro \d+ (\d+) €/g)[0]),
    en: numbers(only(en.filter(s => s.startsWith("Pro "))), /Plans at \$\d+, \$(\d+), or \$(\d+) USD per month/g),
  };
  const extra = new Map<string, number[]>([
    ["coding-01", numbers(text("coding-01"), /billed up front\)\. \$(\d+) if billed monthly/g)],
    ["coding-14", numbers(team, /Standard seat [^$]+\$\d+ Per seat \/ month if billed annually\. \$(\d+) if billed monthly/g)],
    ["coding-18", numbers(text("coding-18"), /Shared on-demand credits for up to (\d+) members Start with Teams/g)],
    ["coding-36", ["Premium", "Super", "Ultra"].map(name => numbers(plan(name), /^\$(\d+)\/mo$/g)[0])],
    ["coding-37", numbers(plan("Teams"), /^\$\d+, \$(\d+), or \$(\d+) per seat\/mo$/g)],
    ["coding-38", [...numbers(google, /Google AI Pro \$([\d.]+) \/month/g), ...numbers(google, /Google AI Ultra From \$([\d.]+) \/month/g)]],
    ["coding-39", numbers(google, /Team Premium starting at \$(\d+)\./g)],
  ]);

  const credits = elements(body("coding-06"), "li").map(compact);
  const passage = (id: string) => readFileSync(import.meta.dir + "/citation-rules/coding-agents/" + id + ".txt", "utf8");
  const notes = new Map<string, number[]>([
    ["coding-02", numbers(claude("coding-02", "Max"), /\$(\d+) a month in API credits to build/g)],
    ["coding-03", numbers(claude("coding-03", "Ultra"), /\$(\d+) a month in API credits, up from/g)],
    ["coding-14", [...numbers(team, /Team For teams of (\d+) to (\d+) Get Team plan/g),
      ...numbers(team, /Premium seat [^$]+\$(\d+) Per seat \/ month if billed annually\. \$(\d+) if billed monthly/g)]],
    ["coding-32", numbers(passage("coding-32"), /up from (\d+)% in March/g)],
    ["coding-33", numbers(passage("coding-33"), /up from (\d+)% a year ago/g)],
    ["coding-35", [100 - numbers(passage("coding-35"), /Claude makes about (\d+)% of execution decisions/g)[0]]],
  ]);
  for (const [id, name] of [["coding-06", "Pro"], ["coding-07", "Pro+"], ["coding-08", "Max"]]) {
    const credit = only(credits.filter(line => line.endsWith(" monthly total credits for " + name)));
    notes.set(id, numbers(credit, /^\$(\d+) monthly/g));
  }

  type Board = { name: string; results: { name: string; agent: string; per_instance_details: Record<string, { resolved: boolean }> }[] };
  const boards: Board[] = JSON.parse(only(elements(body("coding-27"), "script#leaderboard-data")));
  for (const [id, split, name] of [["coding-27", "Verified", "Claude 4.5 Opus (high)"], ["coding-28", "Multilingual", "Gemini 3 Flash"]]) {
    const board = only(boards.filter(b => b.name === split));
    const result = only(board.results.filter(r => r.name === name && r.agent === "mini-SWE-agent"));
    const tasks = Object.values(result.per_instance_details);
    notes.set(id, [tasks.filter(t => t.resolved).length, tasks.length]);
  }
  return { extra, tiers, notes };
}
