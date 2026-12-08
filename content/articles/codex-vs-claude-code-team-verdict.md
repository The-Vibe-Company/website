---
title: "Codex vs Claude Code: verdict from a team that pays for both"
seoTitle: "Codex vs Claude Code: verdict from a team that pays for both"
seoDescription: "Codex vs Claude Code for a team: official prices as of December 8, 2026, one AGENTS.md read by both agents, and three cases where one tool is enough."
slug: codex-vs-claude-code-team-verdict
translationKey: codex-vs-claude-code
language: en
summary: "Why my team keeps both Codex and Claude Code, what makes them work on the same repositories (one AGENTS.md, two skills folders), the official prices of December 8, 2026 and three situations where one tool is enough."
publishedAt: 2026-12-08
complexity: intermediate
topics: Claude Code, AI Agents, Engineering
author: stan-girard
coverImage: /images/resources/codex-vs-claude-code/cover-mascotte.webp
coverAlt: "The Vibe Company mascot hands tickets to two coding terminals set side by side on one desk"
ogImage: /images/resources/codex-vs-claude-code/cover-mascotte.webp
---

Codex vs Claude Code: neither wins everywhere. In late November 2026, my setup under test gives orchestration and the front end to Opus 5.5, an Anthropic model, and the back end to Sol 6.2, an OpenAI model. On my team, everyone has a Claude Code subscription and a Codex subscription, at 200 € per month each.

On December 8, 2026, ChatGPT and Perplexity gave the opposite answer to the same question: don't pay for both by default, start with a pilot. That advice is right for some teams. Mine made the other choice. Pay for both if your team already routes its tasks between several agents and keeps a shared `AGENTS.md`. Otherwise, start with the tool from the vendor you already pay, then test the other one on a real task.

Next come the official prices, the setup that lets two agents work in one repository, then three situations where one tool is enough.

*Updated December 8, 2026.*

## What is the difference between Codex and Claude Code?

Codex and Claude Code are two coding agents: AI software that reads a project, edits files and runs commands for you. Codex comes from OpenAI, and its usage is part of a ChatGPT plan. Claude Code comes from Anthropic, and every paid Claude plan includes it.

A few words from the table. A sandbox is an isolated zone with restricted access. `AGENTS.md` is an instructions file the agent reads. A skill is a procedure the agent loads when the task calls for it.

| Criterion | Codex | Claude Code |
| --- | --- | --- |
| Vendor and access | OpenAI, usage included in the ChatGPT plan | Anthropic, included in all paid Claude plans |
| Surfaces | Web, CLI, IDE extension, desktop app, iOS | Terminal, IDE, desktop app, browser |
| Cloud work | Codex Cloud, one workspace per task | Cloud sessions, GitHub repository cloned into an isolated virtual machine |
| Instructions file | `AGENTS.md` | `CLAUDE.md`, or `AGENTS.md` when there is no `CLAUDE.md` |
| Repository skills | `.agents/skills` | `.claude/skills` |
| Pull request review | GitHub review generally available, GitLab in preview | Code Review (Team, Enterprise); GitHub Action on any paid plan |
| Local sandbox by default | No network access, writes limited to the workspace | Off by default, turned on with `/sandbox` |
| Entry level | Free $0, Go $8, Plus $20 per month | Pro $20 per month, or $17 with the annual subscription |
| Individual top tier | Pro at $100, $200 or $500 per month | Max $100, Ultra $200 per month |

