---
title: "Mistral 5 Nano and Flash: API Pricing, Benchmarks, License"
seoTitle: "Mistral 5 Nano and Flash: API Pricing, Benchmarks, License"
seoDescription: "Mistral 5 Nano and Flash (Dec 17, 2026): API pricing ($0.105 and $0.21/MTok), benchmarks vs DeepSeek, GPU needs, and the $1B license threshold."
slug: mistral-5-nano-flash-pricing-license
translationKey: mistral-5-nano-flash
language: en
summary: "Mistral 5 Nano and Flash release (Dec 17, 2026): API pricing, benchmarks vs DeepSeek V4.1, GPU hardware requirements, and the $1B open-weight license threshold."
publishedAt: 2026-12-23
complexity: intermediate
topics: AI Agents, Engineering, Open Source
author: stan-girard
coverImage: /images/resources/mistral-5-nano-flash/cover.webp
coverAlt: "Mistral 5 Nano and Flash overview: API pricing, benchmarks, and open-weight license"
ogImage: /images/resources/mistral-5-nano-flash/cover.webp
---

Mistral 5 Nano and Mistral 5 Flash, released in Public Preview by Mistral AI on December 17, 2026, cost $0.105 and $0.21 per million input tokens (MTok). Both open-weight Mixture-of-Experts models are free to self-host below $1 billion in annual revenue. Above that line, a commercial license is required.

*Updated December 23, 2026.*

## What changes with Mistral 5 Nano and Flash in the Mistral lineup?

