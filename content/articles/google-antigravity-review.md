---
title: "Google Antigravity: Gemini 4 Neon and Google's comeback"
seoTitle: "Google Antigravity: Gemini 4 Neon and Google's comeback"
seoDescription: "Google Antigravity on 30 November 2026: I tested Gemini 4 Neon on a real project. Google's comeback in sourced numbers, plus the plans and the limits."
slug: google-antigravity-review
translationKey: google-antigravity-review
language: en
summary: "Google's comeback seen from Google Antigravity on 30 November 2026: my verdict on Gemini 4 Neon after a real project shipped to production, November's rankings and sources, the plans that give access to Neon, and the limits read in the official docs."
publishedAt: 2026-11-30
complexity: intermediate
topics: Google Antigravity, AI Agents, Claude Code, Cursor
author: stan-girard
coverImage: /images/resources/google-antigravity-avis/cover-mascotte.webp
coverAlt: "The Vibe Company mascot floats weightless, a controller in its hands, surrounded by small robot agents"
ogImage: /images/resources/google-antigravity-avis/cover-mascotte.webp
---

Google Antigravity, Google's coding agent platform, gives access to Gemini 4 Neon on Google AI Ultra, Google AI Pro and Gemini Enterprise. My verdict: "Overall, I found Neon incredible. It's an extremely capable model that handles long-running tasks very well." (translated from French) On 22 November, the top three on LMArena Text were Gemini 4 models.

I put it to the test on a real project: the redesign of The Vibe Company's 6 offer pages, in production the same day. It is also the model I'm using right now for "the Armada overhaul, and also improving Quivr". On compute, I found it "hugely generous in terms of Google compute": "I took a 200 Antigravity subscription, I can't use it all up […] even though I'm going all in" (quotes translated from French). This month, I had the impression of "a pretty impressive comeback by Google" (translated from French). I checked that impression, and the others, against November's rankings and announcements.

The date matters too: the docs schedule several models for removal today, the Claude 4.6 models among them. And on the redesign, two things went wrong.

*Updated 30 November 2026. Facts read that day in the official Antigravity documentation, on blog.google and in the rankings cited. Prices in US dollars, as the sources show them.*

## What is Google Antigravity in November 2026?

