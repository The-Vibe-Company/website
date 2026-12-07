---
title: "Langfuse: trace your AI agents and improve their skills"
seoTitle: "Langfuse: trace your AI agents and improve their skills"
seoDescription: "Langfuse records every run of your AI agents. A six-step loop to improve their skills, prices as of December 7, 2026, and a plan to get started this week."
slug: langfuse-agent-skills
translationKey: langfuse
language: en
summary: "What Langfuse records, the six-step loop to improve an agent skill from its traces, the skill management released in November 2026, the choice between cloud and self-hosting, and a plan to get started this week."
publishedAt: 2026-12-07
complexity: intermediate
topics: AI Agents, Skills, Evaluation
author: stan-girard
coverImage: /images/resources/langfuse/cover-mascotte.webp
coverAlt: "The Vibe Company mascot inspects an agent run on a large trace screen, magnifying glass in hand"
ogImage: /images/resources/langfuse/cover-mascotte.webp
---

Langfuse is an open-source observability and evaluation platform for AI agents. It records every run, meaning every execution of an agent: the prompts sent, the model's responses, the tool calls, the cost and the duration. You score those runs, turn them into test cases, then fix the skills based on facts.

An AI agent is a program that hands a task and some tools to an LLM (large language model), then lets it chain the steps. If nothing records them, those steps escape you. A skill, the written procedure the agent loads for a task, then gets edited on gut feel. Nothing says the new version does better.

This guide walks through a six-step loop to improve a skill with Langfuse, feature by feature. It also covers prices, the choice between the cloud and your own servers, and a plan for this week.

*Updated December 7, 2026.*

## What is Langfuse, exactly?

Langfuse describes itself as an open-source AI engineering platform. You use the hosted version, Langfuse Cloud, which has a free tier. Or you install it on your own infrastructure: that is self-hosting.

Its features chain together. Tracing records what the application does. Evaluation scores the results. Datasets, which are sets of test cases, feed experiments that compare versions of prompts, models or agents. Prompt and skill management takes the instructions out of the code and stores them in Langfuse, with versions.

