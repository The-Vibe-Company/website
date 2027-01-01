---
title: "Claude Sonnet 5.6 vs Opus 5.6: Pricing and Free Access"
seoTitle: "Claude Sonnet 5.6 vs Opus 5.6: Pricing and Free Access"
seoDescription: "Claude Sonnet 5.6, released Dec 21, 2026: $2/$10 API pricing, free default on claude.ai, benchmarks, and when to pick Sonnet 5.6 over Opus 5.6."
slug: claude-sonnet-5-6-vs-opus-5-6
translationKey: claude-sonnet-5-6
language: en
summary: "Claude Sonnet 5.6 release (Dec 21, 2026): $2/$10 API pricing, free default on claude.ai, benchmarks, and when to choose Sonnet 5.6 over Opus 5.6."
publishedAt: 2026-12-22
complexity: intermediate
topics: AI Agents, Claude, Engineering
author: stan-girard
coverImage: /images/resources/claude-sonnet-5-6/cover.webp
coverAlt: "Claude Sonnet 5.6 vs Opus 5.6 comparison: API pricing, free access, and workloads"
ogImage: /images/resources/claude-sonnet-5-6/cover.webp
---

Claude Sonnet 5.6, released on December 21, 2026, targets well-scoped tasks and high volume. Opus 5.6 scores higher but costs twice as much per token (the billed unit of text). On the API, Sonnet costs $2 per million input tokens and $10 per million output tokens. On claude.ai, it is the default model on the Free plan.

*Updated December 22, 2026.*

## What changes in Claude Sonnet 5.6 and who gets free access?

