import { join } from "node:path";
import { replayCoding } from "./replay";
import type { CitationRule } from "../../citations";
import { starRules } from "./stars";

const survey = {
  sourceUrl: "https://survey.stackoverflow.co/2026/ai",
  archive: {
    digest: "8d4c91e212ce01c0f3800153af82fed1ff7885bf1bf838186e47494643ef4b3b",
    capturedAt: "2027-01-01T12:47:32.469697Z",
  },
};

const leaders = {
  ...survey,
  fixturePath: "coding-agents/coding-29-30.txt",
  sha256: "82066e2b21881a63e8417b1761fceb8dd0067d8f3b4f9980057fc4ef810cf1a3",
};

const octoverse = {
  sourceUrl: "https://blog.github.com/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/",
  archive: {
    digest: "1bd19db561cd43c03e3491d90eed3ef72e9da7f519a141ff6d7b44375ff1ee3e",
    capturedAt: "2027-01-01T12:47:32.586178Z",
  },
};

// Each fixture is the full passage, including qualifiers and comparison figures.
function percentage(id: string, extractor: RegExp, value: number) {
  return { dataset: "coding-agents", metric: "coding.percent", id, key: id, figureIds: [id], extractor, value };
}

export const codingRules: CitationRule[] = [
  ...starRules,
  {
    ...leaders,
    ...percentage("coding-29", /Claude Code \((\d+)%\)/, 66),
  },
  {
    ...leaders,
    ...percentage("coding-30", /GitHub Copilot \((\d+)%\)/, 59),
  },
  {
    ...survey,
    ...percentage("coding-31", /coding assistants and agents daily \((\d+)%\)/, 73),
    fixturePath: "coding-agents/coding-31.txt",
    sha256: "0b7d78d25c6faa2eafe147df5226ebba35cf2e8b805bbcd4f010dfd05b8dfd9f",
  },
  {
    ...octoverse,
    ...percentage("coding-32", /By September 2026, more than (\d+)% of pull requests/, 40),
    fixturePath: "coding-agents/coding-32.txt",
    sha256: "3b4c0cd7512b556bf2097f7f458431e46bfcb8a81c8e4aef8434b04ace2fbeae",
  },
  {
    ...octoverse,
    ...percentage("coding-33", /monthly active users, (\d+)% now use agentic features/, 55),
    fixturePath: "coding-agents/coding-33.txt",
    sha256: "f919efa0c9dfc2cb9047fbbf8ea791895a038a7c4a69c1453f47432c665f9d68",
  },
  {
    ...percentage("coding-34", /use AI agents in over (\d+)% of their work tasks/, 60),
    sourceUrl: "https://blog.jetbrains.com/research/2026/11/state-of-developer-ecosystem-2026/",
    archive: {
      digest: "6c9e97d4098c639768bc3948d90b31b5153f63cc9ecdd81e84b0539370fcca8a",
      capturedAt: "2027-01-01T12:47:32.547026Z",
    },
    fixturePath: "coding-agents/coding-34.txt",
    sha256: "d754d511edf9102f5f4790cc170b584389846ab7723d2f5801692abdc1278610",
  },
  {
    ...percentage("coding-35", /the user makes about (\d+)% of planning decisions/, 70),
    sourceUrl: "https://www.anthropic.com/research/claude-code-expertise",
    archive: {
      digest: "4bec0e24da7e16e8e445d72175103b6fdc41cc8c9dc812ac65008b9288182c53",
      capturedAt: "2027-01-01T12:47:22.729632Z",
    },
    fixturePath: "coding-agents/coding-35.txt",
    sha256: "d583b643feeb96b76631ae58ee080b07698b2a4e9bf3e940001ec41919048654",
  },
];

// The CLI also checks the page-specific pins, including two browser redirects
// outside the shared archive allowlist. Keep registry imports side-effect free.
if (Bun.main === join(import.meta.dir, "../../citations.ts")) {
  console.log(`[ok] coding-agents FR/EN: ${replayCoding().join(", ")}`);
}