Google calls Antigravity its "agentic development platform": one coding agent you reach from four surfaces. [The home page](https://antigravity.google/) and [the docs](https://antigravity.google/docs/overview/) describe them like this:

- **Antigravity App**: the desktop application (macOS, Windows, Linux, Googlebook) where you manage several local agents in parallel.
- **Antigravity CLI** (`agy`): the terminal surface, where you run agents and follow background subagents.
- **IDE extensions**: VS Code, JetBrains, Visual Studio, Zed, Xcode and Eclipse, plus Android Studio in preview. There is a standalone Antigravity IDE too.
- **Antigravity SDK**: Python scripts to prototype your own agents on Antigravity's [agent harness](/en/resources/articles/enterprise-agent-harness).

They all run on the same harness, with asynchronous subagents, scheduled tasks and verification loops. The free plan covers all four.

Google says it builds for the professional in a large enterprise codebase as much as for the hobbyist vibe-coding in their spare time. [Vibe coding in a company](/en/custom-ai-app-development) raises other questions, starting with accounts and the bill. It all depends on the plan.

## Gemini 4 Neon in Antigravity: which plans include it?

Gemini 4 Neon, announced on 18 November 2026 on [blog.google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/), is available on Google AI Ultra, Google AI Pro (paid plans, or trials with eligible premium devices) and Gemini Enterprise. It isn't available on the Free and Google AI Plus plans. The free plan runs on Gemini 4 Hydrogen.

**Neon tops out at 512K in Antigravity.** The docs give a context window of up to 512K tokens, while the blog.google post announces 1 million tokens for the model. Neon has four thinking levels. In the CLI they are `low`, `medium`, `high` and `xhigh`, as in `--model gemini-4-neon-xhigh`. The Orchestrator option pairs two models: a planner plans and reviews, a faster executor edits, builds and tests.

The table follows [the pricing page](https://antigravity.google/pricing/) and [the models page](https://antigravity.google/docs/models/) as of 30 November 2026.

| Plan | Listed price (USD) | Quota | Key models |
| --- | --- | --- | --- |
| Free (personal Google Account) | $0/month | Baseline quota, refreshed weekly | Gemini 4 Hydrogen |
| Google AI Pro (paid) | Not shown on the Antigravity pricing page | Refreshed every 5 hours, higher weekly limits | Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen, Orchestrator, Claude Sonnet 5.5 and Claude Opus 5.5 (outside trials) |
| Google AI Ultra | Not shown on the Antigravity pricing page | Highest, refreshed every 5 hours | The same, with full access to partner models |
| Business, via Google Cloud | Standard/Plus from $30 per seat per month, or pay-as-you-go with a $0 seat fee, billed on consumption | Pooled seat credits ($10/month on Standard, $15/month on Plus) or consumption billing | Gemini 4 Neon, Carbon, Hydrogen; Orchestrator limited to Carbon and Hydrogen; Claude 5.5 after administrator opt-in, billed per token |

**Models are leaving today.** The docs flag Gemini 4 Argon, Gemini 3.8 Flash, GPT-OSS-120b and the Claude 4.6 models with a removal note: "Will be removed on November 30, 2026". The pages read this morning still list them. Going by the pricing page, one model then remains on the free plan: Gemini 4 Hydrogen.

**Your Google Workspace account is not enough.** [The docs are explicit](https://antigravity.google/docs/workspace/): Google Workspace plans include no Antigravity plan, no higher rate limits and no AI credits. An address on your own domain gets a limited starter quota, and both Pro and Ultra require a personal Google Account. That leaves three options:

1. **A personal Google Account.** It is the quickest, but your organization has no admin controls over it.
2. **A Google Cloud project on pay-as-you-go.** You pay per token, with no included quota.
3. **Gemini Enterprise.** It takes the longest: an administrator buys the licenses, turns on "AI developer tools" and assigns the seats.

### Which account for your team?

| Account | Admin control | Billing | Built-in browser | Default sandbox |
|---|---|---|---|---|
| Personal Google Account | None for your organization | Free plan, or Pro and Ultra, which require this account | Rolling out in the App | On in the App, off in the CLI (`--sandbox`) |
| Google Cloud project on pay-as-you-go | Not stated in the docs | Per token, no included quota | Not yet: local Chrome, version 144 or later | No preset turns it on |
| Gemini Enterprise | An administrator buys the licenses, turns on "AI developer tools" and assigns the seats | Per-seat licenses (Standard/Plus) or pay-as-you-go edition | Not yet: local Chrome, version 144 or later | No preset turns it on |

## Google's comeback: what do November 2026's numbers say?

My November impressions, against the sources:

| My impression | What the sources say | Dated evidence |
|---|---|---|
| Google has made a comeback | Confirmed on LMArena, nuanced on Artificial Analysis | Gemini 4 podium on LMArena Text on 22 November; Neon at 62, behind Claude Fable 5.2 (65), on the Artificial Analysis index read on 30 November |
| OpenAI is taking hits | Half true | GPT-6.2 Astra number two on the Artificial Analysis index at launch on 17 November, no gain on the Coding Agent Index |
| Anthropic is a bit behind | Half true | Claude Opus 5.5 fifth on LMArena Text on 22 November; Claude Fable 5.2 first on the Artificial Analysis index read on 30 November |
| The Chinese labs are falling back because of the fight against distillation | Lag measured, cause not established | Average lag of seven months since 2023 per Epoch AI (analysis of 2 January 2026); no source ties it to distillation |

**Google: top on LMArena, joint second on the overall Artificial Analysis index.** On 22 November 2026, the top three models on [LMArena Text](https://lmarena.ai/leaderboard/text) were Gemini 4 models: Carbon (1,527), Argon (1,520) and Neon (1,512, tied with Muse Wonder). On 18 November, Google announced Neon as "#1 overall" on the Artificial Analysis Coding Agent Index (58.6), according to [its post](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/). On the [overall Artificial Analysis index](https://artificialanalysis.ai/leaderboards/models), read on 30 November, Neon scores 62, level with GPT-6.2 Astra and behind Claude Fable 5.2 (65). On usage, Gemini's share of visits to AI assistant websites has been falling since April, per [Similarweb](https://www.linkedin.com/posts/similarweb_gen-ai-website-traffic-share-update-october-activity-7525850035700342785-gGYh): 26.7% in April, 24.2% in October 2026. It is still above the 15.9% of November 2025.

**At GitHub, a Microsoft subsidiary since 2018 ([Microsoft's post](https://blogs.microsoft.com/blog/2018/10/26/microsoft-completes-github-acquisition/)), Gemini 4 enters Copilot.** GitHub made [Gemini 4 Carbon available in Copilot](https://github.blog/changelog/2026-11-10-gemini-4-carbon-in-github-copilot/) on 10 November, then [Gemini 4 Neon](https://github.blog/changelog/2026-11-18-gemini-4-neon-in-github-copilot/) on 18 November: VS Code, Visual Studio, Copilot CLI, the Copilot coding agent, JetBrains and Xcode, at Google's list price. On the Microsoft 365 Copilot side, OpenAI announced on 9 July 2026 that GPT-5.6 was becoming its [preferred model](https://openai.com/index/gpt-5-6-preferred-model-microsoft-365-copilot/).

**OpenAI: half true.** GPT-6.2 Astra ranked number two on the Artificial Analysis index at launch, on 17 November, but with no gain on its Coding Agent Index, according to [the same day's analysis](https://artificialanalysis.ai/articles/openai-has-the-2-model-in-the-intelligence-index-with-the-release-of-gpt-6-2-astra-and-gpt-6-2-sol). ChatGPT keeps 55.7% of visits in October, per Similarweb.

**Anthropic: behind on LMArena, ahead on Artificial Analysis.** On 22 November, the best Claude on LMArena Text, Opus 5.5, was fifth (1,507), behind the three Gemini 4 models. On the Artificial Analysis index, read on 30 November, Claude Fable 5.2 leads at 65.

**The Chinese labs: lag measured, cause not established.** [Epoch AI](https://epoch.ai/data-insights/us-vs-china-eci) measured, in an analysis published on 2 January 2026, an average lag of seven months since 2023 (from 4 to 14 months). Anthropic is fighting distillation. In February, the company described campaigns by DeepSeek, Moonshot and MiniMax ([report](https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks)). In October, it announced defenses it says cut the harvested data by 90 to 99% ([post](https://www.anthropic.com/news/distillation-defenses)). None of these sources ties the Chinese lag to those defenses. The figure-backed explanation is compute: according to [Epoch AI](https://epoch.ai/latest/introducing-the-ai-chip-imports-explorer), the US received 72% of the AI compute that arrived between 2022 and June 2026, China about 10%, its own production included.

## What Neon did on a real project

One 29-file PR, in production the same day. Then a fix PR.

On 28 November 2026, I asked for a redesign of The Vibe Company's 6 offer pages, in French and English, so 12 URLs: [PR #412](https://github.com/The-Vibe-Company/website/pull/412) on the website repository. The Antigravity agent wrote the copy and the code with the `gemini-4-neon` model. It ran in an Armada sandbox, Armada being The Vibe Company's tool that launches coding agents in sandboxes. I present it in the article on [AI agent orchestration](/en/resources/articles/ai-agent-orchestration).

The instruction prepared for this job, written in English and sent as is to the first attempt, set the mission in one sentence: "Redesign the 6 OFFER landing pages of thevibecompany.co (FR + EN, 12 URLs) into outstanding landing pages: beautiful, persuasive and SEO-optimised." Launched at 11:44 Paris time, the run took 3 turns and 2,335 seconds of compute, about 39 minutes. Armada's counter, which is partial, shows 625,480 input tokens, 155,157 output tokens and 21,202,429 cached tokens. Armada did not compute a cost.

The diff: 29 files, +3,855 and -3,275 lines. CI went green on build, content validation, guardrails and performance. After my written OK, the PR went in as a squash merge at 12:50, Paris time. The production deploy was ready at 12:51. The 12 URLs return 200, carry one H1 each and are all in the sitemap.

Now the two snags.

**The thinking level.** With the `gemini-4-neon-high` variant, the request failed in two Armada sandboxes, with the error `invalid_request`. The run went ahead on `gemini-4-neon`. The cause is not established. The CLI docs do list `high` among the thinking levels.

**The title and the H1.** After the merge, a review found 2 French pages where the title and the H1 differed: the security page and the HDS health page. [PR #413](https://github.com/The-Vibe-Company/website/pull/413), merged the same day, fixed both. It also removed the large hero text above the H1, so the H1 becomes the main title.

Green CI and the 200s had not caught that gap. The review did.

On research, I find Antigravity "incredible for […] doing research with the auto-research mode, our Captain skill in Skillpack" (translated from French). Captain is an in-house skill.

## Installing Antigravity and running a first task: what really matters

Installation is a download or a single command. Two choices matter: the account you sign in with, and the folder you open to the agent. The steps come from [the getting started guide](https://antigravity.google/docs/getting-started/).

1. **Install a surface.** The App downloads from antigravity.google/download. For the CLI on macOS or Linux: `curl -fsSL https://antigravity.google/cli/install.sh | bash`. Check it with `agy --version`.
2. **Sign in with the right account.** A personal Google Account covers the free, Pro and Ultra plans. "Use Business Account" opens the Gemini Enterprise path, or pay-as-you-go on your Google Cloud project.
3. **Create a project.** In the App: New Project, then Add Folder to pick your local Git repositories, then Create. After that, "Local mode" lets the agent work in your folders, and "New worktree mode" isolates it in a Git worktree.
4. **Run the task.** In the CLI, type `agy` at the root of the repository, then your instruction. `Shift` + `Tab` switches between the `auto`, `plan`, `default` and `accept-edits` modes. `/diff` opens the diff viewer.

If you come from another tool, the move is planned for. At first sign-in with a personal account, the App offers to import your MCP servers, skills and rules from Claude Code, Codex, Cursor and Gemini CLI.

## Limits: what breaks or slows a team down

The documented friction comes from quotas, accounts and default settings.

**Quotas without numbers.** [The plans page](https://antigravity.google/docs/plans/) gives no request counts. Limits depend on available capacity and on the work the agent does: a complex task consumes more quota. Google adds that they are subject to change. Free trials of Google AI Pro get a lower quota and fewer models.

**Personal accounts without governance.** On Pro or Ultra, each developer uses a personal account your organization cannot manage. Another limit: the standalone IDE doesn't accept business accounts.

**A sandbox to check.** In the App, on a personal account, the terminal sandbox is enabled by default: it blocks sensitive files such as `~/.ssh` and `.env`. In the CLI, it is off by default. You turn it on with `--sandbox`. Business and enterprise accounts keep the previous settings, where none of the presets turn the sandbox on. The Turbo preset gives the agent read and write access over your full machine. So set deny rules on day one, for example `command(rm -rf)` and `command(sudo)`.

**Rules dropped without warning.** A file in `.agents/rules/` with no frontmatter, or with an unrecognized `trigger`, is silently discarded.

**Automation from another tool.** [The FAQ](https://antigravity.google/docs/faq/) reserves headless mode, `agy -p`, for direct scripting and CI. Wrapping `agy` inside a third-party agent or application is not supported under consumer plans.

## Antigravity, Claude Code or Cursor: which one for your team?

Claude Code wins if your agents are launched by an in-house tool or a third-party agent. Cursor wins if you want a team plan with SSO and models from several vendors. Antigravity holds its own for testing Gemini 4 Neon from a Google AI Pro plan, or Gemini 4 Hydrogen at $0.

**Claude Code** ([documentation](https://code.claude.com/docs/en/overview), read on 30 November 2026). It is an agentic coding tool that reads your codebase, edits files and runs commands, in the terminal, the IDE, a desktop app and the browser. It composes with other tools: `claude -p` runs in a pipe or in CI, with GitHub Actions or GitLab CI/CD for code review. Its Agent SDK lets you build your own agents, with control over orchestration, tool access and permissions. I covered the steps of a [Claude Code enterprise rollout](/en/resources/articles/claude-code-enterprise-rollout) in another article.

**Cursor** ([documentation](https://cursor.com/docs) and [pricing](https://cursor.com/pricing), read on 30 November 2026). Its docs list models from several vendors, including Claude Fable 5.2, GPT-5.6 Sol, Grok 4.7 and Gemini 4 Neon. The Teams plan starts at $30 per user per month, with SAML/OIDC SSO and centralized billing and administration. Third-party model usage is not included in that price: it is purchased separately.

Three situations where the other tool is the better pick:

1. **Your agents are launched by an in-house tool or a third-party agent.** Take Claude Code. On Antigravity's consumer plans, `agy -p` is meant for direct scripting and CI, but wrapping `agy` inside a third-party agent or application is not supported.
2. **Your team lives on Google Workspace, with no Google Cloud project and no Gemini Enterprise.** Take Cursor Teams. With Antigravity you would be left with personal accounts and no admin controls.
3. **You want to pick models from several vendors.** Take Cursor. In Antigravity, the Claude 5.5 models need a paid plan, and GPT-OSS-120b carries the 30 November 2026 removal note.

One detail keeps the cost of a trial low. Antigravity reads an `AGENTS.md` file, and Claude Code can read an existing `AGENTS.md` in place of a `CLAUDE.md`. Your repository rules serve both.

To decide, open a repository in worktree mode with a test account. Run `/plan` on a real ticket, set your deny rules, then read the diff. If the trial has to become an [enterprise AI agent POC](/en/ai-agents-in-production), settle the account question first: personal, Google Cloud project or Gemini Enterprise.

## FAQ

### Is Gemini 4 Neon available in Google Antigravity?

Yes, on Google AI Ultra, Google AI Pro (paid plans, or trials with eligible premium devices) and Gemini Enterprise, according to [the models page](https://antigravity.google/docs/models/). The Free and Google AI Plus plans don't include it. In Antigravity, its context window goes up to 512K tokens.

### Is Antigravity free?

Yes, Google Antigravity has a $0/month plan with no subscription, according to [its pricing page](https://antigravity.google/pricing/) read on 30 November 2026. It comes with a baseline quota refreshed weekly and the Gemini 4 Hydrogen model, without Gemini 4 Neon.

### Does Antigravity work with a Google Workspace account?

Yes, but a Google Workspace account only gets a limited starter quota in Antigravity, because Workspace plans include no Antigravity plan. For more usage, [the docs](https://antigravity.google/docs/workspace/) give three options: a personal Google Account, a Google Cloud project on pay-as-you-go, or Gemini Enterprise.

### Which Claude models are available in Antigravity?

Claude Sonnet 5.5 and Claude Opus 5.5 are available on paid Google AI Pro (outside trials) and on Google AI Ultra. In Gemini Enterprise they need an administrator opt-in and are billed per token. Claude Sonnet 4.6 and Opus 4.6 carry the 30 November 2026 removal note.

### Does Antigravity replace VS Code?

No, it doesn't have to: a Google Antigravity extension exists for VS Code 1.90 or later, with the agent in a side panel and inline diffs. The standalone Antigravity IDE, for its part, doesn't support business accounts.

### Does Antigravity support skills?

Yes. Put a folder with a `SKILL.md` file in `.agents/skills`, the default location. On every turn, the agent sees the name and description of each skill and reads the one that matches the task.

If you want to scope this trial on one of your repositories, [book a call](https://cal.com/stangirard/thevibecompany).
