---
title: "Grok 5 beta: what Elon Musk announced and what is missing"
seoTitle: "Grok 5 beta: what Elon Musk announced and what is missing"
seoDescription: "Grok 5 is still in a limited beta after SpaceX’s official announcement on December 31, 2026. Who gets access, API prices, benchmarks and release dates."
slug: grok-5-beta
translationKey: grok-5
language: en
summary: "SpaceX Super Intelligence has officially launched the Grok 5 beta. Who can try it, what the API costs and what Artificial Analysis measured."
publishedAt: 2026-12-31
dateModified: 2026-12-31
complexity: beginner
topics: AI Models, AI News, xAI
author: stan-girard
coverImage: /images/resources/grok-5/cover.webp
coverAlt: "Metal capsule behind a glass panel, examined with a magnifying glass"
ogImage: /images/resources/grok-5/cover.webp
---

Grok 5 is still in a limited beta. Elon Musk announced it early on December 31, 2026, and SpaceX Super Intelligence, formerly xAI, officially launched the beta that evening. The API now has a price. SpaceX hasn’t set a date for opening Grok 5 to everyone.

*Updated December 31, 2026.*

## What did Elon Musk announce about Grok 5 on December 31?

Elon Musk (@elonmusk) gave the new model a name, Grok 5, and said testing was already underway. He published his [post on X](https://x.com/elonmusk/status/2138440381725319215) at 02:01 Paris time on December 31, 2026.

Here is the full post: “The new Grok model is now exceeding all publicly released frontier models on some real-world Tesla/SpaceX engineering benchmarks and keeps getting better. Makes sense to call it Grok 5. We have opened up usage of Grok 5 beta to a select number of users for feedback on what rough edges still need to be addressed.”

The news about access comes in the last sentence. Musk wants the people trying the beta to tell him which problems still need fixing.

In that first post, Musk didn’t say how to join the beta or how users were selected. At the time of the first check, he hadn’t added anything to the thread.

### The official announcement that evening

At 21:43 Paris time on December 31, the official @SpaceXSI account published [its own post about Grok 5](https://x.com/SpaceXSI/status/2138737888007487986). The company claims Grok 5 beats all other frontier models on real-world SpaceX and Tesla engineering benchmarks. It also cites a score of 60 on Artificial Analysis and concludes that SpaceX is now among the top three “Super Intelligence” companies.

On the same day, SpaceX published “Introducing Grok 5” in [an announcement on its website](https://x.ai/news/grok-5). People willing to give feedback can apply for access.

## Can the public use Grok 5 or call it through the API?

Grok 5 isn’t open to everyone. The [model documentation](https://docs.x.ai/docs/models), updated on December 31, 2026, now gives the API identifier `grok-5-beta`. During the beta, only selected enterprise teams can use the model through the API.

In the app, the [closed beta page](https://grok.com/grok-5-beta) lets you request access. According to [9to5Mac](https://9to5mac.com/2026/12/31/grok-5-beta-access/), Ultra subscribers already have access. Others have to apply. They need to sign in with a Grok account.

Say you run [AI agents in production](/en/ai-agents-in-production) and want to see if Grok can sort refund requests. Your software sends each message through an interface called an API. To try the beta, your developer passes that identifier to the API.

If your team doesn’t have beta access, the docs still recommend Grok 4.7 for text, reasoning and code. [The Defiant](https://thedefiant.io/frontier/ai/musk-says-grok-5-beta-is-open-to-a-select-group-of-users) described Grok 4.7 as the flagship public API model after Musk’s first post. The [API release notes](https://docs.x.ai/developers/release-notes) don’t mention Grok 5 yet. The latest entry is from December 14, 2026.

### What does Grok 5 cost?

For requests under 256,000 tokens, the [Grok 5 developer page](https://docs.grok.com/developers/models/grok-5-beta) lists a price of $2 per million input tokens and $6 per million output tokens. SpaceX takes 50% off during the beta. The discounted prices are $1 for input and $3 for output. A token is a piece of text that the model reads or writes.

Longer requests cost more. Once a request reaches 256,000 tokens, the rates double for every token in that request. During the beta, that means $2 per million input tokens and $6 per million output tokens.

## What do the Tesla and SpaceX benchmarks tell you?

Elon Musk says Grok 5 beats all publicly released frontier models on some engineering tests at Tesla and SpaceX. These benchmarks compare models on tasks drawn from real engineering work.

Read “all” and “some” together in that first post. In Musk’s account, “all” refers to the leading models available to the public. “Some” limits the claim to particular tests. Musk names neither the tests nor the competitors. He gives no scores.

SpaceX has since described two of those tests. TeslaBench asks the model to work like a Tesla engineer on embedded software for vehicles and Optimus. SpaceX reports 85.3% for Grok 5 Beta on max, compared with 82.7% for Claude Opus 5.6 on max. The other test, SpaceX GNC Eval, uses navigation and control problems that engineers faced when designing reusable rockets. SpaceX says Grok 5 scored highest among the frontier models it tested.

After Musk’s first post, [Crypto Briefing](https://cryptobriefing.com/musk-grok-5-beta-select-users/) couldn’t independently verify the results. As the publication points out, tests built around engineering work at Musk’s companies may tell you little about everyday tasks.

### What score does Artificial Analysis give Grok 5?

In [its analysis published on December 31, 2026](https://artificialanalysis.ai/articles/grok-5), Artificial Analysis gives Grok 5 a score of 60 on its Intelligence Index, on both high and max settings. Version 5.1.1 of this index combines 9 evaluations. SpaceX cited the same score.

In the [Artificial Analysis leaderboard checked on December 31, 2026](https://artificialanalysis.ai/leaderboards/models), three other models score higher: Claude Opus 5.6 (max) with 65, Claude Fable 5.2 (max) with 62 and GPT-6.3 Astra (max) with 61. Just behind Grok 5, Gemini 4 Neon (xhigh) and Claude Sonnet 5.6 (max) have 59.

Artificial Analysis says Grok 5 scores 25 points higher on its index than Grok 4.7. The image attached to SpaceX’s post also shows tests where the new model trails. On HLE-Diamond, a reasoning test, Grok 5 scores 60.2%, compared with 75.9% for Claude Opus 5.6.

For the refund agent, you might scan a list of [AI model benchmarks](/en/data/ai-model-benchmarks) for a test that involves sorting customer messages. These scores don’t tell you how Grok 5 will handle your own customers’ requests.

## Which details are still missing from the announcement?

SpaceX has published the beta’s access rules and prices. The public release date is still missing.

| What was announced | What’s missing |
| --- | --- |
| SpaceX Super Intelligence officially launches Grok 5 in beta on December 31, 2026 | A date for public release and the end of the beta |
| The app lets users request access to the closed beta | Selection criteria and how long a response takes |
| The API offers `grok-5-beta` to selected enterprise teams | API access for all developers |
| During the beta, the API costs $1 per million input tokens and $3 per million output tokens, under 256,000 tokens | A Grok 5 entry in the API release notes |
| SpaceX claims to lead its engineering tests, including TeslaBench | Independent verification of those engineering tests |
| Artificial Analysis gives Grok 5 a score of 60 on its Intelligence Index | A consistent context window: 576,000 tokens in the docs, 500,000 according to Artificial Analysis |

## When will Grok 5 launch and where should you check?

SpaceX hasn’t set a date for opening Grok 5 to the public. Grok 5 has headed the [SpaceX Super Intelligence news page](https://x.ai/news) since December 31, 2026. The previous model announcement introduced Grok 4.7 on September 21, 2026.

Earlier in December, Musk had announced a timetable for Grok 4.8. On [December 18, 2026](https://x.com/elonmusk/status/2133743338071212488), he wrote: “Grok 1.7T is in RL and releases next week as Grok 4.8.”

On [December 24, 2026](https://x.com/elonmusk/status/2136222634945790377), Musk announced a change of model for Grok 4.8: “We decided to go with the 1.8T looped model for Grok 4.8, as it far outperformed the 1.7T unlooped.” In the same post, he added: “Will release at least a beta version of it shortly after Christmas.”

On [December 29, 2026](https://x.com/elonmusk/status/2137710054447194571), Musk replied to Polymarket about the next Grok model: “Just beta testing within SpaceX, Tesla and trusted partners”.

On December 31, 2026, Musk announced the beta at 02:01 Paris time, and SpaceX Super Intelligence officially launched it that evening. At 21:59, Musk replied to Artificial Analysis: “The 1M context Grok 5 is cooking and will be released in a few days” ([reply on X](https://x.com/elonmusk/status/2138741860680306908)). He means the one-million-token version. SpaceX’s announcement says this long context will cost three times the standard price after the beta.

Check the date on search results, too. On the morning of December 31, the top results in France for Grok 5 still pointed to articles from November 2026 saying the model hadn’t launched. Since then, Musk announced the beta and SpaceX confirmed it.

If you track [AI model releases](/en/data/ai-model-releases) for models such as Grok and [Kimi K3.2 Flash](/en/resources/articles/kimi-k3-2-flash-review-pricing-benchmarks), record who got access on the day of each announcement. For Grok, leave the public launch date open.

## What can a product team prepare while it waits?

You can pick the messages you’d send to Grok 5 if your team gets access through the API. Keep the same examples handy if you’re comparing [Claude vs ChatGPT for business](/en/resources/articles/claude-vs-chatgpt-for-business).

Take a pair of refund requests. One customer wants a refund. Another wants to know when a refund will arrive. Decide where your agent should route each message before you look at any model’s answers.

If you’re already comparing [Claude Sonnet 5.6 vs Opus 5.6](/en/resources/articles/claude-sonnet-5-6-vs-opus-5-6), add both the beta price and the list price for Grok 5. Once your team has API access, send those same messages to the model. See if it can tell a follow-up from a new request.

For further news, check [SpaceX’s official announcement](https://x.ai/news/grok-5), [the model documentation](https://docs.x.ai/docs/models) and [the API release notes](https://docs.x.ai/developers/release-notes). As of December 31, 2026, the first two describe the beta’s terms. None of the three gives a date for opening Grok 5 to everyone.

## FAQ

### Has Grok 5 been released?

No, Grok 5 remains in beta. SpaceX Super Intelligence officially announced the beta on the evening of December 31, 2026, after Elon Musk’s first post earlier that day. During the beta, the API is limited to selected enterprise teams.

### What is the Grok 5 release date?

There’s no announced date for a public Grok 5 release. On December 31, 2026, Musk first announced the beta at 02:01 Paris time, and SpaceX published its official post at 21:43. Musk says the one-million-token version will come in a few days, without saying whether everyone will get it.

### Who can use the Grok 5 beta?

Elon Musk first opened the beta to a select group of users. You can now request access on the [closed beta page](https://grok.com/grok-5-beta). According to 9to5Mac, Ultra subscribers have access. For the API, SpaceX limits Grok 5 to selected enterprise teams.

### Is Grok 5 better than other models?

Grok 5 is among the higher-scoring models measured by [Artificial Analysis on December 31, 2026](https://artificialanalysis.ai/leaderboards/models), with a score of 60. Claude Opus 5.6, Claude Fable 5.2 and GPT-6.3 Astra score higher on the same index. SpaceX claims a lead on its engineering tests.

### What is the latest public version of Grok?

As of December 31, 2026, the developer docs recommend Grok 4.7 to developers without access to the Grok 5 beta. The news page introduced Grok 4.7 on September 21, 2026, and Grok 5 on December 31, 2026. Grok 5 appears in the API catalog as `grok-5-beta`.

[Discuss your AI agent project with Stan Girard](https://cal.com/stangirard/thevibecompany)
