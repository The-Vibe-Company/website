---
title: "Grok 5: beta release, access, price and benchmarks compared"
seoTitle: "Grok 5: beta release, access, price and benchmarks compared"
seoDescription: "Grok 5 came out in beta on December 31, 2026: who can use it, API pricing, its score of 60 on Artificial Analysis, and how it compares with Claude and GPT."
slug: grok-5-beta
translationKey: grok-5
language: en
summary: "SpaceX Super Intelligence released Grok 5 in beta. Access, pricing, benchmarks and what it is worth for a business compared with Claude, GPT and Gemini."
publishedAt: 2026-12-31
dateModified: 2027-01-01
complexity: beginner
topics: AI Models, AI News, xAI
author: stan-girard
coverImage: /images/resources/grok-5/cover.webp
coverAlt: "Metal capsule behind a glass panel, examined with a magnifying glass"
ogImage: /images/resources/grok-5/cover.webp
---

SpaceX Super Intelligence released Grok 5 in beta on December 31, 2026. Closed beta testers and Ultra subscribers have access. SpaceX reserves the API for selected enterprise teams. With 60 points on the Artificial Analysis Intelligence Index, Grok 5 trails Claude Opus 5.6, Claude Fable 5.2 and GPT-6.3 Astra.

The beta is still closed. You might see Grok in the app while your coding agent can’t reach it at all. Before you hand over a bug fix, check your team’s access and the cost per task.

*Updated January 1, 2027.*

## What is Grok 5?

