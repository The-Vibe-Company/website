import type { CitationRule } from "../../citations";

export const dataset = "benchmarks-modeles-ia";

const scale = {
  source: "Scale Labs",
  sourceUrl: "https://labs.scale.com/leaderboard/hle-diamond?tab=full",
  archive: {
    digest: "38794d9907996caf995847fe9910acd81c35f36ed645cdb2728004486edc6117",
    capturedAt: "2027-01-01T12:47:31.066682Z",
  },
};
const anthropic = {
  source: "Anthropic",
  sourceUrl: "https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6",
  archive: {
    digest: "b0b89a7ed0a795a48832bb2de07e49de65a4c6e89b347d1f00b3b5d17bf195b9",
    capturedAt: "2027-01-01T12:47:20.780871Z",
  },
};
const openai = {
  source: "OpenAI",
  sourceUrl: "https://openai.com/index/introducing-gpt-6-3-astra/",
  archive: {
    digest: "cd88612f85715e503903dbd9b253e95da51f65fed22caaaeecd284839d882fc6",
    capturedAt: "2027-01-01T12:47:20.823241Z",
  },
};

type BenchmarkRule = CitationRule & {
  source: string;
  model: string;
  benchmark: string;
  value: number;
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const percent = String.raw`(\d{1,3}\.\d+)%`;

function rule(
  number: number, source: Pick<BenchmarkRule, "source" | "sourceUrl" | "archive">,
  metric: string, model: string, benchmark: string, extractor: RegExp, value: number, sha256: string,
): BenchmarkRule {
  const id = "bench-" + number;
  return {
    ...source, dataset, id, key: id, figureIds: [id], metric: "benchmarks." + metric,
    model, benchmark, extractor, value, sha256, fixturePath: dataset + "-" + id + ".txt",
  };
}

export const scaleMetric = "hle_diamond_scale_full_high";

function scaleScore(model: string, rank: number) {
  // Start at the selected Full tab, then bind the rank, model and effort to the row's score.
  return new RegExp(
    String.raw`<button type="button" role="tab" aria-selected="true" aria-controls="[^"]+-content-full"[^>]*>Full</button>` +
    String.raw`[\s\S]*?<div data-state="active"[^>]*role="tabpanel"[^>]*id="[^"]+-content-full"[^>]*>` +
    String.raw`(?:(?!role="tabpanel")[\s\S])*?<div class="flex items-center gap-3"><div[^>]*><span[^>]*>${rank}</span></div>` +
    String.raw`<div[^>]*><div[^>]*><p data-model-name="true"[^>]*>${escape(model)} high</p>` +
    String.raw`(?:<span[^>]*>NEW</span>)?<p[^>]*><span class="text-ink">(\d{1,3}\.\d{2})</span>`,
  );
}

function anthropicScore(benchmark: string, column: 1 | 2, xhigh = false) {
  // Limit the lookup to the table with Opus and Sonnet in the first two columns.
  const precedingCell = column === 2 ? "<td[^>]*>(?:(?!</td>)[\\s\\S])*</td>" : "";
  return new RegExp(
    String.raw`<thead><tr><td[^>]*></td><th[^>]*><span>Opus 5\.6</span></th><th[^>]*><span>Sonnet 5\.6</span></th>` +
    String.raw`(?:(?!</table>)[\s\S])*?<span class="zKqBAG_benchmark"><span>${escape(benchmark)}</span></span></th>` +
    precedingCell + String.raw`<td[^>]*><span[^>]*><span>${percent}</span></span>` +
    (xhigh ? '<span class="zKqBAG_qualifier"><span>Xhigh effort</span></span>' : "") + "</td>",
  );
}

function openaiScore(benchmark: string) {
  return new RegExp(
    String.raw`<thead><tr><th scope="col">Benchmark</th><th scope="col">GPT-6\.3 Astra</th>` +
    String.raw`(?:(?!</table>)[\s\S])*?<tr><th scope="row"><p>${escape(benchmark)}<br/>\n` +
    String.raw`<small><em>Agentic coding</em></small></p></th><td[^>]*><p><strong>${percent}</strong>`,
  );
}

export const scaleRules = [
  rule(17, scale, scaleMetric, "Claude Fable 5.2", "HLE-Diamond", scaleScore("Claude Fable 5.2", 1), 72.4,
    "e836df5e694bcab3abc1bff54f2bf6cb428fc92039fe8109fecf5770e0a74b51"),
  rule(18, scale, scaleMetric, "Claude Opus 5.6", "HLE-Diamond", scaleScore("Claude Opus 5.6", 2), 69,
    "87d25b87f2b66d481206a43fcf45a8b4fb8dccb3444af050be6ad3252f7c0c34"),
];

export const benchmarkRules = [
  ...scaleRules,
  rule(35, anthropic, "terminal_bench_anthropic", "Claude Opus 5.6", "Terminal-Bench 4.1",
    anthropicScore("Terminal-Bench 4.1", 1), 73, "efe71b2f5b8146af4d055b75c3207e166ff53a23220f14a34f1f60922a805b71"),
  rule(36, anthropic, "terminal_bench_anthropic", "Claude Sonnet 5.6", "Terminal-Bench 4.1",
    anthropicScore("Terminal-Bench 4.1", 2), 67.9, "efe71b2f5b8146af4d055b75c3207e166ff53a23220f14a34f1f60922a805b71"),
  rule(37, anthropic, "frontier_code_anthropic_xhigh", "Claude Opus 5.6", "FrontierCode 2.0 Main",
    anthropicScore("FrontierCode 2.0 Main", 1, true), 57.6, "4d286df7c699a20c6662ca486ca6d5470f7aa3fbaf0cb76237562d505b068f39"),
  rule(38, openai, "terminal_bench_openai", "GPT-6.3 Astra", "Terminal-Bench 4.1",
    openaiScore("Terminal-Bench 4.1"), 67.3, "4177a2559f977efef375a87e74ffacddb295f61de327b787c676093f3dd49d11"),
  rule(39, openai, "vals_code_migration_openai", "GPT-6.3 Astra", "Vals Code Migration v1.1",
    openaiScore("Vals Code Migration v1.1"), 89.6, "658752992425f56b6f509806985a9e443386284f57745c08bfa104cf065a4842"),
  rule(40, {
    source: "Google",
    sourceUrl: "https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/",
    archive: {
      digest: "93161d1ebf6e658795699aa6629f6cd3f5716e6fa4009f58c71ddadf5590cdc0",
      capturedAt: "2027-01-01T12:47:16.766288Z",
    },
  }, "hle_diamond_google", "Gemini 4 Neon", "HLE-Diamond",
  /<p[^>]*>[^<]*\bNeon is best in class on[^]*?<a href="https:\/\/lastexam\.ai\/blog\/hle-diamond">HLE-Diamond<\/a> \((\d{1,3}\.\d+)%\)\.<\/p>/,
  71.3, "0e8c050151655867e25bc32ec85a3a267b4e667e25bc5a528ef37813367b01ed"),
];
