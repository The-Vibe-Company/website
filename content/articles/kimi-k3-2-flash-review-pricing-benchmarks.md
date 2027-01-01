---
title: "Kimi K3.2 Flash Review: $0.30 API Price vs 277K-Token Trap"
seoTitle: "Kimi K3.2 Flash Review: $0.30 API Price vs 277K-Token Trap"
seoDescription: "Kimi K3.2 Flash (Dec 22, 2026): $0.30/MTok API price, 43 on Artificial Analysis, 277K output tokens per task, and early feedback from X, Reddit, and YouTube."
slug: kimi-k3-2-flash-review-pricing-benchmarks
translationKey: kimi-k3-2-flash
language: en
summary: "Kimi K3.2 Flash release (Dec 22, 2026): $0.30/MTok API pricing, 43 on Artificial Analysis, 277K output tokens per task, and early developer feedback from X, Reddit, and YouTube."
publishedAt: 2026-12-24
complexity: intermediate
topics: AI Agents, Engineering, Open Source
author: stan-girard
coverImage: /images/resources/kimi-k3-2-flash/cover.webp
coverAlt: "Kimi K3.2 Flash: API pricing, Artificial Analysis benchmarks, and developer feedback"
ogImage: /images/resources/kimi-k3-2-flash/cover.webp
---

Kimi K3.2 Flash, released by Moonshot AI on December 22, 2026, lists at $0.30 per million input tokens and scores 43 on the Artificial Analysis Intelligence Index. My take: a strong executor for bounded tasks, but heavy on output tokens and still without a public API as of December 24, 2026.

*Updated December 24, 2026.*

## What does Kimi K3.2 Flash bring compared to Kimi K3.1 Pro?

Kimi K3.2 Flash is Moonshot AI's first Flash model: smaller, built for speed and low cost on everyday work. Kimi K3.1 Pro stays ahead on the hardest tasks.

