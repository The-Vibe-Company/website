---
title: "Hermes Agent for business: what it does, why I left it"
seoTitle: "Hermes Agent for business: what it does, why I left it"
seoDescription: "Hermes Agent, the open-source agent by Nous Research: skills, prices read on December 10, 2026, local setup, and why my team left it for Grok Bot."
slug: hermes-agent-for-business
translationKey: hermes-agent
language: en
summary: "What Hermes Agent does according to Nous Research, what its skills system promises, why my team left it for Grok Bot, the prices read on December 10, 2026, the hardware for a local model and the choice against OpenClaw and a hosted agent."
publishedAt: 2026-12-10
complexity: intermediate
topics: AI Agents, Skills, AI Operations
author: stan-girard
coverImage: /images/resources/hermes-agent/cover-mascotte.webp
coverAlt: "The Vibe Company mascot next to a pile of month-end files, between a winged agent and a cloud agent"
ogImage: /images/resources/hermes-agent/cover-mascotte.webp
---

Hermes Agent is an open-source AI agent (MIT license) from Nous Research that creates and improves its skills, according to its maker. It runs on your machine, a server or the cloud. Worth testing if choosing your model and hosting it yourself matters to you. My team never got one useful task out of it and moved to Grok Bot.

Yet those skills had drawn my team to Hermes, after OpenClaw. Hermes stumbled on basic tasks, such as gathering all the files needed to run payroll at the end of the month.

What follows sets my experience against what Nous Research documents, then compares Hermes Agent, OpenClaw and a hosted agent in a table.

*Updated December 10, 2026.*

## What exactly is Hermes Agent?

Hermes Agent is an AI agent published by Nous Research under the MIT license. An AI agent is a program that hands a task and some tools to an LLM, a large language model, then lets it chain the steps.

Its repository dates from July 2025 and had 269,770 stars on GitHub on December 10, 2026. [Version 1.0.0](https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.0), named "The Olympus Release", came out on December 8, 2026. Its release notes announce a redesigned desktop app and web app. Hermes now starts at login and adds a messaging channel without a restart.

The model stays your choice. The README lists Nous Portal, OpenRouter, OpenAI or your own endpoint, and the `hermes model` command switches between them. Messaging goes through a single gateway, the program that links the agent to Telegram, Discord, Slack, WhatsApp and Signal.

You pick the machine too. The README lists six terminal backends, meaning six places where the agent runs its commands, including your own machine, Docker and SSH.

Hermes also ships a scheduler. You describe a daily report or a nightly backup in plain language, and the task runs unattended, per the README. The agent can also spawn isolated subagents for parallel work, the principle behind [AI agent orchestration](/en/resources/articles/ai-agent-orchestration).
## What does the Hermes skills system promise?

According to Nous Research, Hermes creates skills from experience and improves them during use. Its README presents it, in substance, as the only agent with a built-in learning loop. That is the maker's claim.

A skill is a document of instructions that the agent loads when the task calls for it. Another guide connects [skills and MCP servers](/en/resources/articles/mcp-skills-webmcp-explained). Per [the skills documentation](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills), Hermes skills follow the open agentskills.io standard and all live in the `~/.hermes/skills/` folder. The agent stores the ones it writes there, and it can modify or delete any of them.

Memory, for its part, fits in two bounded files. The documentation caps `MEMORY.md` at 2,200 characters, about 800 tokens, and `USER.md` at 1,375 characters, about 500 tokens. A token is a fragment of a word, the unit a model counts text in.

For my team, that was the argument. It has invested a lot in skills, so an agent with a skills system was extremely relevant.

One question remains that the promise does not settle. Who reviews a skill the agent rewrote alone? By default the agent writes skills freely, the documentation says. The `skills.write_approval: true` setting holds every write for review. You approve it with `/skills approve` or drop it with `/skills reject`. Without that review, you are back to [skills shipped on gut feel](/en/resources/articles/claude-code-skills-ship-on-gut-feel).

