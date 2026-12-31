---
title: "Claude Code pricing: plans, Team seats and API cost (2026)"
seoTitle: "Claude Code pricing: plans, Team seats and API cost (2026)"
seoDescription: "Claude Code pricing in 2026: Pro $17, Team $20 to $125, API $150 to $250 per developer per month (Opus 5.6, Sonnet 5.6). 10-developer math and 5-hour limit."
slug: claude-code-pricing
translationKey: claude-code-pricing
language: en
summary: "The four ways a team can pay for Claude Code, the bill worked out for 10 developers from the official pages of December 25, 2026, what pushes it up and the settings that hold the budget."
publishedAt: 2026-12-01
dateModified: 2026-12-25
complexity: intermediate
topics: Claude Code, AI Adoption, Engineering
author: stan-girard
coverImage: /images/resources/claude-code-prix/cover-mascotte.webp
coverAlt: "The Vibe Company mascot weighs a stack of seat cards against a chest of token coins, in front of a row of laptops"
ogImage: /images/resources/claude-code-prix/cover-mascotte.webp
---

Claude Code pricing in 2026: Pro costs $17 a month billed annually, and a Team seat costs $20 to $125 a month, before tax. On the API, Anthropic reports an average of $150 to $250 per developer per month. For 10 developers, the monthly bill runs from $170 on annual Pro subscriptions to $2,500 on the API.

The trap sits in the Enterprise plan. It has a 20-seat minimum. A team of 10 pays for 20, so 20 x $20 = $400 a month before usage. On December 1, 2026, asked about 10 developers, Perplexity (sonar-reasoning-pro) priced self-service Claude Enterprise at $200 a month, or $2,400 a year, plus API usage. The 20-seat minimum had dropped out of the math. The same day, ChatGPT answered that Anthropic doesn't clearly publish the Premium seat price. That price is public.

*Updated December 25, 2026. Prices in USD, excluding tax, checked on Anthropic's official pages on December 25, 2026. The 10-developer totals are my own math.*

## Which plans include Claude Code?