Mistral AI shipped both models the same day, per [its official announcement](https://mistral.ai/news/mistral-5/) (read 2026-12-23). The in-house nickname is the "NemoChonks". They land 10 weeks after Mistral Large 4.

Pretraining was done jointly with NVIDIA through the Nemotron Coalition. Mistral then handled post-training.

Both models use a Mixture-of-Experts (MoE) architecture, where only a fraction of the parameters fires for each token. Nano has 95.2B total parameters and 6.7B active. Flash goes up to 422.1B total and 24.1B active.

Everything else is shared: text and image input, a 1M-token context window (up to 256k output tokens per the [release notes](https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview)), function calling, structured outputs, batching. Reasoning effort can be set to Low, High (the default), or Max.

- **Mistral 5 Nano (`mistral-5-nano`, Public Preview)**: 95.2B total parameters (6.7B active), 1M-token context and 256k max output, $0.105 / MTok input ($0.0125 cached) and $0.30 output, self-hosted on 1x H100 or 1x H200 (FP8).
- **Mistral 5 Flash (`mistral-5-flash`, Public Preview)**: 422.1B total parameters (24.1B active), 1M-token context and 256k max output, $0.21 / MTok input ($0.025 cached) and $0.60 output, self-hosted on 8x H100, 4x H200, 2x B200, or 2x B300.

The n4-v6 tokenizer (a vocabulary of roughly 262k entries) covers about 50 languages, according to the Hugging Face cards for [Nano](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/raw/main/README.md) and [Flash](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview/raw/main/README.md) (read 2026-12-23).

For a team running [AI agents in production](/en/ai-agents-in-production), that shared base keeps the choice simple. Price, size, and hardware are what differ.

## What do Mistral 5 Nano and Flash cost on the API and self-hosted?

The [Mistral pricing page](https://docs.mistral.ai/inference/pricing) (read 2026-12-23) lists Public Preview rates. Nano costs $0.105 per MTok of input and $0.30 for output. Flash sits at $0.21 and $0.60.

The ratio is exact. Flash costs twice as much as Nano on every line, cache included. Does the task justify doubling the bill? That is the whole decision.

For data processing on a regional endpoint (EU), the pricing table applies a 10% surcharge. The same page also lists four third-party open-weight models, two of them in this price tier: DeepSeek V4.1 Flash 1017 ($0.30 input, $0.007 cached, $1.20 output) and GLM 5.3 Flash ($0.15, $0.03 cached, $0.50).

So Mistral 5 Flash undercuts DeepSeek on input and output. DeepSeek keeps the cheapest cache. Nano comes in under GLM 5.3 Flash across the board.

For a closed-model reference point, see the guide to [Claude API enterprise pricing](/en/resources/articles/claude-api-pricing-access-enterprise).

Then there is self-hosting. Nano runs on 1x H100 or 1x H200 in FP8, with native MXFP4 precision. One GPU is enough.

Flash is a different scale. Its model card requires 8x H100, 4x H200, 2x B200, or 2x B300. Mistral recommends its vLLM fork for inference.

One figure is missing. The documentation gives no VRAM number in gigabytes.

## Where do Mistral 5 Nano and Flash stand against DeepSeek V4.1 and GLM-5.3?

The Hugging Face cards carry Artificial Analysis measurements, all at Max effort. On the Intelligence Index v5.0.2, Flash scores 40.4. DeepSeek V4.1 Flash 1214 scores 40.6. A near tie. Amazon Ergo 1.1T follows at 38.0.

Nano reaches 35.6. That puts it ahead of Inkling 2 Small 594B (30.7), Qwen3.8-Flash-Next 125B (28.2), and Qwen4 35B A3B (24.7).

| Benchmark (Artificial Analysis) | Mistral 5 Flash | DeepSeek V4.1 Flash 1214 | GLM-5.3 |
|---|---|---|--- |
| Intelligence Index v5.0.2 | 40.4 | 40.6 | 31.3 |
| AA-Briefcase v1.1 | 58.7 | 56.8 | 49.9 |
| AutomationBench-AA | 71.4 | 73.4 | 62.2 |
| GDP.pdf | 27 | 22.8 | 11.2 |
| CritPt v2 Hard | 53.5 | 42.0 | 33.5 |
| AA-Omniscience v1.1 Non-hallucination | 54.9 | 35.8 | 61.1 |
| Terminal-Bench 4.1 | 44.4 | 53.0 | 40.9 |
| FrontierCode 2.0-AA | 24.9 | 28.4 | 21.6 |
| HLE-Diamond | 32.7 | 33.1 | 17.9 |
| Coding Agent Index v2.1 | 43.1 | 49.0 | 40.1 |
| Cyber Index v1 (preliminary) | 65.0 | 56.8 (1017 version) | 36.4 |

Against DeepSeek V4.1 Flash 1214, Flash takes the lead on answer reliability (54.9 vs. 35.8 on non-hallucination, even though GLM-5.3 reaches 61.1) and on CritPt v2 Hard (53.5 vs. 42.0). It also leads on AA-Briefcase (58.7) and GDP.pdf (27).

Agentic coding tells a different story. On the Coding Agent Index v2.1, DeepSeek V4.1 Flash 1214 leads 49.0 to 43.1. Each model runs in its default harness there: Mistral Vibe for Flash, DeepSeek Harness for its rival.

Terminal-Bench 4.1 confirms the gap. In the Artificial Analysis Intelligence Index, DeepSeek scores 53.0 against 44.4. In the Coding Agent Index, with harness, the direction holds: 54.0 against 47.0. GLM-5.3 (OpenCode) trails at 40.1. Nano scores 31.1, below GLM-5.3-Flash 320B (36.8).

Mistral also cites blind agentic coding evaluations by Surge AI. Flash posts a 68% win rate against Kimi K3.1 and 64% against DeepSeek-Flash-4.1-1214. That result cuts against the Artificial Analysis index. Read the two together.

Last come the internal numbers. On 200 merged pull requests from Mistral's monorepo, held out from training, Pass@1 moves from 6% (Devstral 2) to 60% (Mistral Large 4, October 2026), then 77% (Mistral 5 Flash). On that same benchmark, Nano also outperforms Mistral Large 4 while running over 15x faster, according to Mistral.

Across 301 multi-turn tasks, Flash gains 45 percentage points over Mistral Large 4, and Nano comes close to Flash while beating DeepSeek. These are vendor evaluations. Check them against your own repositories.

## Why does defensive cybersecurity on a single GPU matter?

Artificial Analysis publishes a Cyber Index v1, still preliminary. It measures defensive security work from source code. Flash scores 65.0. Nano follows at 64.4.

The gap is tiny. Yet Nano fits on a single H100 or H200.

The sub-scores point the same way. Nano posts 68.3 on CWE-Bench-AA, 41.6 on DeepsecBench-AA (F2), and 83.2 on CyberGym-E2E-AA. Flash shows 67.5, 45.2, and 82.4.

Competitors sit further back. DeepSeek V4.1 Flash 1017 scores 56.8, GLM-5.3-Flash 49.9, and GLM-5.3 36.4.

A security-focused code review can run on a machine the company controls, and the source code never leaves its perimeter. For anyone mapping [AI agents for business](/en/resources/articles/ai-agents-for-business) to real workloads, the entry hardware is one GPU.

Offensive work follows other rules. Mistral states that Flash and Nano refuse more malicious cyber requests than any open-weight frontier model, citing CyberSecEval 4, StrongREJECT (cyber), and JailbreakBench (cyber).

Legitimate red teaming and penetration testing go through Mistral's Cyber Program. Access is limited to vetted partners after a Know Your Customer (KYC) process. Any [AI automated pentest](/en/resources/articles/ai-automated-pentest) project should plan for that step.

## Which companies must negotiate the Mistral 5 open-weight license?

The [LICENSE.md file](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview/raw/main/LICENSE.md) (read 2026-12-23) defines the Mistral 5 Ecosystem Open-Weight License. It is a modified MIT license. Use is free, commercial or not.

[Open-weight model licenses](/en/data/open-weight-models) vary by publisher.

Section 2 sets two exceptions, covering the model and its derivative works.

- The licensee, or any affiliate, operates a Model-as-a-Service (MaaS) business.
- Aggregate revenue of the licensee and its affiliates exceeds $1 billion, or the equivalent in other currencies, over any consecutive 12 months.

In both cases, a separate commercial license must be signed with Mistral. No public fee schedule exists.

Scope matters here. The threshold covers the licensee and its affiliates together. A small subsidiary of a large group therefore lands on the paid side.

The exemptions are specific. The MaaS definition excludes end-user products where model capabilities are solely embedded in particular features or harnesses. It also excludes merely relaying requests to models hosted by others.

Section 3 adds two more. Temporary internal testing, evaluation, and benchmarking are exempt, provided no third party gets access. Any use through Mistral's official products, the hosted API included, also falls outside the restriction.

For a mid-sized company, the reading is short. Under the threshold and with no model hosting business, there is nothing to negotiate. This summary does not replace a legal review of the text.

## Which workloads belong on Nano, Flash, or a closed model?

What follows is a reading of Mistral's published figures. No in-house test sits behind it.

- High volume, tight latency, or internal security review: Nano.
- Coding agents, 1M-token context, or sovereignty requirements: Flash.
- Terminal-heavy agentic coding: compare with DeepSeek V4.1 Flash 1214, which tops the Coding Agent Index.
- The hardest tasks: evaluate a closed model in parallel, starting with [Claude Opus 5.6 pricing and benchmarks](/en/resources/articles/claude-opus-5-6-pricing-benchmarks). The tables cited here do not cover closed models.

Two caveats apply. Both models are in Public Preview. Mistral promises further improvements and gives no general availability date.

The model cards also set a usage limit. The models are not designed for medical diagnosis, legal advice, or other high-stakes decisions without human review. A preview model deserves the same staging discipline as any [AI agent PoC to production](/en/resources/articles/ai-agent-poc-to-production) rollout.

## In short: Mistral 5 Nano or Flash?

Mistral 5 Nano costs $0.105 per MTok of input and $0.30 of output; it suits teams processing large volumes or wanting a defensive security model on a single GPU. Mistral 5 Flash costs $0.21 and $0.60; it targets coding agents and long contexts, for companies under $1 billion in revenue that want to self-host without a paid license.

## FAQ

### What is the latest Mistral model?

Mistral 5 is the newest generation. Mistral AI released Mistral 5 Nano and Mistral 5 Flash in Public Preview on December 17, 2026, 10 weeks after Mistral Large 4. Both models were jointly pretrained with NVIDIA through the Nemotron Coalition, then post-trained by Mistral.

### Is Mistral 5 free for commercial use?

Yes, in most cases. The Mistral 5 license allows free commercial use of the weights. Two exceptions require a paid agreement with Mistral: operating a Model-as-a-Service business, or exceeding $1 billion in aggregate revenue with affiliates over any consecutive 12 months.

### What is the difference between Mistral 5 Nano and Mistral 5 Flash?

Mistral 5 Nano has 95.2B total parameters and 6.7B active. Mistral 5 Flash has 422.1B total and 24.1B active. Flash costs exactly twice as much on the API and scores 40.4 on the Artificial Analysis Intelligence Index, against 35.6 for Nano.

### Which GPU hardware does Mistral 5 need to run locally?

Mistral 5 Nano requires 1x H100 or 1x H200 in FP8, per its Hugging Face card. Mistral 5 Flash needs 8x H100, 4x H200, 2x B200, or 2x B300. Mistral recommends its vLLM fork for Flash inference. The [Mistral model page](https://docs.mistral.ai/models/mistral-5-flash) lists `N/A` for GPU RAM in gigabytes.

### Where is Mistral 5 available, and what is its status?

Mistral 5 Nano and Flash are in Public Preview on the Mistral API, under the model IDs `mistral-5-nano` and `mistral-5-flash`. Weights are published on Hugging Face. Both models are also available on OpenRouter and to all paid users in [Mistral Vibe](/en/resources/articles/mistral-vibe-reviews). Mistral has not announced a general availability date.

Weighing Mistral 5 Nano, Flash, and a closed model for your stack? [Book a call with The Vibe Company](https://cal.com/stangirard/thevibecompany).
