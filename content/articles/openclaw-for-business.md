---
title: "OpenClaw for business: my team's path and the security risks"
seoTitle: "OpenClaw for business: my team's path and the security risks"
seoDescription: "OpenClaw for business: the path of a team that went from OpenClaw to Hermes, then Grok Bot, the dated security risks and six official settings."
slug: openclaw-for-business
translationKey: openclaw
language: en
summary: "The path of a team that went from OpenClaw to Hermes, then Grok Bot, the dated security risks, a three-question test, six official settings and the choice between OpenClaw, Hermes Agent and a hosted agent."
publishedAt: 2026-12-09
complexity: intermediate
topics: AI Agents, Security, AI Operations
author: stan-girard
coverImage: /images/resources/openclaw/cover-mascotte.webp
coverAlt: "The Vibe Company mascot sets up a lobster agent on a dedicated computer behind a protective glass panel"
ogImage: /images/resources/openclaw/cover-mascotte.webp
---

OpenClaw is an open-source AI agent under the MIT license that runs on your own machine and takes orders from WhatsApp, Slack or Teams. It acts with your access. In a company, it pays off on time-consuming, well-bounded tasks, on a dedicated machine, with limited access and reviewed extensions. Otherwise a hosted agent is simpler.

My team went through OpenClaw, then Hermes, then moved its agents to Grok Bot, for now. Hermes never managed a useful task for it, whereas Grok Bot, when the team tested it, worked very well. OpenClaw is very good when the agent has its own dedicated PC, but hosted agents changed the picture, because access is much easier there: the agent has its own computer in the cloud. In exchange, the Grok Bot subscription does not let you use your own models, whereas OpenClaw lets you pick yours, including a local model.

