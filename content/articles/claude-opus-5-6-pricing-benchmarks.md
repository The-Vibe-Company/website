---
title: "Claude Opus 5.6: Pricing, Benchmarks, and 30-Day Retention"
seoTitle: "Claude Opus 5.6: Pricing, Benchmarks, and 30-Day Retention"
seoDescription: "Claude Opus 5.6, released Dec 21, 2026: $4/$20 API pricing, benchmarks vs GPT-6.3 Astra and Gemini 4 Neon, 2x limits, and blockers before migrating."
slug: claude-opus-5-6-pricing-benchmarks
translationKey: claude-opus-5-6
language: en
summary: "Claude Opus 5.6 release (Dec 21, 2026): API pricing, benchmarks vs GPT-6.3 Astra and Gemini 4 Neon, 30-day retention, and blockers before migrating."
publishedAt: 2026-12-22
complexity: intermediate
topics: AI Agents, Claude, Engineering
author: stan-girard
coverImage: /images/resources/claude-opus-5-6/cover.webp
coverAlt: "Claude Opus 5.6 overview: benchmarks, API pricing, and 30-day retention rules"
ogImage: /images/resources/claude-opus-5-6/cover.webp
---

Claude Opus 5.6, released by Anthropic on December 21, 2026, costs $4 per million input tokens (MTok; a token is the billed unit of text) and $20 per million output tokens. It requires 30-day data retention, unless the organization is eligible for ZDR (zero data retention).

*Updated December 22, 2026.*

## What changes with Claude Opus 5.6 for enterprise teams?