Every paid Claude plan includes Claude Code. The Free plan doesn't. For a team, [Anthropic's pricing page](https://claude.com/pricing) leaves four ways to pay.

- **Individual subscriptions.** Pro costs $17 a month with the annual subscription ($200 billed up front) or $20 billed monthly. Max costs $100 a month, for 5 times Pro usage, with $100 a month in API credits. Ultra costs $200 a month, for 10 times Pro's weekly usage, with $200 a month in API credits. Max and Ultra are billed monthly.
- **Team seats**, for teams of 2 to 150 people. A Standard seat costs $20 a month billed annually, or $25 billed monthly. A Premium seat costs $100 billed annually, or $125 billed monthly, for 5 times the usage of a Standard seat. Team includes up to $500 a month in pooled API credits.
- **Enterprise.** A seat costs $20 a month, billed annually, with a 20-seat minimum. Usage is billed on top, at API rates.
- **The API, through a Console account.** No seat: you pay for the tokens you use. The [API price list](https://platform.claude.com/docs/en/about-claude/pricing) shows Claude Opus 5.6 at $4 per million input tokens and $20 per million output tokens, with cache hits at $0.20. Claude Sonnet 5.6 sits at $2 and $10, cache hits at $0.10. Claude Haiku 5.5 sits at $0.10 and $0.50 for prompts up to 100,000 tokens, then $0.50 and $2.50 over that. Claude Fable 5.2, for long-horizon agentic work, sits at $8 and $40. The API has no free tier.

Through Amazon Bedrock, Google Cloud or Microsoft Foundry, Claude Code is billed per token to your cloud account. I leave that case aside.

These seats cover chat too. If your question is about the assistant, the [Claude vs ChatGPT for business](/en/resources/articles/claude-vs-chatgpt-for-business) comparison answers it. This page is about the seats that write code.

## Claude Code pricing: what do 10 developers pay?

For 10 developers, the calculated monthly bill runs from $170 on annual Pro subscriptions to $2,500 on the API, at the top of the average Anthropic publishes.

| Plan | Official price (before tax, read on December 25, 2026) | Math for 10 developers, per month | What it covers |
| --- | --- | --- | --- |
| Pro (individual) | $17 a month billed annually ($200 up front) or $20 billed monthly | 10 x $17 = $170, or 10 x $20 = $200 | Claude Code included, limits shared with chat, no organization to manage, Fable paid with usage credits |
| Max (individual) | $100 a month | 10 x $100 = $1,000 | 5 times Pro usage, $100 a month in API credits, Fable included up to half of the weekly limit |
| Ultra (individual) | $200 a month | 10 x $200 = $2,000 | 10 times Pro's weekly usage, no 5-hour limit for verified accounts, $200 a month in API credits |
| Team Standard | $20 per seat per month billed annually, $25 billed monthly | 10 x $20 = $200, or 10 x $25 = $250 | Claude Code and Cowork, more usage than Pro, central billing and administration, SSO, up to $500 a month in pooled API credits |
| Team Premium | $100 per seat per month billed annually, $125 billed monthly | 10 x $100 = $1,000, or 10 x $125 = $1,250 | 5 times the usage of a Standard seat |
| Enterprise | $20 per seat per month, billed annually, 20-seat minimum, plus usage at API rates | 20 x $20 = $400 in seats, plus usage | Everything in Team, plus user and org spend limits, SCIM, audit logs |
| API (Console account) | Per token. Average reported by Anthropic: $150 to $250 per developer per month | 10 x $150 = $1,500 to 10 x $250 = $2,500 | No seat, spend limits per workspace |

The prices come from Anthropic's pages. The totals are my multiplications.

The Enterprise row hides a trap. With the 20-seat minimum, a team of 10 pays $400 a month before the first token. Suppose its usage looks like the published average. You would add $1,500 to $2,500, so $1,900 to $2,900 a month. That is a what-if, to be replaced by your measured usage.

You can mix both Team seat types in one team. An example: 7 Standard seats and 3 Premium seats, billed annually, come to 7 x $20 + 3 x $100 = $440 a month. A Premium seat costs 5 times a Standard seat, for 5 times the usage. Keep it for the people who keep hitting the limit.

## Subscription or API: which model fits?

A seat makes spend predictable. The API makes it proportional to usage. You manage either a ceiling or a meter.

**With a Team seat**, each member gets a usage allowance. According to the [Claude Code cost documentation](https://code.claude.com/docs/en/costs), it resets on a rolling five-hour window and on a weekly window. Its size depends on the seat type. It is shared with Claude chat and [Cowork](/en/resources/articles/claude-cowork-for-business). Anthropic publishes no fixed message count. Usage inside the allowance isn't metered in dollars.

When a member reaches the limit, they wait for the reset or move to a higher plan. Third option: the admin turns on usage credits, which let members keep working past the allowance at standard API rates. The admin then sets spend limits.

**With an individual subscription**, the rule is the same. Free, Pro and Max have a limit every 5 hours and a limit every week. Ultra is the exception: for verified accounts, the 5-hour limit goes away. The weekly limit stays.

These plans also carry API credits. Max includes $100 a month, Ultra $200. Team includes up to $500 a month, pooled across members. On Max, Fable is included up to half of the weekly limit. On Pro, Fable is paid with usage credits.

**With the API**, there is no allowance. Claude Code bills the tokens used. The same documentation gives the average seen across enterprise deployments: around $13 per developer per active day, and $150 to $250 per developer per month. For 90% of users, the cost stays below $30 per active day.

One piece of advice from that page belongs in your budget. Plan more for a coding seat than for a chat seat. Each Claude Code turn carries file contents, tool calls and multi-step reasoning. One debugging session can consume more than a day of chat.

My advice comes down to two cases. If you have to announce a fixed amount, start with Team seats and leave usage credits off at first. If you want to measure real usage before you commit, open a Console workspace with a spend limit. The two combine. Claude Code meters each developer according to the method they signed in with.

## What drives the bill up?

The bill climbs with the model you pick, the length of sessions and the number of agents. On an API or cloud plan, Anthropic writes, unexpectedly high spend usually traces back to long sessions that were never cleared, or to Opus left as the default model.

**The model.** At list price, Opus 5.6 costs twice as much as Sonnet 5.6, for input and for output. Fable 5.2 costs twice as much as Opus 5.6. According to Anthropic, Sonnet handles most coding tasks well. Opus is for complex architectural decisions and multi-step reasoning. A switch to Opus also applies to the subagents that inherit the session's model.

**Long sessions.** Claude Code sends the full conversation with every request. A one-line question, asked in a session open since the morning, still draws usage for the whole history.

**Agents.** Every subagent sends its own requests, on top of the main conversation's. Agent teams go further: several Claude Code instances, each with its own context window. Their token usage is roughly proportional to team size. Anthropic cites about 7 times more tokens than a standard session when teammates run in plan mode.

### What I see on my own projects

I work with a lot of agents. In a voice note recorded in French on November 27, 2026 (my translation, here and below), I said: "That's how I work now: it lets me have between 5 and 25 agents running at the same time per project." I described that agent fleet step by step. At that scale, the model choice weighs on every agent.

The setup I test every day: the orchestrator on Opus 5.5, the frontend on Opus 5.5, the backend on an OpenAI model. Every 10 PRs, a subagent judges the direction, so as not to burn too many Opus tokens. I sum it up like this: "the judge only gives its opinion". I told the story of that [AI agent orchestration](/en/resources/articles/ai-agent-orchestration) setup in another article. This setup is still a test, on my own projects. It says nothing about your team's budget.

One line is missing from Anthropic's price list: the machine. Running 10 agents locally overheats my computer. I run them in sandboxes, at boat.dev or Modal. Those sandboxes cost money.

Plans have a cost too. For a long time, I asked for a plan before every piece of code. I then wrote skills to make those plans cheaper, and later moved the effort up to the ticket. I no longer read plans. The article on [Claude Code plan mode](/en/resources/articles/claude-code-plan-mode) explains why. Anthropic, for its part, recommends plan mode for complex tasks, to prevent expensive re-work when the first direction is wrong.

Last multiplier: the shared setting. "At a client, I had skills that were adopted by fifty people go to production just because the developer thought it made things better." A skill rolled out to fifty people runs on fifty seats. Whatever it consumes is multiplied accordingly. Before you roll out Claude Code skills, measure them.

## Which settings keep the budget in check?

The ceiling is set on the admin side, consumption on the developer side. The settings below come from the docs, in the order I would apply them.

1. **Start with a pilot.** Anthropic advises starting with a small group and establishing a baseline before a wider rollout. First step: [install Claude Code for a team](/en/resources/articles/claude-code-installation-teams) on that group's machines. The guide to a [Claude Code enterprise rollout](/en/resources/articles/claude-code-enterprise-rollout) then covers managed settings, permissions and that pilot.
2. **Set the ceiling on seats.** On Team, the seat allowance is the default ceiling. Once usage credits are on, set spend limits at the organization, group or member level. The spend report then shows estimated spend per user and per model, with a CSV export.
3. **On the Console, set workspace spend limits.** The Console dashboard shows spend per member.
4. **Have every developer run `/usage`.** The command shows the session's usage. On a subscription, it also attributes recent usage to skills, subagents, [plugins](/en/resources/articles/claude-code-plugins) and MCP servers.
5. **Clear the context with `/clear`** between unrelated tasks. Stale context wastes tokens on every message. `/compact` reads the conversation it summarizes: on a large context, that is a large request. `/clear` costs nothing.
6. **Switch models with `/model`**, or set the default model in `/config`. For subagents on simple tasks, the docs give `model: haiku`.
7. **Trim the context.** `/context` shows what is taking up space. `/mcp` lists the configured MCP servers, so you can disable the ones you don't use.
8. **Leave agent teams disabled** until the pilot has measured something. They are off by default and are enabled with `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`.
9. **With contracted rates, fill in `modelPricing`.** By default, Claude Code computes its estimates at list price. This managed setting aligns `/usage` with your rates, from version 2.1.242. It changes what Claude Code reports, and leaves what Anthropic charges untouched.

The docs give no savings percentage for these settings. Your pilot will give you yours.

These commands only help if developers use them. [Claude Code training](/en/resources/articles/claude-code-training) is the right moment to make them stick.

## What does a real enterprise rollout show?

At one client, the bill runs at about €80,000 a month for about 300 developers. That client is on the API. My math: €80,000 / 300 ≈ €267 per developer per month.

That is one client's order of magnitude. It holds for that client only. With [The Vibe Company, an AI agency in Paris](/en/ai-agency-paris), I support its software delivery with agents.

To know whether the spend pays off, measure the [ROI of your AI project](/en/resources/articles/measure-ai-project-roi) with metrics set before the pilot.

Go back to the table. Count your developers, pick a row, then run a pilot with a ceiling. At the end of the pilot, `/usage` and the spend report will tell you whether your team looks like Anthropic's average.

## FAQ

### Is Claude Code included in Claude Pro?

Yes. Claude Pro includes Claude Code, for $17 a month with the annual subscription or $20 billed monthly, before tax, according to claude.com/pricing on December 25, 2026. Claude Code shares the usage limits of the rest of the subscription.

### Is Claude Code free?

No. Claude's Free plan doesn't include Claude Code, and the Claude API has no free tier. You need a paid subscription (Pro, Max, Ultra, Team or Enterprise) or a Console account billed per token.

### What is the difference between Claude and Claude Code?

Claude is Anthropic's assistant, used in chat. Claude Code is its coding tool: each turn carries file contents, tool calls and multi-step reasoning. Claude's Free plan doesn't include Claude Code. Every paid plan (Pro, Max, Ultra, Team, Enterprise) includes it. On Pro, Claude Code shares the usage limits of chat.

### What is the 5-hour usage limit on Claude Code?

As of December 25, 2026, Claude Pro and Claude Max apply a usage limit every 5 hours and a limit every week. Max gives 5 times Pro usage on both windows. Claude Ultra, at $200 a month, removes the 5-hour limit for verified accounts and keeps a weekly limit, 10 times Pro's. Anthropic doesn't express these limits as a number of messages.

### Can you cap a team's spend?

Yes. On a Team plan, the seat allowance is Claude Code's default ceiling. Past it, the admin turns on usage credits and sets spend limits per organization, group or member. On the Console, limits are set per workspace.

### What does Claude Code Enterprise cost?

Claude Enterprise costs $20 per seat per month, before tax, billed annually, with a 20-seat minimum. Usage, Claude Code included, is billed on top at API rates. Anthropic also offers a tailored quote and doesn't publish its discount rates. Listed prices are in USD and don't include applicable tax.

If you want to cost out Claude Code for your team before you hand out access, [book a call](https://cal.com/stangirard/thevibecompany).
