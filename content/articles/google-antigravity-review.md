---
title: "Google Antigravity: should you switch for Gemini 4 Neon?"
seoTitle: "Google Antigravity: should you switch for Gemini 4 Neon?"
seoDescription: "Should you switch to Google Antigravity? My answer after a real project with Gemini 4 Neon: the plan that opens it, the limits, and when to say no."
slug: google-antigravity-review
translationKey: google-antigravity-review
language: en
summary: "Should you switch to Google Antigravity? Yes, for Gemini 4 Neon. My verdict after a real project shipped to production, the plan that opens Neon, the limits written in the official docs, and the cases where Claude Code or Cursor remain the better pick."
publishedAt: 2026-11-30
complexity: intermediate
topics: Google Antigravity, AI Agents, Claude Code, Cursor
author: stan-girard
coverImage: /images/resources/google-antigravity-avis/cover-mascotte.webp
coverAlt: "The Vibe Company mascot floats weightless, a controller in its hands, surrounded by small robot agents"
ogImage: /images/resources/google-antigravity-avis/cover-mascotte.webp
---

Yes, for Gemini 4 Neon: Google AI Pro opens it, but I pay for Google AI Ultra, the plan with the highest quota. My verdict: "I found Neon incredible. It's an extremely capable model that handles long-running tasks very well." (translated from French) Google Antigravity is Google's agentic development platform.

That leaves the price. I pay for "a 200 Antigravity subscription" (translated from French): that is Google AI Ultra. You may not want to go that far just to judge Google Antigravity. To settle it, here is a real project, in production the same day, then what each plan opens and the limits written in the documentation.

*Updated 30 November 2026. Facts read that day in the official Antigravity documentation and on blog.google. Prices in US dollars, as the sources show them.*

## Gemini 4 Neon: the real reason to switch to Antigravity

What tips the balance is Neon. In my verdict, the sentence that matters for a team is the second one: Neon "handles long-running tasks very well". A long-running task is one the agent carries alone, over time.