In its [launch announcement](https://x.ai/news/grok-5), SpaceX introduces Grok 5 as an AI model for coding, engineering and knowledge work. It accepts text and images.

Take a display bug. You could attach a screenshot, paste in the code and ask Grok to suggest a fix. It replies in text.

SpaceX picked Manhattan for a much larger demonstration. The company shows Grok reconstructing more than 45,000 buildings from photographs, lidar scans and city data.

SpaceX describes Grok as a looped transformer with 1.8 trillion parameters. Training took 11 days, according to the company, which used 220,000 NVIDIA graphics processors to train the model on 100 trillion tokens.

On the [AI model releases](/en/data/ai-model-releases) calendar, Grok 5 follows Grok 4.7, which came out on September 21, 2026. At 02:01 Paris time on December 31, [Elon Musk](https://x.com/elonmusk/status/2138440381725319215) said a small group could already try the beta. The [@SpaceXSI announcement](https://x.com/SpaceXSI/status/2138737888007487986) came at 21:43.

## Who can try Grok 5 today?

According to the [beta page](https://grok.com/grok-5-beta), closed beta testers and Ultra subscribers can use Grok 5 today. Already paying for Ultra? Look in the model picker, says [@grok](https://x.com/grok/status/2138743514615697896).

The [Ultra plan](https://grok.com/plans) costs $200 a month. You can also apply for an invitation. Select “Request beta” and sign in with your Grok account. Applying doesn’t guarantee access. According to [9to5Mac](https://9to5mac.com/2026/12/31/grok-5-beta-access/), beta testers can try Grok in Grok Build too.

If you run [AI agents in production](/en/ai-agents-in-production), check your team’s access to the API, the interface your software uses to call Grok. Ultra alone won’t do it.

SpaceX chooses which enterprise teams get API access during the beta. Everyone else will find `grok-5-beta` missing from the list. If your company is a customer, ask your account team about joining.

## What does the API cost and how much context fits?

SpaceX cuts API rates by 50% during the beta, according to the [Grok 5 model card](https://docs.x.ai/developers/models/grok-5-beta). Your rate depends on the size of your prompt.

SpaceX measures that size in tokens. Below 256,000 tokens, the price per million drops from $2 to $1 for input and from $6 to $3 for output. For any input the model can reuse from its cache, you pay $0.10 per million tokens instead of $0.20.

Say the code you paste in brings your prompt to 256,000 tokens. The rates double immediately. SpaceX applies those rates to the entire request, including the answer.

Capacity is a separate limit. The context window holds both your prompt and the reply, with room for 576,000 tokens in total according to SpaceX. The company plans to offer a million tokens of context at three times the standard price after the beta.

## Which benchmarks favor Grok 5?

On the Intelligence Index from [Artificial Analysis](https://artificialanalysis.ai/articles/grok-5), Grok 5 scores 60 at both high and max reasoning effort. The index combines nine evaluations. Artificial Analysis puts the gain over Grok 4.7 at 25 points.

If you’re comparing [AI model benchmarks](/en/data/ai-model-benchmarks) for knowledge work, AA-Briefcase tests how agents handle those tasks. At max effort, Grok leads that test with an Elo rating of 1,822, according to Artificial Analysis.

SpaceX says Grok 5 outperforms every publicly available model on engineering tests from SpaceX and Tesla. On TeslaBench, the company reports 85.3% for Grok 5 max and 82.7% for Claude Opus 5.6 max.

For GNC Eval, SpaceX drew on guidance, navigation and control problems its engineers faced. The company reports 94.8% for Grok 5 high there, up from 33.1% for Grok 4.7 high.

Opus pulls ahead elsewhere. SpaceX gives Opus max 73.7% on Terminal-Bench 4.1 against 67.7% for Grok max. On DeepFinance, Opus scores 77.6% against Grok’s 63.1%.

On HLE-Diamond, SpaceX reports 60.2% for Grok 5 max. Opus 5.6 max reaches 75.9%, GPT-6.3 Astra max scores 73.9% and Gemini 4 Neon xhigh gets 71.3%.

## What are the first reactions to Grok 5 on X?

On X, people who got early access to Grok 5 showed off games they said they’d built with it. Elon Musk shared most of those posts. [Jason Ginsberg](https://x.com/JasonBud/status/2138740997534212226), [Netto Farah](https://x.com/nettofarah/status/2138746628949639177) and [Fatih Arslan](https://x.com/fatih/status/2138746436816666768) list SpaceXSI as their employer on X. [Yun-Ta Tsai](https://x.com/yunta_tsai/status/2138757094245318975) lists Tesla.

Ginsberg says Grok even used city permit records to figure out where to put scaffolding in its recreation of Manhattan. Farah says he built his racing game, Grand Detour, in a single session. Arslan says he sent Grok around 90 messages to steer development of his card game, Ultora. He’s still working on it.

[SemiAnalysis](https://x.com/SemiAnalysis_/status/2138743160742289667) puts Grok 5 at 59.3% on GDPx Cybersecurity, the highest score of any general-purpose model on its leaderboard. When [SemiAnalysis](https://x.com/SemiAnalysis_/status/2138743162076033420) leaves out cybersecurity, biology and alignment, Grok 5 ranks fourth at 27.8%.

Asana’s [Trevin Chow](https://x.com/trevin/status/2138757442515476783) said the beta still wasn’t widely available even to Ultra subscribers. [Adam Holter](https://x.com/AdamHoltererer/status/2138779947195916392) said he’d upgraded to Ultra specifically to try Grok 5. He was still waiting for access.

## Is Grok 5 worth trying alongside Claude, GPT and Gemini at work?

If your team has API access, try Grok 5 at high reasoning effort first. It has the lowest cost per task among these models on the January 1, 2027 [Artificial Analysis leaderboard](https://artificialanalysis.ai/leaderboards/models).

| Model and reasoning effort | Artificial Analysis score | Cost per index task |
| --- | ---: | ---: |
| Claude Opus 5.6 Max | 65 | $11.54 |
| Claude Fable 5.2 Max | 62 | $32.67 |
| GPT-6.3 Astra Max | 61 | $9.33 |
| Grok 5 High | 60 | $2.98 |
| Gemini 4 Neon Xhigh | 59 | $10.79 |

The context figures differ. The [Artificial Analysis model page](https://artificialanalysis.ai/models/grok-5) gives Grok 5 a window of 500,000 tokens. SpaceX lists 576,000 for input and output combined.

Grok also finishes sooner on these tasks. Artificial Analysis clocks Grok 5 high at 4.6 minutes per task, Astra at 17.9 minutes and Gemini at 24.2 minutes. Opus takes 27.2 minutes.

Why start with high? You can choose low, medium, high or max in the API. It defaults to medium. In the Artificial Analysis tests, moving from high to max raised the cost per task from $2.98 to $6.97. The score stayed at 60.

If you’re weighing [Claude vs ChatGPT for business](/en/resources/articles/claude-vs-chatgpt-for-business), give each model the same display bug. Time each one until you get a patch you’d accept. Count the cost of every attempt.

Use the same check if you broaden the comparison to [Claude Sonnet 5.6 vs Opus 5.6](/en/resources/articles/claude-sonnet-5-6-vs-opus-5-6) or add [Kimi K3.2 Flash](/en/resources/articles/kimi-k3-2-flash-review-pricing-benchmarks) to your shortlist. That way you’re comparing the cost of a fix you’d actually use.

## When will SpaceX open Grok 5 to everyone?

As of January 1, 2027, SpaceX hasn’t announced when it will open Grok 5 to the public. [Elon Musk](https://x.com/elonmusk/status/2138741860680306908) expects the version with a million tokens of context in a few days.

Check the beta page for changes to individual access. For the coding agent, look for the model in your team’s API list. Still missing? The [model catalog](https://docs.x.ai/docs/models) recommends Grok 4.7 for coding, text and reasoning until your team gets access.

## FAQ

### Is Grok 5 released?

Yes, SpaceX Super Intelligence released the Grok 5 beta on December 31, 2026. It follows Grok 4.7 and handles tasks such as coding and engineering. To try the model today, you need an Ultra subscription or an invitation to the closed beta.

### Who can use Grok 5?

Ultra subscribers and closed beta participants can use Grok 5. To request an invitation, visit the beta page and sign in with your Grok account. For API access, SpaceX picks participating enterprise teams separately. Buying Ultra alone won’t give your software access.

### What does Grok 5 cost?

An Ultra subscription includes Grok 5 and costs $200 a month. During the beta, SpaceX charges $1 per million input tokens, $0.10 per million cached input tokens and $3 per million output tokens through the API. At 256,000 prompt tokens, rates double across the entire request.

### Is Grok 5 better than Claude, GPT or Gemini?

With a score of 60 on the Artificial Analysis Intelligence Index, Grok 5 high beats Gemini 4 Neon xhigh at 59. Claude Opus 5.6 max, Claude Fable 5.2 max and GPT-6.3 Astra max all score higher. Grok costs less per task on that index than any of those models.

### When will Grok 5 be available to everyone?

As of January 1, 2027, there’s no announced date for general access to Grok 5. You can request a beta invitation, though SpaceX hasn’t said when to expect a reply. Elon Musk’s estimate of a few days concerns the version with a million tokens of context.

[Talk to Stan Girard about your AI agent project](https://cal.com/stangirard/thevibecompany)
