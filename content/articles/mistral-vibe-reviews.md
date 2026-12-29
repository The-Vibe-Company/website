---
title: "Mistral Vibe: developer reviews, pricing and limits in 2026"
seoTitle: "Mistral Vibe: developer reviews, pricing and limits in 2026"
seoDescription: "Mistral Vibe: pricing, Mistral 5 models, real developer feedback from X, Reddit, and Hacker News, comparison with Claude Code, and security review."
slug: mistral-vibe-reviews
translationKey: mistral-vibe
language: en
summary: "What Mistral Vibe includes (web, mobile, IDE, CLI), its pricing, real developer feedback versus Claude Code, and what to know about its security incidents."
publishedAt: 2026-12-29
complexity: intermediate
topics: AI Coding, Mistral, Security
author: stan-girard
coverImage: /images/resources/mistral-vibe/cover.webp
coverAlt: "Editorial illustration for the Mistral Vibe developer feedback article"
ogImage: /images/resources/mistral-vibe/cover.webp
---

At $14.99 a month, Mistral Vibe Pro is worth trying for debugging and code reviews. In a December 26, 2026 post on X, [@spaby_](https://x.com/spaby_/status/2136917274837778864) described using Vibe daily without running out of credits. After the breach of Vibe's remote environments, check which files the agent can read.

*Updated December 29, 2026.*

Stan Girard doesn't use Mistral Vibe. This review draws on Mistral's documentation, press coverage and developers' public accounts.

## What does Mistral Vibe include and what does each plan cost?

[Mistral](https://mistral.ai/pricing/) renamed Le Chat. The assistant now goes by Mistral Vibe, and Pro subscribers get access to the [Mistral 5 Nano and Flash models](/en/resources/articles/mistral-5-nano-flash-pricing-license). Vibe runs in your browser and on mobile devices running iOS or Android. If you write code, you can stay in your integrated development environment (IDE) or run the agent from the command line (CLI).

The table uses [Mistral's published prices](https://mistral.ai/pricing/) in dollars. For Team, Mistral displays a monthly total of $50 for the minimum of 2 users.

| Plan | Monthly price | Usage and limits |
| --- | --- | --- |
| Free | Free | Web and mobile, limited messages and coding sessions, 2 project folders |
| Pro | $14.99 | Coding in the terminal, IDE or browser, up to 6 times the Free message allowance |
| Max | $74.99 | 5 times Pro usage, priority access at peak times |
| Team | $24.99 per user | Up to 30 GB per user, domain verification and data export |

Start with Pro for reviews. Mistral advertises all-day coding with that plan, so check what actually interrupted your last review before paying for Max. Did you run out of credits or did the session itself reach a limit?

According to the [official CLI guide](https://raw.githubusercontent.com/mistralai/mistral-vibe/main/README.md), you'll need Python 3.12 or later with the global interpreter lock (GIL). For macOS or Linux, Mistral recommends this command.

```bash
curl -LsSf https://mistral.ai/vibe/install.sh | bash
```

For Windows, use `uv` to install the agent with the following command, which also works on other platforms.

```bash
uv tool install --python 3.14 mistral-vibe
```

Start the agent with `vibe` and enter `/help` to bring up the help screen. To turn off telemetry and crash reporting, add `enable_telemetry = false` to `config.toml`.

## Why do developers stick with Vibe for daily work?

On June 3, the author of a [Reddit thread](https://www.reddit.com/r/MistralAI/comments/1tvmomu/usage_limits_vibecli/) asked whether usage limits had dropped and later updated the post to say the problem had cleared up. A commenter estimated that their May usage would have cost about €520 at API rates, compared with €15 for Pro.

On December 28, [@terminalnotes](https://x.com/terminalnotes/status/2137676496072257927) praised Mistral 5 Flash for its price and the care it takes to check facts. He still doesn't trust Vibe to do everything with the default *harness*, the software that directs the model's actions.

That same day, [@_AntoineBoudet_](https://x.com/_AntoineBoudet_/status/2137648855957074286) described shifting work to Vibe Pro and found the tool more thorough than Cursor.

Releases came quickly before Christmas. On December 28, [@SimonLM_Dev](https://x.com/SimonLM_Dev/status/2137600943738798466) counted seven in 2 weeks, from 3.2.3 to 3.2.9. The updates improved protection for secrets and made it easier to see how much of your allowance remains. You can also ask a question mid-review. The agent keeps working.

The harness version matters too. A December 25 [Hacker News discussion](https://news.ycombinator.com/item?id=51050546) traced a jump in Mistral 5 scores to a harness update. On X, [@OkbaSoufli49365](https://x.com/OkbaSoufli49365/status/2136537463493370090) reported a gain of several points in a week at Artificial Analysis. When you compare scores for a model, check which version of the harness produced each result in the [benchmark data for coding agents](/en/data/coding-agents).

Mistral publishes the agent's source code under the [Apache 2.0 CLI license](https://raw.githubusercontent.com/mistralai/mistral-vibe/main/README.md). In its July 10 review, [TechRadar](https://www.techradar.com/pro/mistral-vibe-review) praised No Telemetry mode and the contractual commitment Mistral makes to Pro subscribers. Mistral agrees to exclude Pro subscribers' data from model training. Access to a remote coding session raises a separate security question.

## Which limits come up in Mistral Vibe reviews?

- Session limits and slowdowns in remote mode ([Reddit, December 24, 2026](https://www.reddit.com/r/MistralAI/comments/1ys4hr0/experiences_with_vibe_in_remote_mode/)).
- Repeated permission prompts in the CLI ([Reddit, October 31, 2026](https://www.reddit.com/r/MistralAI/comments/1xjyms6/599_for_vibe_coding_150_allowance_100_vibes_0/)).
- A restrictive Free plan and a price jump from Pro to Team that's hard for small teams to justify ([TechRadar, July 10, 2026](https://www.techradar.com/pro/mistral-vibe-review)).
- Limited trust in Vibe for feature planning and final code reviews ([@terminalnotes, December 28, 2026](https://x.com/terminalnotes/status/2137676496072257927)).

A [Reddit user](https://www.reddit.com/r/MistralAI/comments/1ys4hr0/experiences_with_vibe_in_remote_mode/) testing Mistral 5 Flash remotely from a phone reported an abrupt stop on December 24. Vibe displayed “session limit was reached”. The user reported major slowdowns during office hours and saw no sign of Vibe automatically condensing earlier exchanges to free up space.

Try a full review from the device you intend to use, noting the exact message and remaining allowance if the session stops. Max offers a larger allowance. The report leaves open whether that extra capacity would have helped the user finish the session from a phone.

Free has its own constraints. In July, [TechRadar](https://www.techradar.com/pro/mistral-vibe-review) estimated about 25 messages a day and reported no access to Canvas or remote coding. Mistral lists limited coding sessions, so treat the magazine's daily figure as an estimate when planning a trial with your team.

Repeated prompts drove one student away. In an [October 31 Reddit thread](https://www.reddit.com/r/MistralAI/comments/1xjyms6/599_for_vibe_coding_150_allowance_100_vibes_0/), the student cited approval requests and terminal behavior as reasons for uninstalling the CLI. A regular user explained that you can change the default `ask` setting for each tool. Pay particular attention to commands that could overwrite files before deciding which ones can run without approval.

For small teams, TechRadar questioned whether the extra features justified the jump from $14.99 to $24.99 per user. Check who needs domain verification or data export before paying for Team, then compare [Claude Code pricing](/en/resources/articles/claude-code-pricing) for the same group.

In a December 29, 2026 post on X, [@justcarlod](https://x.com/justcarlod/status/2137713588689088565) wrote that he had considered subscribing to Mistral Vibe. He'll wait until Mistral changes its terms of use or improves its harness.

## What went wrong with shell permissions and cloud sandboxes?

Mistral assigned a high severity rating to flaws in shell permission checks in its [September 14, 2026 advisory MAI-2026-003](https://docs.mistral.ai/resources/release-notes/mai-2026-003-mistral-vibe-shell-permission-vulnerabilities). Six vulnerabilities (CVE-2026-87983 through CVE-2026-87988) could let commands run without your approval. Those commands could read or overwrite files outside your workspace. Mistral shipped the fix in Vibe 2.25.4 on September 12.

November's breach was a separate incident involving sandboxes, the isolated environments where Vibe Code and Vibe Work run remote tasks. In an email quoted by [BleepingComputer](https://www.bleepingcomputer.com/news/security/mistral-ai-urges-vibe-sandbox-users-to-rotate-creds-after-breach/), Mistral confirmed that an unidentified party gained unauthorized access to a limited number of sandboxes. The affected environments date from November 3 and 4, 2026.

Customer notifications began on December 24, 2026, after a delay of 50 days. [Numerama](https://www.numerama.com/cyberguerre/2408713-cinquante-jours-plus-tard-mistral-ai-previent-des-utilisateurs-de-son-assistant-ia-vibe-quun-intrus-a-pu-acceder-a-leurs-fichiers-sans-savoir-dire-lesquels-ont-ete-copies.html) and [SecurityWeek](https://www.securityweek.com/mistral-ai-discloses-security-breach-affecting-vibe-users/) covered the breach on December 28. A spokesperson told BleepingComputer that Mistral contained access within hours, revoked stolen credentials and took the sandboxes offline. Mistral didn't disclose the number of affected customers.

Mistral couldn't confirm exactly what each sandbox held or what the intruder copied, if anything. Potential exposure included code from GitHub repositories, uploaded files and session history. Mistral said the breach didn't affect data shared after November 4 and asked affected customers to revoke or rotate secrets and credentials.

As [@PatelGunavant](https://x.com/PatelGunavant/status/2137756684189831399) explains, a sandbox isolates your local machine while leaving keys inside the session within reach of an intruder. When [hardening AI agents for production](/en/ai-agents-product-hardening), limit the reviewer's access to the files involved in the change and use short-lived tokens for any access it needs.

## Mistral Vibe vs Claude Code for reviews and refactoring?

In the [December 24 account](https://www.reddit.com/r/MistralAI/comments/1ys4hr0/experiences_with_vibe_in_remote_mode/), the same mobile user says Mistral 5 Flash spotted six issues in code Claude wrote. When asked to debug code, Flash reportedly found the same major problems as Opus 5.6.

On December 18, a [developer preparing to switch from Claude Code](https://www.reddit.com/r/MistralAI/comments/1ynuoqy/mistral_5_flash_and_vibe_are_making_me_rethink/) found Vibe stable and usable, with fewer advanced options than more mature tools. A commenter reckoned Vibe could handle 95% of their daily work. Some jobs still needed Claude's reasoning, in that person's view.

In a [September 11, 2026 Reddit thread](https://www.reddit.com/r/MistralAI/comments/1wdd02i/currently_using_claude_code_is_it_worth_switching/), a commenter found Vibe useful but less capable than Claude Code. They found Claude Code more persistent in working toward a solution. With Vibe, they spent longer writing specs. It also took more tries.

If you're [rolling out Claude Code in an enterprise](/en/resources/articles/claude-code-enterprise-rollout), give Claude a change that spans several files. Ask Flash to review it. For each issue Flash flags, check the code yourself before accepting the proposed diagnosis. To judge autonomy, note where you had to step in before either agent could finish its part of the job.

- Vibe is a good fit if you want code reviews or debugging for $14.99 a month. Pro includes No Telemetry mode.
- Claude Code is a good fit if you want fewer iterations and less time spent writing specs.

Before [putting AI agents into production](/en/ai-agents-in-production), check terminal permissions and disable telemetry if needed. Keep unnecessary secrets out of the sandbox.

## FAQ

### Is Mistral Vibe free?

Yes, Mistral Vibe has a [Free plan](https://mistral.ai/pricing/) for web and mobile with limits on messages, web searches and coding sessions. The plan includes 2 project folders and up to 5 scheduled tasks. For a higher message allowance, Pro costs $14.99 a month.

### What is the difference between Mistral Vibe and Le Chat?

Mistral Vibe is the new name for Le Chat, the assistant from [Mistral AI](https://mistral.ai/pricing/). Vibe works in a browser and through the mobile app for iOS or Android. For coding, you can also work in your development environment or launch the agent from a terminal.

### Does Mistral Vibe replace Claude Code?

For reviews and debugging, [a developer on Reddit](https://www.reddit.com/r/MistralAI/comments/1ys4hr0/experiences_with_vibe_in_remote_mode/) thinks Mistral Vibe can replace Claude Code, but that view is an outlier. A commenter in the [September 11 thread](https://www.reddit.com/r/MistralAI/comments/1wdd02i/currently_using_claude_code_is_it_worth_switching/) needed more iterations with Vibe than with Claude Code. You can also use both. Ask Claude to make the changes and Mistral 5 Flash to review them.

### Is the Mistral Vibe CLI open source?

Yes, Mistral releases its terminal agent Mistral Vibe CLI under the Apache 2.0 license in the [mistralai/mistral-vibe GitHub repository](https://raw.githubusercontent.com/mistralai/mistral-vibe/main/README.md). Mistral accepts bug reports. It declines external pull requests. To run the agent, you'll need Python 3.12 or later with the global interpreter lock.

### Are code and data safe on Mistral Vibe?

A Mistral Vibe sandbox isolates your machine, but an intruder could still access code and keys inside the session. After the [November intrusion](https://www.bleepingcomputer.com/news/security/mistral-ai-urges-vibe-sandbox-users-to-rotate-creds-after-breach/), Mistral couldn't confirm what the intruder copied. If you received a notice from Mistral, revoke or rotate the affected credentials and secrets.

[Book a call to scope and harden AI agent rollouts for your engineering team](https://cal.com/stangirard/thevibecompany).
