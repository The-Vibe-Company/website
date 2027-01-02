import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { hash } from "../../../../src/lib/enterprise-series-store";
import { check, compact, elements, only, tables, usd } from "../../market";

// The browser lands on a different URL for both sources. The shared archive
// reader rejects these redirects. Require the exact pair and pin each reading.
type Pin = {
  url: string;
  finalUrl: string;
  digest: string;
  capturedAt: string;
  fixture: string;
  sha256: string;
};

export function extract(pin: Pin) {
  const dir = join("data-archive/sources", hash(pin.url));
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const capture = only([meta, ...meta.history].filter(c =>
    c.content_sha256 === pin.digest && c.captured_at === pin.capturedAt));
  check(capture.original_url === pin.url && capture.final_url === pin.finalUrl && capture.http_status === 200 &&
    capture.tool === "firecrawl-local" && capture.tool_version === "0.1.1" &&
    capture.capture_ip_country === "US" && capture.displayed_currency === "USD" &&
    /^\d{4}-\d\d-\d\d(?:-\d{3,})?\.html\.gz$/.test(capture.file));
  const body = gunzipSync(readFileSync(join(dir, capture.file)), { maxOutputLength: 32 * 1024 * 1024 });
  const bytes = readFileSync(join(import.meta.dir, pin.fixture));
  check(hash(body) === pin.digest && hash(bytes) === pin.sha256 && body.includes(bytes));
  return bytes.toString("utf8");
}

export const terminal = {
  url: "https://www.tbench.ai/leaderboard",
  finalUrl: "https://www.tbench.ai/",
  digest: "d346d602dfbaedd2d4b578c45c0b0feeafd30924a0ac2f7e0e1f0a6391d745ca",
  capturedAt: "2027-01-02T12:33:09.783000Z",
  fixture: "terminal-bench.html",
  sha256: "11685b68df007cc06e1470a6f56c9389baf681cada8ae9389be63891de4d7758",
};

const entries = [
  ["coding-23", "Copilot Fusion", "GitHub Copilot", "71.2% ± 2.9%", "https://docs.github.com/en/copilot/concepts/models/copilot-fusion"],
  ["coding-24", "Opus 5.6", "Claude Code", "70.3% ± 2.3%", "https://platform.claude.com/docs/en/models/opus-5-6/overview"],
  ["coding-25", "Sonnet 5.6", "Claude Code", "69.4% ± 2.7%", "https://platform.claude.com/docs/en/models/sonnet-5-6/overview"],
  ["coding-26", "GPT-6.3 Astra", "Codex", "68.2% ± 2.1%", "https://developers.openai.com/api/docs/models/gpt-6.3-astra"],
];

export function leaderboard(html: string) {
  check(only(elements(html, '[data-slot="select-value"]').map(compact)) === "4.1");
  check(only(elements(html, 'button[aria-pressed="true"]').map(compact)) === "TABLE");
  const [header, ...rows] = only(tables(html));
  check(header.join("|") === "RANK|MODEL|AGENT|RESOLUTION RATE|RELEASE DATE|TOKENS|COST");
  check(rows.length === entries.length);
  return entries.map(([id, entry, agent, score, href], i) => {
    const rank = i + 1;
    const row = only(rows.filter(r => r[1] === entry + " (max)" && r[2] === agent));
    check(row === rows[i] && row[0] === String(rank) && row[3] === score);
    const selector = `table tbody tr:nth-child(${rank})`;
    check(only(elements(html, selector + " td:nth-child(2) a", "href")) === href);
    // The bar carries the unrounded valueInput. The visible cell includes the uncertainty.
    const style = only(elements(html, selector + ' td:nth-child(4) div[style^="width:"]', "style"));
    const width = /^width: (\d+\.\d+)%;$/.exec(style);
    check(width);
    const model = agent === "Claude Code" ? "Claude " + entry : entry;
    const pair = model + " + " + agent;
    return {
      id, model: pair, valueInput: Number(width[1]),
      fr: {
        figure: row[3].replaceAll(".", ",").replaceAll("%", " %"),
        label: `Taux de résolution Terminal-Bench 4.1 de ${model} avec ${rank === 1 ? "l'agent " : ""}${agent}, rang ${rank}`,
      },
      en: {
        figure: row[3],
        label: `Terminal-Bench 4.1 resolution rate of ${model} with ${rank === 1 ? "the GitHub Copilot agent" : agent}, rank ${rank}`,
      },
    };
  });
}

const personal = {
  url: "https://www.jetbrains.com/store/ai/",
  finalUrl: "https://www.jetbrains.com/store/ai/?section=personal&billing=yearly",
  digest: "20e41c99f22c7ac522880339c8b39bd26924dd12640640587ab7879cd80373ca",
  capturedAt: "2027-01-02T12:33:17.133000Z",
};

export const jetbrains = [
  {
    ...personal, id: "coding-12", plan: "AI Pro", value: 100,
    fixture: "coding-12-en.html",
    sha256: "5c6af3f1c4cb5a453458d4c5f62876727088ad834cf16a2da6d93cac6f7fcbbd",
  },
  {
    ...personal, id: "coding-13", plan: "AI Ultimate", value: 300,
    fixture: "coding-13-en.html",
    sha256: "c58c56d97bfc7ac7b5e50c368db07f2702df90fec2b807500ddc7ba9f678fabe",
  },
] as const;

export function annualPrice(html: string, plan: string) {
  check(compact(only(elements(html, "h3"))) === plan);
  check(compact(only(elements(html, ".formatted-price-composition__after"))) === "/per user, per year");
  return usd(compact(only(elements(html, ".formatted-price-composition__main"))));
}