The Hermes Business offer goes further. According to [its official page](https://hermesagent.com/business), it publishes the skills any member builds to the team library, where everyone's agent finds them. Sharing of that kind calls for [skills governance](/en/resources/articles/claude-code-skills-governance).

The agent still has to finish the task.

## Why did my team leave Hermes?

[TO PROVIDE: Stan's answer pending, how long the team tested Hermes and what exactly it missed on month-end payroll]

Basic tasks did not go through. At times, as I put it in French, "en cacahuète" (roughly: haywire).

Put your own agent through the same test. Before judging it on its promises, give it a real, basic task. See whether it finishes it end to end.

The other trap is losing time configuring tasks that bring nothing. Measure the ones that bring value first, for example with the grid for deciding [which processes to automate first](/en/resources/articles/ai-automation-which-processes-first).

One note, for fairness. My experience predates version 1.0.0, published on December 8, 2026. The team had already moved.

## What did Grok Bot do better?

With Grok Bot, my team got an agent that works, for far less setup. It launched in beta on August 11, 2026. My team tested it: "ça marchait du feu de Dieu", roughly "it worked wonderfully".

One reason: on password management, they "got it right" (translated from French). [Per its documentation](https://docs.grok.com/grok-bot/computer-and-apps), a Bot that needs to sign in first looks for a login in Vault, then in a connected password manager such as 1Password. Failing that, it asks you through a secure form. Vault and the form fill the logins in without the Bot seeing them.

The rest is about time. The team spends far less time on setup and loses far less of it. The person-time saved pays for itself. My view (translated from French): "Grok Bot completely blew the competition away". Today it runs the sending of receipts and invoices into Pennylane, The Vibe Company's accounting tool.

That choice has trade-offs.

- Grok Bot is a subscription, and you cannot use your own models with it. Its [security FAQ](https://docs.grok.com/grok-bot/security-faq) confirms it: customers get no model picker.
- The Bots' computers run in the United States, with no on-premises deployment.
- Every Bot of a given user shares the same computer, logins and files included.

The current Hermes documentation describes a password vault too. Hermes encrypts passwords on the machine and injects them into the page, without the model seeing them. My experience predates the current version.

OpenClaw, for its part, lets you pick your model, including a local one. The guide [OpenClaw for business](/en/resources/articles/openclaw-for-business) covers its setup and security. My agents run on Grok Bot, for now.

## Hermes Agent pricing: what do you pay?

The Hermes Agent software is free and open source, under the MIT license. You pay only for LLM usage at the provider you choose, and a local model costs nothing to run, per the FAQ in its documentation.

Nous Research also sells plans. On [the official site](https://hermes-agent.nousresearch.com/), on December 10, 2026, they were listed in dollars. Free is at $0 with pay as you go, Plus at $20 per month, Super at $100 per month, Ultra at $200 per month. Paid plans include usage in Hermes Agent, access to more than 200 models, built-in tools and one cloud agent.

For a team, the Hermes Business page describes one central balance, with a spending cap per member. Read on December 10, 2026, it shows no amount.

Free says nothing about setup time. That is the time my team stopped losing when it moved to Grok Bot.

## Which hardware does Hermes Agent need locally?

To run Hermes with a local model served by Ollama, the documentation asks for 8 GB of RAM as a minimum and recommends 32 GB or more. The minimum is for models labelled 3B, the recommendation for 27B models and above. A graphics card is not required.

Installation takes one command on Linux, macOS or WSL2. The next two pick the model and diagnose issues.

```bash
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash
hermes model
hermes doctor
```

In the terminal, `hermes model` then "Local models" installs the engine, downloads the model and starts it. Once the model is downloaded, nothing leaves your computer: no account, no API key, no network access. With Ollama, run `hermes setup`, choose "Custom Endpoint" and enter the address `http://localhost:11434/v1`.

For a real task, the point that matters is tool calling: the model triggers an action, such as editing a file or running a command. A model that lacks it can only chat, the Ollama guide warns. Among the models it lists, only `gemma4:31b` has reliable tool calling, and it needs 24 GB of RAM or more. So a model without tool calling will not carry any real task through to the end.

If you come from OpenClaw, Hermes can import your configuration. The `--dry-run` option shows what would be imported without changing anything.

```bash
hermes plugins install agent-importers
hermes import-agent openclaw --dry-run
hermes import-agent openclaw
```

The import takes the `SOUL.md` persona file, memories, the skills you created, the command allowlist and messaging settings, [the migration guide](https://hermes-agent.nousresearch.com/docs/guides/migrate-from-openclaw) says. API keys only follow with the `--migrate-secrets` option.

## Hermes, OpenClaw or a hosted agent: which one to choose?

Between Hermes Agent, OpenClaw and a hosted agent such as Grok Bot, the choice depends on what you want to keep in your own hands. The table draws on the Hermes and Grok Bot documentation read on December 10, 2026, and the OpenClaw column comes from the guide linked above.

| Criterion | Hermes Agent | OpenClaw | Hosted agent (e.g. Grok Bot) |
| --- | --- | --- | --- |
| Where it runs | Your machine, a VPS, a GPU cluster or its maker's cloud | Your machine or your server | A computer in the cloud, in the United States |
| Models | Your choice: Nous Portal, OpenRouter, OpenAI, your own endpoint or a local model | Hosted or local, your choice (Ollama, LM Studio, vLLM) | Chosen by the service, with no model picker |
| Skills | Created and improved by the agent, according to Nous Research; agentskills.io standard | Markdown files; read a third-party skill before enabling it | A task that works is saved as a skill, per its documentation |
| Passwords | Local vault, per the current documentation; the model does not see them | Secret Store, with values not encrypted at rest | Vault, 1Password or Secure Form; the Bot does not see them |
| Public price | Free software (MIT); plans from $0 to $200 per month on the official site on December 10, 2026 | MIT, no paid tier | Limited to subscribers of some SuperGrok and Cursor plans, in beta |
| Who it suits | You want to choose the model and keep your skills on your side | You are ready to configure, with a machine dedicated to the agent | You want no machine to maintain |

Hermes is the better pick in three situations.

- Choosing your model matters to you, including a local one.
- Your skills must stay in an open format, stored on your side, with a shared library for the team.
- You need your own server. Above 500 people, Nous Research also offers on-premises or private cloud deployment.

A hosted agent wins in two others.

- You want no machine to maintain at all.
- The service has to handle sign-ins and passwords itself.

Either way, judge on the same trial: a basic task, finished end to end.

## FAQ

### Is Hermes Agent free?

Yes. The Hermes Agent software is free and open source under the MIT license, and you pay only for LLM usage at your provider, per its documentation. On December 10, 2026, the official site also listed paid plans, from $20 to $200 per month.

### Who develops Hermes Agent?

Nous Research develops Hermes Agent. Its license file reads "Copyright (c) 2025 Nous Research", and its GitHub repository dates from July 2025.

### Does Hermes Agent run on Windows?

Yes. According to its README, Hermes Agent supports Windows natively, with the PowerShell command `iex (irm https://hermes-agent.nousresearch.com/install.ps1)`. The Linux command also works in WSL2.

### Can Hermes Agent import an OpenClaw configuration?

Yes. Once you install the `agent-importers` plugin, the `hermes import-agent openclaw` command imports the persona, memories, your skills and messaging settings. The `--dry-run` option shows a preview without changing anything.

### Does Hermes Agent manage passwords?

Yes, according to its current documentation: Hermes Agent encrypts passwords on the machine and injects them into the page without the model seeing them. The version 1.0.0 release notes also mention Bitwarden and 1Password for filling logins. My team used Hermes before that version, released on December 8, 2026.

## Need an agent that gets through month-end?

Hermes Agent is worth testing if you insist on choosing your model, including a local one, and on keeping your skills on your machine. If you first want a basic task to run with no machine to maintain, look at a hosted agent: that is what my team chose. The Vibe Company helps SMEs and mid-caps put [AI agents in production](/en/ai-agents-in-production), from POC to the daily run. Budgets range from €10,000 to €300,000 or €400,000 depending on scope.

If you are hesitating between Hermes Agent and a hosted agent for a specific task, [book a call with me](https://cal.com/stangirard/thevibecompany).