Prices are in US dollars, as of December 8, 2026, from [the Codex pricing page](https://learn.chatgpt.com/docs/pricing) and [the Claude one](https://claude.com/pricing). They are before tax on the Claude side; the Codex page does not mention tax. The Codex Free and Go cards mention the desktop app alone. The detail of the Claude plans, team seats included, is in the article on [Claude Code pricing](/en/resources/articles/claude-code-pricing).

The prices look alike and settle nothing. The files, though, differ: instructions, skills and sandbox have different names and different defaults. Until someone aligns them, two agents in one repository follow two sets of rules.

First question: who does what.

## Which model for which task on my team?

I split by model, not by tool: this setup says nothing about which tool runs which model.

My last published split dates from May 28, 2026. It compared Claude Opus 4.7 and Codex with GPT-5.5. Opus was for clarifying intent or [challenging a plan](/en/resources/articles/claude-code-plan-mode), Codex for executing a long multi-file task. My conclusion at the time: "This is not model religion. It is routing." That article built on [DeepSWE](/en/resources/articles/why-codex-felt-better-than-claude-deepswe), a model benchmark in a standardized environment that did not pit Codex CLI against Claude Code.

My most recent split dates from late November 2026, by model and by role, and I really do work this way every day.

The orchestrator, the agent that breaks the work down and launches sub-agents, runs on Opus 5.5. The front-end sub-agents, the ones building screens, are on Opus 5.5 too, which in my opinion is very good for the front end. The back-end ones are on Sol 6.2, an OpenAI model, in my opinion better for the back end. Every 10 pull requests, a sub-agent on Fable, another Anthropic model, judges the direction, to avoid spending too much on Opus. Status published in late November: in test for about two weeks, result unknown so far. The [Armada](/en/portfolio/armada) page presents the tool that launches these sub-agents.

One limit applies to both tools. Opus is my pick for the front end, and the front end is still the weak point of coding agents. In my experience, new components and new pages go badly most of the time. Back-end work and performance iterations go very well, because the model can measure its own output.

This split goes with two subscriptions per person. That leaves the bill to justify.

## Why pay for two subscriptions at 200 € per month?

My answer is speed. Each person on the team has a Claude Code subscription and a Codex subscription, at 200 € per month per subscription, plus Antigravity, a third coding agent. My team takes the top plan each time. In my own words, translated from French: it lets the team move very, very fast.

At The Vibe Company, about 20 to 30 agents run almost 24 hours a day, with two in-house tools, Armada and OpenBoard. My vibe coding guide gives that figure.

Armada, an open-source tool under the MIT licence, gives public proof of it. Its CLI launches a coding agent in a sandbox, picked at each launch with the `--agent claude|codex|opencode|antigravity` option: one task can go to Claude Code, the next to Codex.

At Anthropic, Claude and Claude Code draw from the same usage pool. At OpenAI, ChatGPT Work and Codex share pricing, credits and usage limits. Deduction from the two pages: two subscriptions, two separate pools.

For a team new to agents, the single-tool pilot that ChatGPT and Perplexity recommend is still a good start. If you keep both, the question turns practical: two agents, one repository.

## Can one repository serve both agents?

Yes, if you align two things: the instructions file and the skills.

**The instructions file.** `AGENTS.md` gives the agent the project's conventions, for example the command to run before opening a pull request. According to [the Codex documentation](https://learn.chatgpt.com/docs/agent-configuration/agents-md), Codex reads `AGENTS.md` files before doing any work, from the project root down to the current directory.

Claude Code has its own file, `CLAUDE.md`. It also reads `AGENTS.md` directly, from version 2.1.277, [its documentation](https://code.claude.com/docs/en/memory) says. One condition applies: no `CLAUDE.md` or `CLAUDE.local.md` in the working directory or above it.

Here is the trap. If your repository holds both files, Claude Code reads `CLAUDE.md` alone by default. Codex reads `AGENTS.md`. Your two agents then follow two rulebooks, and nobody decided it.

The Claude Code docs give the fix. Keep `AGENTS.md` as the single file and import it from `CLAUDE.md`, with the Claude-specific instructions below the import line:

```markdown
@AGENTS.md

## Claude Code

Use plan mode for changes under `src/billing/`.
```

Another route: the "Project instructions" setting, with the value `claude-md-and-agents-md`. Claude Code then reads both files together. One gap remains. Claude Code does not read `AGENTS.override.md`, which Codex checks for before `AGENTS.md` in each directory.

**The skills.** Each skill sits in a folder, around a `SKILL.md` file. Codex and Claude Code follow the same open standard, Agent Skills. The folders differ. Codex scans `.agents/skills`, per [the Codex skills docs](https://learn.chatgpt.com/docs/build-skills). For Claude Code, a project skill lives in `.claude/skills/<skill-name>/SKILL.md`, per [the Claude Code ones](https://code.claude.com/docs/en/skills).

Both docs accept a skill folder that is a symlink. In principle, you can write a skill once and expose it to both agents. That is a deduction from the two docs: test it on your repository.

Two folders mean two places where a skill can drift. The article on [skills governance](/en/resources/articles/claude-code-skills-governance) says who writes, who approves and who retires. The sandbox needs the same alignment, since its defaults differ (see the table). The guide to [rolling out Claude Code in the enterprise](/en/resources/articles/claude-code-enterprise-rollout) covers permissions, managed settings and the pilot.

## Which is better, Codex or Claude Code?

Neither, in absolute terms. The answer depends on the task and on your code.

The test that counts runs on your repositories. Take a real task. Give it to both agents with the same `AGENTS.md`. Compare what is ready to merge.

That test can also conclude that one tool is enough for you.

## When is one tool enough?

In three situations, a single subscription is enough.

1. **Your company already pays for ChatGPT Business.** That plan gives access to ChatGPT and Codex. It costs $20 per user per month, billed annually from 2 users, or $25 billed monthly. Start with Codex, which your developers already have.
2. **Your company is already on Claude Team or Enterprise.** A Team Standard seat costs $20 per month billed annually, or $25 billed monthly, and it includes Claude Code. Begin with Claude Code, which your developers already have.
3. **You want automatic pull request review on an individual subscription.** With Codex, GitHub review is generally available, and the $20 Plus card lists automatic code review. With Claude, Code Review with no workflow to write requires Team or Enterprise; on Pro, Max or Ultra, review goes through the Claude Code GitHub Action workflow. For that need, either one is enough on its own.

If your question is about the chat assistant for every employee, the comparison [Claude or ChatGPT for the whole company](/en/resources/articles/claude-vs-chatgpt-for-business) answers it.

## FAQ

### Is Codex included in ChatGPT?

Yes. According to the Codex pricing page, ChatGPT Work and Codex share pricing, credits and usage limits, and the ChatGPT plan includes a usage allowance.

### What is OpenAI's equivalent of Claude Code?

Codex. Like Claude Code, Codex runs from the terminal, in an IDE and in the cloud. The Codex CLI is open source, in the openai/codex repository.

### Do Codex and Claude Code read the same instructions file?

Yes, on one condition. Codex reads `AGENTS.md`. So does Claude Code, from version 2.1.277, if the repository has no `CLAUDE.md` or `CLAUDE.local.md`; otherwise, an `@AGENTS.md` line in `CLAUDE.md` imports it.

### What do Codex and Claude Code cost per month?

As of December 8, 2026, in US dollars: from $0 to $500 per month for Codex, from $20 ($17 billed annually) to $200 for Claude Code, depending on the plan detailed in the table. Claude prices exclude tax; the Codex page says nothing on that point.

### Is Claude Code included in the Claude Pro subscription?

Yes. Anthropic's pricing page states that Claude Code is included in all paid plans, Pro among them, and left out of the Free plan.

## Should you really pay for both?

It depends on your team and on a test in your repositories. The Vibe Company, an [AI agency in Paris](/en/ai-agency-paris), helps SMEs and mid-sized companies choose their first use cases and trains their teams on their own workflows. Project budgets run from 10,000 € to 300,000 or 400,000 € depending on scope.

If you are weighing Codex, Claude Code or both for your team, [book a call with me](https://cal.com/stangirard/thevibecompany).
