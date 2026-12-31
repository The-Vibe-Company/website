---
title: "Grok 5 beta: what Elon Musk announced and what is missing"
seoTitle: "Grok 5 beta: what Elon Musk announced and what is missing"
seoDescription: "Grok 5 has been in a limited beta since December 31, 2026, according to Elon Musk. What his post says, how to read the benchmark claim, and what is missing."
slug: grok-5-beta
translationKey: grok-5
language: en
summary: "Elon Musk announced a Grok 5 beta open to a select number of users. What his post says, what it leaves out, and where public access stands."
publishedAt: 2026-12-31
complexity: beginner
topics: AI Models, AI News, xAI
author: stan-girard
coverImage: /images/resources/grok-5/cover.webp
coverAlt: "Metal capsule behind a glass panel, examined with a magnifying glass"
ogImage: /images/resources/grok-5/cover.webp
---

Grok 5 is still in limited beta. In a December 31, 2026 post, Elon Musk said a small group of users could try the model and flag problems. He gave no public release date. The developer docs still point to Grok 4.7.

*Updated December 31, 2026.*

## What did Elon Musk announce about Grok 5 on December 31?

Elon Musk (@elonmusk) gave the new model a name, Grok 5, and said testing was already underway. He published his [post on X](https://x.com/elonmusk/status/2138440381725319215) at 02:01 Paris time on December 31, 2026.

Here is the full post: “The new Grok model is now exceeding all publicly released frontier models on some real-world Tesla/SpaceX engineering benchmarks and keeps getting better. Makes sense to call it Grok 5. We have opened up usage of Grok 5 beta to a select number of users for feedback on what rough edges still need to be addressed.”

The news about access comes in the last sentence. Musk wants the people trying the beta to tell him which problems still need fixing.

Musk gave no instructions for joining the beta and didn’t explain the selection criteria. At the time of writing, he hadn’t added anything to the thread.

## Can the public use Grok 5 or call it through the API?

Grok 5 isn’t open to the public. The [model documentation](https://docs.x.ai/docs/models) gives developers no public API identifier for the beta.

Say you run [AI agents in production](/en/ai-agents-in-production) and want to see if Grok can sort refund requests. Your software sends each message through an interface called an API. To try the beta, your developer needs the identifier that tells the API which model to use.

Open the catalog. The “Latest” label sits beside Grok 4.7, which [The Defiant](https://thedefiant.io/frontier/ai/musk-says-grok-5-beta-is-open-to-a-select-group-of-users) also identifies as the flagship public API model. The [API release notes](https://docs.x.ai/developers/release-notes) end on December 14, 2026. There’s no entry for Grok 5.

## What do the Tesla and SpaceX benchmarks tell you?

Elon Musk says Grok 5 beats all publicly released frontier models on some engineering tests at Tesla and SpaceX. These benchmarks compare models on tasks drawn from real engineering work.

Read “all” and “some” together. In Musk’s account, “all” refers to the leading models available to the public. “Some” limits the claim to particular tests. Musk names neither the tests nor the competitors. He gives no scores. That leaves the size of the gap unknown.

[Crypto Briefing](https://cryptobriefing.com/musk-grok-5-beta-select-users/) couldn’t independently verify the results. As the publication points out, tests built around engineering work at Musk’s companies may tell you little about everyday tasks.

For the refund agent, you might scan a list of [AI model benchmarks](/en/data/ai-model-benchmarks) for a test that involves sorting customer messages. Musk’s post gives no indication whether any of the tests involved that kind of work.

## Which details are still missing from the announcement?

Musk explains why he opened the beta. His post and the public catalog still leave you without a price or a way to call Grok 5 from your software.

| What was announced | What’s missing |
| --- | --- |
| Musk calls the model Grok 5 | An official model page |
| A select group has beta access | Selection criteria and sign-up instructions |
| Musk cites internal Tesla and SpaceX benchmarks | Test names and methods |
| Musk says Grok 5 leads public frontier models on some tests | Scores and the names of competing models |
| Musk wants feedback on remaining problems | A public release date and pricing |
| The documentation still lists Grok 4.7 as the latest model | A public API identifier for Grok 5 |

## When will Grok 5 launch and where should you check?

Musk hasn’t set a public release date. The latest model announcement on the [xAI news page](https://x.ai/news) dates to September 21, 2026. It introduces Grok 4.7.

Earlier in December, Musk had announced a timetable for Grok 4.8. On [December 18, 2026](https://x.com/elonmusk/status/2133743338071212488), he wrote: “Grok 1.7T is in RL and releases next week as Grok 4.8.”

On [December 24, 2026](https://x.com/elonmusk/status/2136222634945790377), Musk announced a change of model for Grok 4.8: “We decided to go with the 1.8T looped model for Grok 4.8, as it far outperformed the 1.7T unlooped.” In the same post, he added: “Will release at least a beta version of it shortly after Christmas.”

On [December 29, 2026](https://x.com/elonmusk/status/2137710054447194571), Musk replied to Polymarket about the next Grok model: “Just beta testing within SpaceX, Tesla and trusted partners”.

Check the date on search results, too. In France on December 31, the top results for Grok 5 still pointed to articles from November 2026 saying the model hadn’t launched. Those stories predate the beta.

If you track [AI model releases](/en/data/ai-model-releases) for models such as Grok and [Kimi K3.2 Flash](/en/resources/articles/kimi-k3-2-flash-review-pricing-benchmarks), record who got access on the day of each announcement. For Grok, leave the public launch date open.

## What can a product team prepare while it waits?

You can pick the messages you’d send to Grok 5 if it becomes available through the API. Keep the same examples handy if you’re comparing [Claude vs ChatGPT for business](/en/resources/articles/claude-vs-chatgpt-for-business).

Take a pair of refund requests. One customer wants a refund. Another wants to know when a refund will arrive. Decide where your agent should route each message before you look at any model’s answers.

If you’re already comparing [Claude Sonnet 5.6 vs Opus 5.6](/en/resources/articles/claude-sonnet-5-6-vs-opus-5-6), leave the Grok 5 price and score columns blank. When you have a public API identifier, send those same messages to the model. See if it can tell a follow-up from a new request.

Until then, check three pages: [Musk’s post](https://x.com/elonmusk/status/2138440381725319215), [the model documentation](https://docs.x.ai/docs/models) and [the API release notes](https://docs.x.ai/developers/release-notes). As of December 31, 2026, none gives an identifier, a price or a date for Grok 5.

## FAQ

### Has Grok 5 been released?

Only beta participants have access to Grok 5, according to Elon Musk’s December 31, 2026 announcement. He wants their help finding problems with the model. For developers looking for a public option, Grok 4.7 remains the flagship in the API catalog.

### What is the Grok 5 release date?

There’s no announced date for a public Grok 5 release. December 31, 2026 is the date Elon Musk said a small group already had access to the beta. The xAI news page has yet to publish an announcement about the model.

### Who can use the Grok 5 beta?

Elon Musk says a select group can use the Grok 5 beta to flag problems that still need fixing. He didn’t describe the selection criteria. If you want to join the test, his announcement gives no instructions for requesting access.

### Is Grok 5 better than other models?

The available evidence doesn’t establish an overall lead for Grok 5. Musk says it outperforms other leading public models on some internal Tesla and SpaceX engineering tests. He gives no scores and names none of the models he’s comparing it with.

### What is the latest public version of Grok?

As of December 31, 2026, the developer docs list Grok 4.7 as the latest public version. The xAI news page introduced that model on September 21, 2026. Developers looking for Grok 5 won’t find it in the public API catalog.

[Discuss your AI agent project with Stan Girard](https://cal.com/stangirard/thevibecompany)