Anthropic launched Sonnet 5.6 on December 21, 2026, per [its official announcement](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) (read 2026-12-22). The [model overview](https://platform.claude.com/docs/en/models/sonnet-5-6/overview) (read 2026-12-22) sets no retirement before December 21, 2027.

The [AI model timeline](/en/data/ai-model-releases) tracks successive Claude releases. For benchmarks beyond the Claude lineup, see [Grok 5, released in beta on December 31, 2026](/en/resources/articles/grok-5-beta).

Sonnet 5.6 becomes the default model on the claude.ai Free plan, on web and on mobile (iOS, Android). Opus 5.6 stays on paid plans only. Sonnet 5.6 combines speed and intelligence for well-scoped coding, agent, and enterprise workloads. Anthropic describes it as more dependable on high-volume work. According to early testers, its everyday responses are clearer and easier to read than those of Sonnet 5.5.

The spec sheet fits in four lines:

- 1 million token context window (1M);
- 128,000 token maximum output (128K);
- model ID `claude-sonnet-5-6` on the Claude API, Claude Platform on AWS, Google Cloud (managed by Anthropic or by Google), and Microsoft Foundry;
- model ID `global.anthropic.claude-sonnet-5-6` on Amazon Bedrock.

To place this launch against ChatGPT, the [Claude vs ChatGPT for business](/en/resources/articles/claude-vs-chatgpt-for-business) comparison gives the context.

## Where does Claude Sonnet 5.6 stand against Opus 5.6 and rivals?

The table lists the scores Anthropic published for its own models, for GPT-6.3 Astra, and for Gemini 4 Neon. Read this first: Sonnet 5.6 beats Sonnet 5.5 on three of the four benchmarks but trails Opus 5.6 on all four.

| Model | FrontierCode 2.0 Main | Terminal-Bench 4.1 | AutomationBench 1.5 | Harvey LAB 2.0 (Elo) | API price input/output per MTok |
|---|---|---|---|---|---|
| Claude Sonnet 5.6 | 52.1% (Xhigh) | 67.9% | 50.0% | 2109 | $2 / $10 |
| Claude Opus 5.6 | 57.6% (Xhigh) | 73.0% | 63.0% | 2219 | $4 / $20 |
| Claude Sonnet 5.5 | 42.2% | 68.8% | 35.0% | 2029 | $2 / $10 |
| GPT-6.3 Astra | 44.1% | 67.3% | 45.0% | 1996 | not covered here |
| Gemini 4 Neon | 46.2% (High) | 65.2% | 71.0% | 1719 | not covered here |

Unless noted, scores use each model's highest reported effort setting. Anthropic publishes these figures itself.

Two results outside the table stand out. On BenchCAD 2.1 (visual reasoning with tools), Sonnet 5.6 reaches 82.0%, versus 60.9% for Sonnet 5.5. On HealthBench Professional, it scores 76.1%.

Not everything improves: Sonnet 5.6 slips slightly on Terminal-Bench 4.1 against Sonnet 5.5, and Gemini 4 Neon stays well ahead on AutomationBench 1.5.

To weigh cost against performance, check the [AI model comparisons](/en/data).

## What does Claude Sonnet 5.6 cost on the API, and which limits apply?

Per [Anthropic's pricing page](https://platform.claude.com/docs/en/about-claude/pricing) (read 2026-12-22), pricing does not move from Sonnet 5.5: $2 per million input tokens, $10 per million output tokens. Opus 5.6 costs twice as much, at $4 and $20.

For 10 MTok of input and 2 MTok of output:

- Sonnet 5.6 standard: $40;
- Sonnet 5.6 on the Batch API: $20;
- Opus 5.6 standard: $80;
- Opus 5.6 on the Batch API: $40.

The Batch API applies a 50% discount in exchange for asynchronous processing.

Prompt caching cuts the bill further on repeated context, with up to 95% savings. 5-minute cache write: $2.50/MTok. 1-hour cache write: $4/MTok. Cache read: $0.10/MTok. The rest of the price list is in the [Claude API pricing and enterprise access guide](/en/resources/articles/claude-api-pricing-access-enterprise).

Watch the cost per task. In Claude Code, at default effort, Sonnet 5.6 pulls more tools into context to be more thorough. It then costs around 10% more than Sonnet 5.5. Setting effort to `low` reduces cost, with results that stay stronger than those of Sonnet 5.5 according to Anthropic. The subscription side is covered in the [Claude Code pricing breakdown](/en/resources/articles/claude-code-pricing).

Last point: usage limits. They can double on eligible Pro, Max, Ultra, Team, and seat-based Enterprise plans, from December 21, 2026 until January 3, 2027 at 4 p.m. PT. Only accounts and organizations created before December 21 at 10 a.m. PT qualify.

## Which technical points should teams check before migrating to Sonnet 5.6?

Data retention comes first. Opus 5.6 requires 30-day retention unless the organization is eligible for zero data retention (ZDR). Sonnet 5.6 is not on the [list of models subject to that requirement](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention#model-specific-data-retention-requirements). The difference matters mostly to organizations with ZDR. Under standard retention, the API deletes inputs and outputs [within 30 days, with exceptions](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data): choosing Sonnet 5.6 does not mean zero retention.

Safeguards differ too. Anthropic applies "strong" safeguards to both models. On Sonnet 5.6, biology coverage expands and new cryptography safeguards join the cybersecurity ones. The LLM pretraining research classifier applies only to Opus 5.6.

When a classifier triggers, the request is redirected to a less capable model and the user is notified. This is automatic in Anthropic apps. On the API, developers can enable it.

On the API side, four breaking changes from Sonnet 5.5 need a check:

- Adaptive thinking is always on, with a `medium` default (versus `high` on Sonnet 5.5). The `thinking: {"type": "between_tools"}` parameter returns a 400 error. `low` effort is the way to reduce thinking.
- Responses can start with `thinking` blocks. Thinking counts toward `max_tokens`.
- Editing an earlier turn of the conversation returns a 400 error by default when a later thinking block is sent back.
- Some MCP server names, such as `localhost:8080`, return a 400 error. Short names (ASCII letters, digits, hyphens, underscores) pass; test any other name.

The other changes (structured outputs and the advisor tool, among others) are documented in [whats-new-sonnet-5-6](https://platform.claude.com/docs/en/models/sonnet-5-6/whats-new-sonnet-5-6). To organize the work, the [Claude Code enterprise rollout](/en/resources/articles/claude-code-enterprise-rollout) guide provides a frame.

## Sonnet 5.6 or Opus 5.6: which model fits which need?

This grid comes from the figures and documentation Anthropic published. No in-house test backs it. Four criteria emerge.

- **Budget.** At equal volume, Sonnet 5.6 costs half as much per token.
- **Type of task.** Well-scoped tasks and high volume: Sonnet 5.6. [Opus 5.6](/en/resources/articles/claude-opus-5-6-pricing-benchmarks) leads on all four benchmarks in the table: pick it if that gap, checked on your own tasks, justifies twice the per-token price.
- **Compliance.** Using ZDR? Check eligibility before choosing Opus 5.6. Sonnet 5.6 does not appear on the list of models that require 30-day retention.
- **Access.** Sonnet 5.6 is available without a subscription on claude.ai. Opus 5.6 requires a paid plan.

For [AI agents for business](/en/resources/articles/ai-agents-for-business) running in production, the per-token price weighs on every call. Budget then comes first. Teams that want outside support can look at the [AI agency in Paris](/en/ai-agency-paris) page.

## FAQ

### Is Claude Sonnet 5.6 free?

Yes. It is the default model on the claude.ai Free plan, on web and mobile.

### What does Claude Sonnet 5.6 cost on the API?

$2 per million input tokens and $10 per million output tokens. The Batch API halves those rates.

### What is the main difference from Opus 5.6?

Opus 5.6 scores higher and costs twice as much per token. It stays on paid plans and requires 30-day retention unless the organization is ZDR eligible.

### Can adaptive thinking be disabled?

No. It is always on in Sonnet 5.6. `low` effort reduces it.

Unsure which model to deploy? [Book a call with The Vibe Company](https://cal.com/stangirard/thevibecompany).