Google announced Gemini 4 Neon on 18 November 2026 on [blog.google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/), and [the Antigravity changelog](https://antigravity.google/docs/changelog/) lists it as available since that same 18 November. Not a single day behind the announcement.

On 22 November 2026, the top three places on [LMArena Text](https://lmarena.ai/leaderboard/text), a public ranking of models, went to three Gemini 4 models, Neon among them.

A verdict is not enough: I had to see it hold on a real project.

## What Neon did on a real project

On 28 November, I handed Neon, in Antigravity, the redesign of The Vibe Company's 6 offer pages, in French and in English. That makes 12 URLs to rework in one go, and about 39 minutes of compute for the agent.

The result arrived as [PR #412](https://github.com/The-Vibe-Company/website/pull/412). A PR is the request to change the site, reviewed before it goes live. This one shows the size of the work: 29 files, +3,855 and -3,275 lines. CI, the automatic checks run on every PR, went green. After my written OK, the PR went in as a squash merge, and the site was in production the same day. The 12 URLs return 200, the code of a page that displays normally.

Two things snagged.

The first snag came at launch. Twice, the `gemini-4-neon-high` variant was refused with the error `invalid_request`. The run went ahead on `gemini-4-neon`. The cause is not established. The result described here is that of `gemini-4-neon`, without the `high` thinking level.

The second snag came after the merge. A review found 2 French pages where the title and the H1 differed: the security page and the HDS health page. The title shows in the browser tab and in Google, the H1 at the top of the page. [PR #413](https://github.com/The-Vibe-Company/website/pull/413) fixed both the same day. Green CI had not seen that gap. The review found it. That is why the trial I suggest further down ends with a reread of the diff, the list of changed lines.

What remains is to see which plan opens Neon.

## Which Antigravity plan opens Gemini 4 Neon?

Neon is neither in the free plan nor in Google AI Plus: it opens with paid Google AI Pro, Google AI Ultra or Gemini Enterprise. [The models page](https://antigravity.google/docs/models/) says so, and the table follows [the pricing page](https://antigravity.google/pricing/), read on 30 November 2026.

| Plan | Listed price (USD) | Quota | Neon? |
| --- | --- | --- | --- |
| Free (personal Google Account) | $0/month | Baseline quota, refreshed weekly | No |
| Google AI Pro (paid) | Not shown on the pricing page | Refreshed every 5 hours, higher weekly limits | Yes |
| Google AI Ultra | Not shown on the pricing page | Highest, refreshed every 5 hours, maximum weekly limits | Yes |
| Business, via Google Cloud | Standard/Plus from $30 per seat per month, or pay-as-you-go with a $0 seat fee, billed on consumption | Pooled seat credits ($10/month on Standard, $15/month on Plus) or consumption billing | Yes, with Gemini Enterprise |

Between Pro and Ultra, what changes is the quota. Weekly limits are higher for Pro, maximum for Ultra. The pricing page gives no figure. So Pro opens Neon with less headroom than Ultra. My Ultra subscription does not tell you what Pro can hold on a long task.

A free trial of Google AI Pro does not show Neon as it is. The pricing page warns that trials may receive a lower quota and fewer models. [The plans page](https://antigravity.google/docs/plans/) describes a lower quota than paid Pro gets.

For a team that wants to do [vibe coding in a company](/en/custom-ai-app-development), the blocking point is the account. Pro and Ultra require a personal Google Account, and [the Workspace docs](https://antigravity.google/docs/workspace/) state that Google Workspace plans include no Antigravity plan. With your company addresses, what remains is the Business plan via Google Cloud: from $30 per seat per month, or billed on consumption as pay-as-you-go.

On my Ultra subscription, "I can't use it all up […] even though I'm going all in" (translated from French): volume did not hold me back, the documentation sets other limits.

## The limits that can make the answer no

Three limits in the documentation can reverse the answer, even with Neon.

The first concerns the quota itself. [The plans page](https://antigravity.google/docs/plans/) writes that usage limits are "subject to modification". It states that neither BYOK nor your own endpoint is currently supported: you cannot plug in your own model access to raise those limits. The quota that was enough for me in November is not a commitment from Google.

The second concerns automation. [The FAQ](https://antigravity.google/docs/faq/) intends `agy -p`, the Antigravity CLI command that runs a prompt with no interface, for direct scripting and CI. Wrapping `agy` inside a third-party agent or application is not supported under consumer plans. If you have built your own [agent harness](/en/resources/articles/enterprise-agent-harness), an in-house tool that launches agents for you, those plans are not meant to feed it.

The third targets company accounts. The integrated browser agent opens your pages and verifies a visual fix before finishing a task. [The docs](https://antigravity.google/docs/browser/) roll it out to personal Google Accounts and call it "Not yet available for business or enterprise accounts". A team that came in through Google Cloud or Gemini Enterprise has to do without it for now.

If one of them blocks you, the question becomes: which other tool to pick?

## Antigravity, Claude Code or Cursor: which one to pick?

Claude Code or Cursor take the lead back exactly where those limits block. Three situations, each with its tool.

1. **An in-house tool launches your agents.** Take Claude Code. Its [documentation](https://code.claude.com/docs/en/overview) describes an Agent SDK to build your own agents, with control over orchestration, tool access and permissions. I covered the steps of a [Claude Code enterprise rollout](/en/resources/articles/claude-code-enterprise-rollout) in another article.
2. **Your team lives on Google Workspace, with no Google Cloud project and no Gemini Enterprise.** Take Cursor Teams. [Cursor's pricing page](https://cursor.com/pricing) lists it from $30 per user per month, with SAML/OIDC SSO and centralized billing and administration. With Antigravity you would be left with personal accounts, and no admin controls for your organization.
3. **You want to pick models from several vendors.** Take Cursor. [Its documentation](https://cursor.com/docs) lists models from several vendors, including Claude Fable 5.2, GPT-5.6 Sol, Grok 4.7 and Gemini 4 Neon.

Changing tools does not cost you your rules: Antigravity reads an `AGENTS.md` file, and Claude Code can read an existing `AGENTS.md`.

If none of these situations is yours, run the trial. Open a repository in worktree mode, where the agent works in an isolated Git worktree. Run `/plan` on a real ticket: the agent explores the repository without changing anything and hands you a plan to review. Set your deny rules, for example `command(sudo)`. Then reread the diff. On my project, the review found what green CI had let through. If the trial has to become an [enterprise AI agent POC](/en/ai-agents-in-production), settle the account question first.

For everything else, my answer holds: open Neon with Google AI Pro at least, run it on a real ticket, reread the diff.

## FAQ

### Is Antigravity free?

Yes, Google Antigravity has a $0 per month plan with no subscription, according to [its pricing page](https://antigravity.google/pricing/) read on 30 November 2026. That plan comes with a baseline quota refreshed weekly. Going by the list on that page, Gemini 4 Hydrogen is the only model left on it after the removals dated 30 November 2026. Gemini 4 Neon is not part of it.

### Does Antigravity work with a Google Workspace account?

Yes, but a Google Workspace account only gets a limited starter quota in Antigravity, because Workspace plans include no Antigravity plan, according to [the docs](https://antigravity.google/docs/workspace/). Google AI Pro and Ultra require a personal Google Account. With a Workspace address, the pricing page gives three routes: a personal account, pay-as-you-go on your own Google Cloud project, or Gemini Enterprise.

### Is a Google AI Pro trial enough to judge Neon?

No, a Google AI Pro trial is not enough to judge Gemini 4 Neon. According to the Antigravity pricing page, Neon needs a paid Google AI Pro plan, or a trial tied to an eligible premium device.

If you want to scope this trial on one of your repositories, [book a call](https://cal.com/stangirard/thevibecompany).