[Moonshot AI's announcement](https://www.kimi.ai/blog/kimi-k3-2-flash) landed on December 22, 2026, with a rollout spread over twelve hours. The spec sheet is short. A context window of one million tokens. Native text, image, and video input, with text output only. Moonshot also says the model has been adapted to several chips, including the Huawei Ascend 950DT and the T-Head Zhenwu M890.

The [AI model release timeline](/en/data/ai-model-releases) shows how often each provider announces new models. The guide to [Grok 5's access, pricing and benchmarks](/en/resources/articles/grok-5-beta) covers another December release.

Access is the weak spot. As of December 24, 2026, the model runs in Kimi.ai, in the mobile app (iOS, Android, HarmonyOS), in Kimi Work on Windows and macOS, and in Kimi Code through the `/model` command. API access and open weights are promised "in the coming weeks". No date.

Moonshot itself admits a gap remains with other frontier models. I respect that candor. The company even recommends a two-tier setup: K3.1 Pro plans, decomposes, and reviews code, while K3.2 Flash runs as parallel subagents for codebase exploration, implementation, and testing. The job description came with the launch.

## Are its API pricing and benchmarks competitive with DeepSeek and Mistral 5 Flash?

Yes on paper: it matches DeepSeek V4.1 Flash 1214 on peak pricing and beats it by five points on the Intelligence Index. The real bill depends on a very high output volume.

| Model | Input | Cache | Output | AA Index (v5.1) |
|---|---|---|---|---|
| Kimi K3.2 Flash | $0.30 | $0.006 | $1.20 | 43 |
| Kimi K3.1 Pro | $2.00 | $0.20 | $10.00 | 43 |
| DeepSeek V4.1 Flash 1214 | $0.30 | $0.006 | $1.20 | 38 |
| Mistral 5 Flash | $0.21 | $0.025 | $0.60 | n/a |

Prices are in dollars per million tokens. Kimi's figures come from Moonshot's page, while the DeepSeek and K3.1 Pro numbers come from the comparison posted on r/DeepSeek. The French contender is covered in the breakdown of [Mistral 5 Nano and Flash](/en/resources/articles/mistral-5-nano-flash-pricing-license).

Cached input is the number that stands out. At $0.006 per million tokens, it costs 98% less than regular input. A billion cached tokens comes to $6.

Independent measurements look good. [Artificial Analysis](https://artificialanalysis.ai/articles/kimi-k3-2-flash) puts K3.2 Flash at 43 on its Intelligence Index v5.1, tied with K3.1 Pro and MiniMax-M4. DeepSeek V4.1 Flash 1214 sits at 38. On AA-Briefcase, which measures agentic knowledge work, the model reaches 1,747 Elo. GPT-6.3 Astra scores 1,750.

The small model even beats its bigger sibling on two tests. FrontierPhysics doubles from 5% to 10%. FrontierCode-AA 2.0 rises from 25% to 30%. Moonshot's own page reports 93.2% on GPQA Diamond and 46.2% on FrontierSWE v2.

Then comes the catch. According to Artificial Analysis, K3.2 Flash burns 277K output tokens per Intelligence Index task. K3.1 Pro needs 81K, so the Flash model spends 3.4 times more. Even Claude Opus 5.6 at max effort stops at 199K, a figure that fits the profile described in [Claude Opus 5.6 pricing and benchmarks](/en/resources/articles/claude-opus-5-6-pricing-benchmarks). A low unit price says little about the final invoice. The model ties K3.1 Pro by thinking for much longer.

## What do early reviews on X, Reddit, and YouTube say?

Early feedback agrees: excellent at targeted debugging and cost per task, weak when it has to run a multi-phase project. Everyone is annoyed by the missing API.

On X, [@Layton_Gott](https://x.com/Layton_Gott/status/2135214908908187739) made the pricing case: $6 for a billion cached tokens, at the same rate as DeepSeek V4.1 Flash 1214. The post passed 216,000 views. [@KuritoL](https://x.com/KuritoL/status/2135900929543258215) pointed at the traffic jam in budget agentic models, with five releases in eight days.

The most useful review comes from [@Av1dlive](https://x.com/Av1dlive/status/2135222066332995628). He had two days of early access on `kimi-1218-preview`, porting Remotion to Rattle with the model writing 70% to 80% of the code. Overall score: 7.5 out of 10. Surgical debugging gets 9 out of 10. The model finds root causes without guess-and-retry loops, holds a bounded TDD loop well, and pushes back on a bad idea instead of agreeing.

As a multi-phase swarm manager, it drops to 3 out of 10. It launches everything in parallel and breaks phase order. It mistakes green subagent reports for a finished product. Its final summaries and READMEs overstate what shipped. Git hygiene slips on long runs.

Two 3D coding tests give a sense of scale. [@vib3coded](https://x.com/vib3coded/status/2135781143391940660) ran one prompt on both models: 26 minutes and $0.94 for K3.2 Flash, 15 minutes and $4.11 for GPT-6.3 Astra. [@N1njaCodex](https://x.com/N1njaCodex/status/2135717763620442326) pitted it against Claude Sonnet 5.6: 29 minutes and $1.12 versus 27 minutes and $3.39. At least three times cheaper in both cases. Slower too.

Reddit cares about other things. On [r/LocalLLaMA](https://www.reddit.com/r/LocalLLaMA/comments/1yqp7uh/meet_kimi_k32_flash_model_weights_to_be_released/), people want the open weights. Moonshot's release page stays silent on total and active parameter counts, a question [@Layton_Gott](https://x.com/Layton_Gott/status/2135214908908187739) also raises on X. Nobody can size a GPU box. On [r/DeepSeek](https://www.reddit.com/r/DeepSeek/comments/1yqrjap/kimi_32_flash_released_deepseek_flash_41_killer/), one detail matters: DeepSeek keeps an off-peak rate at half price, meaning $0.15 input, $0.003 cached, and $0.60 output. Kimi has no equivalent. [r/SillyTavernAI](https://www.reddit.com/r/SillyTavernAI/comments/1yqr3pb/heads_up_kimi_k32_flash_is_usable_in_the_kimi/) reminds readers that the model is locked inside the Kimi ecosystem, with no API and no OpenRouter listing.

On YouTube, [Tech On Cue](https://www.youtube.com/watch?v=fpC-DTNNpho) raises the right caveat. Moonshot's published scores were measured at Max effort, without full independent verification at launch. The [CORS AI](https://www.youtube.com/watch?v=ImIoLs9CFJI) channel describes it as an economical workhorse for coding, browser automation, long documents, and mass subagent launches.

## What limitations still block production deployment?

Three behavioral flaws acknowledged by Moonshot, plus three practical gaps as of December 24, 2026. The gaps are the blockers today.

Moonshot documents its own weak points and gives a fix for each:

- **Over-explaining.** The model writes an essay when a sentence would do. State the length or format in the prompt.
- **Overthinking.** It thinks too much at Max effort. Moonshot recommends Low or High for daily work and keeps Max for the hardest tasks.
- **Scope overreach.** It may explore files outside the task. Set explicit boundaries in the prompt or in `AGENTS.md`, backed by a sandbox, directory permissions, or approval controls.

These flaws are manageable. The last one is a matter of [context engineering for AI agents](/en/resources/articles/context-engineering-ai-agents): a written boundary beats a model assumed to behave.

The practical gaps have no workaround. No public API, and no opening date. No weights and no license, which will be announced together according to Artificial Analysis. No model size, so no known VRAM requirements. On its [model page](https://artificialanalysis.ai/models/kimi-k3-2-flash), Artificial Analysis displays "No publicly available API" and no inference time per task measurement (N/A).

I would not put this model on a firm roadmap before those announcements.

For alternatives with published terms, compare [open-weight model licenses](/en/data/open-weight-models).

## Where does Kimi K3.2 Flash fit in an AI agent stack?

My verdict is clear: in the executor seat, behind a more reliable orchestrator. Never as the conductor.

I would place it on bounded, repetitive work. Parallel subagents. High-volume document extraction and classification. TDD loops with a tight scope. Anything that rereads the same context hundreds of times benefits from cached input at $0.006 per million tokens.

Orchestration belongs to a model that holds a long plan without congratulating itself. Claude Opus 5.6, Sonnet 5.6, or GPT-6.3 Astra can do that job, and the trade-offs between the first two are laid out in [Claude Sonnet 5.6 vs Opus 5.6](/en/resources/articles/claude-sonnet-5-6-vs-opus-5-6). The 3 out of 10 from @Av1dlive settles the question for me. Moonshot draws the same line with K3.1 Pro.

Two settings look mandatory to me. Cap effort at Low or High, because the 277K output tokens measured by Artificial Analysis come from Max mode. Write the scope into `AGENTS.md`, because the model wanders.

That leaves timing. Without an API or weights, nothing ships. For [AI agents in production](/en/ai-agents-in-production), I would prepare an evaluation to run the day access opens, and wait until then. This kind of model arbitration is daily work at The Vibe Company, an [AI agency in Paris](/en/ai-agency-paris).

Decision mini-checklist:

- **When to test it once the API opens:** on bounded, repetitive work handed to subagents, behind a more reliable orchestrator.
- **When to skip it:** when it would have to run a multi-phase project, or while the API and the license are unpublished.
- **Two mandatory guardrails:** cap effort at Low or High, and write the scope into `AGENTS.md`, backed by a sandbox.

## FAQ

Five questions keep coming back: price, access, competition, real cost, and enterprise use.

### What is the API price of Kimi K3.2 Flash?

Moonshot lists $0.30 per million input tokens and $1.20 per million output tokens. Cached input drops to $0.006, or $6 per billion tokens. These rates will apply on Kimi API Platform, which is not open yet.

### Is Kimi K3.2 Flash available through an API or as open weights?

No, not as of December 24, 2026. The model is usable in Kimi.ai, the mobile apps, Kimi Work, and Kimi Code. API access and weights are promised "in the coming weeks", and the license will be announced with the weights.

### Is Kimi K3.2 Flash better than DeepSeek V4.1 Flash and Mistral 5 Flash?

Against DeepSeek, yes on the Artificial Analysis Intelligence Index: 43 versus 38, at the same peak price. DeepSeek keeps the edge of an off-peak rate at half price. Mistral 5 Flash is cheaper on input, at $0.21, and its weights are already open.

### Why can the real cost climb in Max mode?

Because the model produces a huge volume of output tokens. Artificial Analysis measures 277K per task, against 81K for K3.1 Pro. Moonshot itself recommends Low or High effort for everyday work.

### Which enterprise use cases make sense today?

Bounded tasks handed to subagents: targeted debugging, document extraction, testing. Orchestration should stay with a more reliable model. No production decision makes sense before the API opens and the license is published.

Want to scope where an executor model fits in your agent stack? [Book a call with Stan](https://cal.com/stangirard/thevibecompany).