Anthropic shipped Claude Opus 5.6 and Claude Sonnet 5.6 the same day, per [its official announcement](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) (read 2026-12-22). The [model overview](https://platform.claude.com/docs/en/models/opus-5-6/overview) (read 2026-12-22) lists a context window of 1,000,000 tokens and a maximum output of 128,000 tokens. The per-token price matches Opus 5.5.

The [AI model release timeline](/en/data/ai-model-releases) places this launch alongside competing releases.

Anthropic aims the model at long-running agentic coding and document-heavy knowledge work, in finance or law. The API model ID is `claude-opus-5-6`; Amazon Bedrock uses `global.anthropic.claude-opus-5-6`. The [Claude API pricing and enterprise access guide](/en/resources/articles/claude-api-pricing-access-enterprise) covers the access options.

## Where does Claude Opus 5.6 stand against GPT-6.3 Astra and Gemini 4 Neon?

By Anthropic's figures, Opus 5.6 leads GPT-6.3 Astra in agentic coding and legal work. Visual reasoning jumps: BenchCAD 2.1 (with tools) gives it 91.4%, versus 65.3% for Opus 5.5. Elsewhere the lead is thin: 79.3% on Terminal-Bench-Science 0.1, versus 78.9% for GPT-6.3 Astra. That nuance belongs in any [Claude vs ChatGPT for business](/en/resources/articles/claude-vs-chatgpt-for-business) comparison.

Gemini 4 Neon still leads on AutomationBench 1.5, the business workflow benchmark, with 71.0% versus 63.0% for Opus 5.6.

| Model | FrontierCode 2.0 Main | Terminal-Bench 4.1 | AutomationBench 1.5 | Harvey LAB 2.0 (Elo) | API price, input / output (per MTok) |
|---|---|---|---|---|---|
| Claude Opus 5.6 | 57.6% (Xhigh) | 73.0% | 63.0% | 2219 | $4 / $20 |
| Claude Sonnet 5.6 | 52.1% (Xhigh) | 67.9% | 50.0% | 2109 | $2 / $10 |
| Claude Fable 5.2 | 50.2% (Xhigh) | 68.0% | 45.0% | 2132 | $8 / $40 |
| GPT-6.3 Astra | 44.1% | 67.3% | 45.0% | 1996 | n/a |
| Gemini 4 Neon | 46.2% (High effort) | 65.2% | 71.0% | 1719 | n/a |

Unless noted, scores use each model's highest reported effort setting. "n/a" marks a value absent from the Anthropic sources cited here, and the vendor publishes these scores itself. For [AI agents for business](/en/resources/articles/ai-agents-for-business) that chain operational tasks, the AutomationBench gap justifies a side-by-side trial.

The [AI model data](/en/data) pairs benchmark scores with API prices.

## What does Claude Opus 5.6 cost on a real workload?

[Anthropic's pricing page](https://platform.claude.com/docs/en/about-claude/pricing) (read 2026-12-22) allows a direct calculation. Example: 10 MTok of input and 2 MTok of output.

- Opus 5.6 in standard mode: 10 × $4 + 2 × $20 = $80.
- Opus 5.6 with the Batch API (50% discount, asynchronous processing): 10 × $2 + 2 × $10 = $40.
- Sonnet 5.6: 10 × $2 + 2 × $10 = $40.
- Fable 5.2: 10 × $8 + 2 × $40 = $160.

Opus 5.6 in batch costs as much as Sonnet 5.6 in standard mode. Fable 5.2 costs twice as much as Opus 5.6 in standard mode. For caching, a 5-minute cache write costs $5 per MTok and a cache hit $0.20. The [Claude Code pricing breakdown](/en/resources/articles/claude-code-pricing) completes the picture.

In the Claude apps, all paid plans get Opus 5.6; free accounts get Sonnet 5.6. Until January 3, 2027 at 4 p.m. PT, Anthropic offers up to 2x usage limits on eligible Pro, Max, Ultra, Team, and seat-based Enterprise plans, for accounts created before December 21 at 10 a.m. PT. Most users already on an eligible plan by then also get one free usage reset, to use by December 24 at 11:59 p.m. PT.

## Which blockers should teams check before migrating?

On the Claude API, a request that does not meet the 30-day retention requirement returns an HTTP 400 error. On standard retention, nothing changes. Legacy ZDR arrangements must check eligibility, which can require approval. If they do not cover Opus 5.6, the documented fix is to enable 30-day retention on a dedicated workspace, keeping ZDR workloads in another one. On Google Cloud (Google managed), requests return a 403 error until data sharing is turned on, except for projects approved for ZDR.

The [migration notes](https://platform.claude.com/docs/en/models/opus-5-6/whats-new-opus-5-6) (read 2026-12-22) list the breaking changes. Two matter most for agents:

- Edited history: when a thinking block is sent back, the API checks that the system prompt, tools, and earlier messages have not changed. If they have, it returns a "bound to a different conversation" 400 error by default.
- MCP (Model Context Protocol) server names: `localhost:8080` fails because of the colon. Short names made of ASCII letters, digits, hyphens, and underscores pass; test any other name.

Thinking and effort settings are the same as on Opus 5.5: adaptive thinking is always on, and effort defaults to `medium`.

That leaves safeguards, which Anthropic calls "strong", on both Opus 5.6 and Sonnet 5.6: biology, cybersecurity, and cryptography. Opus 5.6 adds a classifier on LLM pretraining research that Sonnet 5.6 does not have; everyday coding and machine learning stay out of scope. A flagged request is usually redirected to a less capable model, with a notice to the user. The redirect is automatic in the Claude apps and can be enabled by developers on the API. These points belong in any [Claude Code enterprise rollout](/en/resources/articles/claude-code-enterprise-rollout).

## Which teams should switch to Claude Opus 5.6?

A reading of Anthropic's published figures, not an in-house test:

- Long-running agentic coding and document-heavy knowledge work: Opus 5.6, ahead of GPT-6.3 Astra in Anthropic's figures.
- Tight budget: [Sonnet 5.6](/en/resources/articles/claude-sonnet-5-6-vs-opus-5-6), or Opus 5.6 through the Batch API if the work can wait.
- Business workflows: compare with Gemini 4 Neon, still 8 points ahead on AutomationBench 1.5.
- ZDR organizations: confirm eligibility before any switch.

Teams that want that comparison run on their own workloads can work with an [AI agency in Paris](/en/ai-agency-paris).

## FAQ

### What is the API price of Claude Opus 5.6?

$4 per million input tokens and $20 per million output tokens, as with Opus 5.5. The Batch API halves that rate.

### Why does a Claude Opus 5.6 request return an HTTP 400 error?

Documented causes include missing 30-day retention for an organization not eligible for ZDR, edited history before a returned thinking block, or a rejected MCP server name. On Google Cloud (Google managed), missing data sharing returns a 403 instead.

### Can adaptive thinking be turned off in Claude Opus 5.6?

No. It stays on at all times; only the effort level can be set.

### Who gets access to Claude Opus 5.6 in the Claude apps?

All paid plans. Free accounts get Sonnet 5.6, and the 2x limits run until January 3, 2027.

Scoping a migration to Claude Opus 5.6 before January? [Book a call with The Vibe Company](https://cal.com/stangirard/thevibecompany).