The owner changed this year. ClickHouse, the company behind the database Langfuse runs on, acquired the company. [Langfuse announced it on January 16, 2026](https://langfuse.com/blog/joining-clickhouse). The announcement is clear on what matters: Langfuse stays open source and self-hostable, with no planned changes to licensing, and Langfuse Cloud keeps running as is.

## What does a Langfuse trace contain?

A Langfuse trace is the structured log of one request. According to [the observability documentation](https://langfuse.com/docs/observability/overview), it holds the exact prompt sent, the model's response, token usage, latency, and any tool calls or retrieval steps in between.

The data model rests on three concepts. An observation is one step of the application: an LLM call, a tool call, a retrieval step. Observations nest, like the steps of your application. A trace groups the observations of a single request or operation. A session groups the traces of one interaction, such as a conversation. Attributes then let you filter: environment, tags, user, metadata, version.

Langfuse is built on OpenTelemetry, an open standard for collecting telemetry data. So you are not locked into the Langfuse SDKs, and your traces can go to several destinations at once.

The SDKs batch traces and send them in the background. Your application's response time is not affected. Watch out for short scripts, the kind that start, run a task and stop. The process can exit before the traces leave. Call `flush()` before exiting, as the documentation requires.

Coding agents can be traced too. Langfuse provides [a plugin for Claude Code](https://langfuse.com/integrations/developer-tools/claude-code) and an integration for Codex, OpenAI's coding agent.

## Why trace your agents before touching a skill?

Because a skill edited without traces is edited blind. The Langfuse documentation says as much: generative AI systems are non-deterministic, so debugging without an observability tool is "more like guesswork".

My team uses Langfuse across its projects and traces almost everything there. Its agents run in [Armada](/en/portfolio/armada) sandboxes. A sandbox is a separate execution environment, here one per ticket. Those sandboxes send everything to Langfuse. Afterwards, my team can easily analyse the latest runs to improve the skills, fix bugs and optimise.

One example, a hypothetical one. If 50 agents each spend 5 minutes installing tools in the sandbox, it shows, and it gets measured. Without traces, that lost time stays invisible.

The more agents you run in parallel, for instance with [AI agent orchestration](/en/resources/articles/ai-agent-orchestration) that hands work to subagents, the less you can review each run by hand. The trace is then the record of what the skill really did.

## Which loop improves a skill with Langfuse?

Follow six steps: trace, spot, turn into a test case, fix the skill, compare versions, promote. Langfuse describes its own loop: trace, monitor, build datasets, experiment, evaluate. It starts again at each deployment, with new traces. The table applies it to a skill.

| Step | What you do | Langfuse feature | What you get |
| --- | --- | --- | --- |
| 1. Trace | You instrument the agent and report the skill list on every model call | Tracing (SDK or OpenTelemetry) and the "Link to traces" page | Every run recorded, with the skill versions available and the files loaded |
| 2. Spot | You look for slow, costly or badly scored runs | Custom dashboards, Topics, scores, threshold alerts | The runs where the agent did not do what was expected |
| 3. Turn into a test case | You click `+ Add to dataset` on the faulty observation, then an expert adds the expected output | Datasets | Test cases drawn from production |
| 4. Fix the skill | You review what happened with the skill, edit `SKILL.md` or its files, then Publish and Create version | Skill Management | A new version of the whole skill, next to the old one |
| 5. Compare versions | You run the old and the new version on the same dataset | Experiments, evaluators, the `langfuse/experiment-action` GitHub Action | Scores per version, and a failed job if a score drops below your threshold |
| 6. Promote | You move the `production` label to the winning version, then run `langfuse skills update` | Labels | Agents load the approved version, and a rollback is one label move |

The first trap sits in step 1. Installing or fetching a skill is not enough. According to [the "Link to traces" page](https://langfuse.com/docs/skill-management/tracing), doing so records neither the list of available skills nor the list of loaded files. Report the list yourself. With the Python SDK, `discover_skills` reads the installation directory and `propagate_attributes(attach_skills=True)` attaches the list to the run. In raw OpenTelemetry, the attribute is called `langfuse.observation.skills_available`.

Step 3 builds your test cases. Each one is an input and an expected output. To go faster, open the Observations table, filter, tick the rows, then click Actions and Add to dataset.

In step 4, start from the facts. To improve a skill, my team reviews what happened with the skill, then proposes improvements. The Usage tab of a skill version helps: it shows the Available and Loaded counts, the loads per file and the linked observations.

Step 5 separates measurement from impression. Without it, your [Claude Code skills go to prod on gut feel](/en/resources/articles/claude-code-skills-ship-on-gut-feel). To compare two versions, pin one with `langfuse skills install skill_name --version 2`. For scoring, Langfuse accepts LLM-as-a-judge (an LLM that scores the output against your criteria), code evaluators, human annotation queues and scores from your own pipelines.

The comparison can run in CI, short for continuous integration, meaning the automated checks launched on every code change. Add the `langfuse/experiment-action` GitHub Action to a `pull_request` workflow. Your script raises `RegressionError` when a score violates your threshold, and the job fails. The action also works self-hosted.

One last trap, in step 6. Publishing a version does not put it in production. The `production` label stays on the old one until you move it. In the UI, select the version, open Labels, choose `production`, then click Save and promote to production.

## What changed with skill management in November 2026?

Since November 3, 2026, Langfuse manages skills too. Its changelog announces it in these words: "Collaborate and version AI agent skills in Langfuse, and connect them with your agent traces."

A Langfuse skill is a `SKILL.md` file, with supporting files if needed, in the open Agent Skills format. A version covers the whole skill: if a single file changes, the entire skill gets a new version. A label such as `production` points to a version, and your code typically targets the label.

The gain is first a team matter. According to the documentation, non-technical team members update the skill in the UI while the application fetches the version labelled `production`. No code deployment. You still have to decide who approves a version before it gets that label: that is the job of the [skill architect](/en/resources/articles/claude-code-skills-governance).

Three behaviours are worth knowing before you plug your agents in.

- A skill installed with the CLI is a file read from disk. Loading it does not call Langfuse. It keeps its version until `langfuse skills update`.
- The SDKs do not cache skills. Each fetch through an SDK or the API is a request. It adds network time and depends on Langfuse being available.
- If no version carries the requested label, the request fails with a 404 error. Langfuse does not silently fall back to `production`.

The feature is available on the Hobby, Core, Pro and Enterprise plans. Self-hosted, it requires Langfuse v4.73.0 or later.

## Langfuse Cloud or self-hosted: which one to pick?

Pick Langfuse Cloud if nobody on your side can run one more piece of infrastructure. Pick self-hosting if your data has to stay with you.

On the Cloud side, here are the prices as of December 7, 2026, according to [the Langfuse pricing page](https://langfuse.com/pricing). The Hobby plan is free: 50,000 units a month, 30 days of data access, 2 users. The Core plan costs $29 a month, with 100,000 units included and 90 days of access. The Pro plan costs $199 a month, with 3 years of data access. A billable unit is a trace, an observation, a score or a facet result. The regions on offer: EU, US, Japan and HIPAA.

On the self-hosting side, the core platform is MIT-licensed and your data stays on your infrastructure. Docker Compose is for local use and testing: a single virtual machine, without high availability, scaling or backups. For production, the documentation lists Kubernetes with Helm, AWS, Azure or GCP. You then operate PostgreSQL, Redis or Valkey, ClickHouse and S3-type storage. Some add-on features require a licence key.

For a quick trial there is langfuse-lite, a local emulator in beta. One command is enough: `npx -y langfuse-lite serve`. No account, no Docker. The documentation then advises moving to Langfuse Cloud or a self-hosted instance.

## Where to start with Langfuse this week?

Start with one agent and one skill. The steps follow the loop in the table.

1. Open a project. Create a Langfuse Cloud account on the Hobby plan, or run `npx -y langfuse-lite serve` locally. On the Cloud, copy the API keys from the project settings.
2. Trace an agent. For Claude Code, install the Python SDK, run the two plugin commands, then restart the tool. The plugin asks for your API keys and the Langfuse URL. It requires Python 3.9 or later.

```bash
pip install "langfuse>=4.0,<5"
claude plugin marketplace add langfuse/Claude-Observability-Plugin
claude plugin install langfuse-observability@langfuse-observability
```

3. Publish your skill to Langfuse with the `production` label, then install it on the agent's machine. The CLI writes the files to `.agents/skills/skill_name/` by default.

```bash
npm install -g @langfuse/cli
langfuse skills push ./skill_name --label production
langfuse skills install skill_name --label production
```

4. Report the skill list on your traces. Then check the skill's Usage tab.
5. Spot the failed runs. Add them to a dataset with `+ Add to dataset`, and have an expert write the expected output.
6. Fix the skill and publish the new version with `langfuse skills push ./skill_name --label staging`. Compare it with the old one on the dataset.
7. Move the `production` label to the winning version. Run `langfuse skills update` on the machines that installed it.

If you are equipping a whole team, first set the settings and permissions described in the [Claude Code enterprise rollout](/en/resources/articles/claude-code-enterprise-rollout) guide.

I recommend this kind of system, because it makes continuous improvement easy.

## FAQ

### Is Langfuse free?

Yes, to get started. As of December 7, 2026, according to the Langfuse pricing page, the Hobby plan of Langfuse Cloud is free, with 50,000 units a month, 30 days of data access and 2 users. The Core plan costs $29 a month and the Pro plan $199 a month.

### Is Langfuse really open source?

Yes. The core Langfuse platform is MIT-licensed and installs on your own infrastructure with Docker or Kubernetes. Some add-on features of the self-hosted version require a licence key.

### Does Langfuse slow down your application?

No, according to the Langfuse documentation. The SDKs queue trace events locally and send them in batches in the background, so the application's response time is not affected.

### Does Langfuse trace Claude Code and Codex?

Yes. For Claude Code, the Langfuse Observability plugin installs with two commands. It captures your messages, the assistant's responses, tool calls with their inputs and outputs, sessions and timing. Langfuse also publishes a tracing integration for Codex, OpenAI's coding agent.

### What does ClickHouse's acquisition of Langfuse change?

Not much for a user, according to the announcement of January 16, 2026. Langfuse stays open source and self-hostable, with no licensing change planned, and Langfuse Cloud keeps running as is.

## Need help getting your agents into production?

Langfuse gives a team that runs agents the trace of every run, test cases drawn from production and skill versions you can compare. The Vibe Company puts [AI agents in production](/en/ai-agents-in-production) for SMEs and mid-caps, from POC to the daily run, with action logs and human escalations in plain sight. Budgets range from €10,000 to €300,000 or €400,000 depending on scope.

If you want to see what your agents really do before you edit their skills, [book a call with me](https://cal.com/stangirard/thevibecompany).