The access that makes an agent useful is the access an attacker wants. On February 1, 2026, [researchers at Koi](https://www.paloaltonetworks.com/blog/security-operations/clawhavoc-ai-agent-skills-poisoning/) found 341 malicious extensions among the 2,857 on the public ClawHub registry; by February 16, 2026, their count had reached 824. So the useful question comes in three parts: which machine, which access, which tasks. This guide answers it with my team's path, a test and the official settings.

*Updated December 9, 2026.*

## What exactly is OpenClaw?

OpenClaw is an open-source AI assistant that runs on your computer and answers in your messaging apps, including Slack, Teams and WhatsApp, with more than 20 other channels according to its README. Clawdbot and Moltbot are earlier names of the same software, renamed OpenClaw on January 30, 2026.

It is an AI agent: a program that hands a task and some tools to an LLM (large language model), then lets it chain the steps.

The Gateway is its central program. State, memory and credentials stay on your hardware. Your prompts go to the model provider you configure. By default, the main session's tools run directly on the host machine. The machine is the first thing to decide. My team's path shows what that changes.

## What has my team's path been, from OpenClaw to Grok Bot?

My agents currently handle receipts and invoices, with automatic sending into Pennylane, The Vibe Company's accounting tool. Grok Bot runs that automation. They also handle client reminders.

The trap is quickly losing time configuring tasks that bring nothing. Measure the ones that bring value and go after time-consuming automations, for example with the grid of [which processes to automate first](/en/resources/articles/ai-automation-which-processes-first).

The path, tool by tool:

- **OpenClaw.** My team left it for Hermes, because Hermes had a skills system. The team has invested a lot in skills, and for it that was extremely relevant.
- **Hermes.** The problem: the team could not get it to do the basic tasks, sometimes in a botched way. Example: at the end of the month, gathering all the files to run payroll. The team never managed to get it to do a useful task.
- **Grok Bot.** Launched in beta on August 11, 2026, it was tested by the team and worked wonderfully. One reason: well-made password management. In [its documentation](https://docs.grok.com/grok-bot/how-grok-bot-works), the Vault fills saved logins into the page without the Bot seeing them. Setup time drops a lot, and the person-time saved pays off. The team moved its agents there, for now.

OpenClaw is still maintained, but my impression is that it has lost some of its momentum, a year after launch. I have the same impression about its creator, whom I believe to be less involved since he joined OpenAI. Those are impressions. The repository still received changes on December 8, 2026, and the FAQ says who owns the project.

## Which security risks come with OpenClaw?

The documented risks of OpenClaw come from third-party skills, flaws in the software and default settings. Skills first: they are OpenClaw's extensions, Markdown files that teach the agent how and when to use its tools, and another guide explains the link between [skills and MCP servers](/en/resources/articles/mcp-skills-webmcp-explained). Of the 341 malicious skills Koi found, 335 came from a single campaign, named ClawHavoc. The skill looks legitimate, but a "Prerequisites" section asks you to install something else first: a trojan, which can capture API keys, credentials and any sensitive data on the machine.

The software has flaws too. The advisory [CVE-2026-25253](https://github.com/advisories/GHSA-g8p2-7wf7-98mq), published on January 31, 2026, describes a high-severity flaw, scored 8.8 out of 10. One click on a crafted link sent the attacker the Gateway token, the secret string that works as a password, and the attacker could run code on the machine. The flaw was exploitable even when the Gateway listened on loopback only, the machine's internal address: the connection started from the victim's browser. Version 2026.1.29 fixes it.

That leaves the settings. The defaults are conservative: the Gateway listens on loopback only, and most chat channels answer an unknown sender with a pairing code. The rest is yours to handle.

- The sandbox is off by default.
- Secret Store values are not encrypted at rest.
- A Gateway does not isolate hostile users from one another.

Last risk: prompt injection. Crafted content manipulates the model into an unsafe action. A web page, an email or an attachment the agent reads can carry it, the documentation points out.

## Is OpenClaw right for your company, in three questions?

Three "yes" answers open the door to OpenClaw. A single "no" points to a hosted agent.

1. **Which machine?**
   - Yes, if the agent has a dedicated machine, VM or container, and no personal Apple or Google account.
   - No, if the agent would run on an employee's workstation: by default, the main session's tools run directly on the host machine.
2. **Which access?**
   - Yes, if you grant the minimum, apply the hardened baseline, turn the sandbox on and read every skill before enabling it.
   - No, if unreviewed skills or users who do not trust each other would share the same Gateway.
3. **Which tasks?**
   - Yes, if the task is time-consuming and its current duration is known. When several agents share the work, see how to [split tasks between agents](/en/resources/articles/ai-agent-orchestration).
   - No, if the task saves no measurable time.

## Where do you start to install OpenClaw with fewer risks?

Pick the task, then the machine. The six steps follow the official documentation.

1. **Pick one task and measure it.** A single one, time-consuming, whose current duration you know.
2. **Dedicate a machine.** The documentation describes a dedicated machine, VM or container, with a dedicated OS user, browser and accounts, and no personal Apple or Google account.
3. **Install, then let onboarding run.** The last two commands show the Gateway status and open the interface.

```bash
curl -fsSL https://openclaw.ai/install.sh | bash
openclaw gateway status
openclaw dashboard
```

4. **Apply the hardened baseline.** The ["Hardened baselines" page](https://docs.openclaw.ai/gateway/security/hardened-baseline) gives a configuration to copy: local Gateway, token access, files limited to the workspace, command execution denied. Finally, run `openclaw security audit`, which flags any drift from the defaults.

```json5
{
  gateway: {
    mode: "local",
    bind: "loopback",
    auth: { mode: "token", token: "replace-with-long-random-token" },
  },
  tools: {
    fs: { workspaceOnly: true },
    exec: { security: "deny", ask: "always" },
  },
}
```

5. **Turn the sandbox on.** You set it with the `agents.defaults.sandbox` key. Docker is the default local backend. Per the documentation, the sandbox is not a perfect security boundary.
6. **Read every skill and keep everything up to date.** The documentation asks you to treat a third-party skill as untrusted code and to read it before enabling it. `openclaw skills verify @owner/<slug>` exits with an error when verification fails. Reject a skill whose "Prerequisites" ask you to install something else. Keep OpenClaw up to date: version 2026.1.29 fixed CVE-2026-25253.

If the agent has to touch an application you build, add a [security audit before launch](/en/resources/articles/ai-agent-security-audit-before-launch).

## Which LLM should you use with OpenClaw?

With OpenClaw, use a latest-generation model for any agent that has tools, per [the OpenClaw documentation](https://docs.openclaw.ai/gateway/security/prompt-injection). For a local model, Ollama ships as a bundled plugin, but smaller models give in more easily to instruction hijacking, and the documentation asks you to keep them away from tool-enabled agents.

For me, that is the appeal of OpenClaw: you can run your local model and use more or less whatever you want. In exchange, you have to configure it.

## OpenClaw, Hermes or a cloud agent: which one to choose?

Between OpenClaw, Hermes Agent and a hosted agent, none wins everywhere. The table is built from each tool's documentation, read on December 8, 2026.

| Criterion | OpenClaw | Hermes Agent | Hosted agent (e.g. Grok Bot) |
| --- | --- | --- | --- |
| Where it runs | On your machine or your server | On a VPS, a GPU cluster or serverless infrastructure, according to Nous Research | On a computer in the cloud, in the United States, with no on-premises option |
| Models | Hosted or local, your choice (Ollama, LM Studio, vLLM) | Nous Portal, OpenRouter, OpenAI or your own endpoint | Chosen by the service, with no model picker. In my use, the subscription does not let you use your own models |
| License and software cost | MIT, no paid tier | MIT | Available to subscribers of some SuperGrok and Cursor plans, with separate usage, in beta |
| Machine security | Yours to handle: sandbox off by default | Six terminal backends, including Docker and SSH | Dedicated virtual machine per user (Firecracker microVM), Auto Review enabled by default |
| Strong point | State, memory and credentials on your hardware | A learning loop that creates skills from experience, according to Nous Research | No machine to maintain, built-in sign-ins and approvals |

[Hermes Agent](https://github.com/NousResearch/hermes-agent) is an open-source agent under the MIT license. Its maker, Nous Research, credits it with a built-in learning loop: the agent creates skills from experience and improves them during use. That loop remains its maker's claim.

Grok Bot launched in beta on August 11, 2026. Its Bots have their own computer in the cloud, which [per its documentation](https://docs.grok.com/grok-bot/security-faq) every Bot of a given user shares, logins and files included. Meta introduced [Muse](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/) on September 8, 2026 and OpenAI [dots](https://openai.com/index/introducing-dots/) on September 29, 2026, two other hosted agents with their own computer in the cloud.

## FAQ

### Is OpenClaw free?

Yes, the OpenClaw software is free. It is under the MIT license and has no paid tier and no hosted service, its README says. By deduction, the configured provider bills the model calls, unless you run locally.

### Does OpenAI own OpenClaw?

No. Peter Steinberger, an Austrian developer, published OpenClaw in November 2025. He announced on [February 14, 2026 that he was joining OpenAI](https://steipete.me/posts/2026/openclaw) and writes that the project will move to a foundation and stay open and independent. Per the README, that non-profit foundation employs the core team and signs releases. OpenAI funds it as a donor and does not own the project.

### Does OpenClaw run on Windows?

Yes, the README says the installer supports macOS, Linux and Windows.

### Is OpenClaw suitable for several users?

Yes, if all users sit inside the same trust boundary, for example one team. Otherwise, the documentation asks for separate Gateways and credentials.

## Need help getting an agent into production?

The Vibe Company helps SMEs and mid-caps put [AI agents in production](/en/ai-agents-in-production), from POC to the daily run, and works on [hardening products and IT with AI agents](/en/ai-agents-product-hardening). Budgets range from €10,000 to €300,000 or €400,000 depending on scope.

If you are hesitating between OpenClaw and a hosted agent for a specific task, [book a call with me](https://cal.com/stangirard/thevibecompany).
