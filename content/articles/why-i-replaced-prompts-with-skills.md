---
title: "Agent skills vs prompts: why I replaced my prompt library"
seoTitle: "Agent skills vs prompts: why I replaced my prompt library"
seoDescription: "Agent skills vs prompts: prompts live in one chat, while skills package triggers, scripts, gates, and memory. When to keep a prompt or ship a skill."
author: stan-girard
slug: why-i-replaced-prompts-with-skills
language: en
summary: "A prompt is a disposable instruction. A skill is a versioned workflow package with triggers, scripts, references, review gates, artifacts, and memory."
publishedAt: 2026-04-24
dateModified: 2026-12-23
complexity: intermediate
topics: Agent Design, AI Operations, Skills
coverImage: /images/resources/why-i-replaced-prompts-with-skills/cover-mascotte.webp
coverAlt: "A fragile prompt becomes a versioned agent skill with workflow files, scripts, review gates, and output artifacts"
ogImage: /images/resources/why-i-replaced-prompts-with-skills/cover-mascotte.webp
---

A prompt is a disposable instruction that lives inside one chat. An agent skill is a versioned directory with a `SKILL.md` entrypoint, triggers, scripts, review gates, and memory. My rule after replacing my prompt library: if I ask once, a prompt is fine. If I ask twice, I probably need a skill.

*Updated December 23, 2026.*

:::summary{title="In short"}
- A prompt lives in one conversation. A skill lives in the system, where it can be versioned and improved.
- Long prompts mix context, method, and output. A skill gives each its own place.
- Keep prompts for one-off work. Build a skill once a workflow comes back.
:::

I used to save prompts, because the same work kept coming back.

Write the article. Triage the inbox. Prepare the meeting digest. Every time, I pasted a better version of the previous instruction and hoped the agent remembered the parts that mattered.

The prompts got longer. The results did not get proportionally safer. I was repeating workflows, so I started turning those instructions into skills.

![A fragile prompt becomes a versioned agent skill with workflow files, scripts, review gates, and output artifacts](/images/resources/why-i-replaced-prompts-with-skills/generated/prompts-to-skills-cover.png "Repeated instructions should become workflow infrastructure.")

## What is the difference between a prompt and an agent skill?

A prompt is an instruction. A skill is a workflow package.

By "skill", I mean a small directory that teaches an agent to handle a recurring job. It has a `SKILL.md` entrypoint, a trigger description, and markdown instructions. Sometimes it carries scripts, templates, examples, or runtime state.

The official Claude Code docs describe the moment clearly: [create a skill](https://code.claude.com/docs/en/skills) when you keep pasting the same playbook, checklist, or multi-step procedure into chat.

A skill can be found again. It can be versioned. It can carry files and call scripts. It can define what "done" means, and it can improve after a bad run.

That puts it closer to software than to copywriting.

## Why does a long prompt break down on recurring work?

A long prompt breaks down because it is doing three jobs at once, and none of them has an owner.

First, it gives context: who I am, what project this is, which files matter.

Second, it prescribes method: read this before writing, ask for approval here, run these checks.

Third, it specifies output: write a brief, produce a draft, create a PR.

Inside one pasted prompt, all three are fragile. The context gets stale. The method is hard to audit. The output contract changes depending on my patience that day.

A skill separates the pieces. The trigger description says when to use it. The body defines the method. Scripts handle repeatable mechanics. The output contract says what should exist at the end.

None of this makes the model "smarter." It removes ambiguity from the environment around the model.

## Prompt vs system prompt vs agent skill: where does each fit?

Each fits a different scope. A prompt covers one request, a system prompt sets standing behavior, and a skill owns one recurring workflow.

| | Prompt | System prompt / custom instructions | Agent skill |
| --- | --- | --- | --- |
| Where it lives | The current conversation | The standing setup of an assistant | A directory with a `SKILL.md` entrypoint |
| Versioning | None, unless saved by hand | One text block, edited in place | Files I can snapshot and compare |
| Scripts and tools | Described in the text | Described in the text | Scripts, templates, and references sit beside the instructions |
| Context loading | Pasted every time | Always present, relevant or not | Picked up through its trigger description |
| Failure recovery | Patch the wording and hope | Patch the wording for every task | Tighten the trigger, add a gate, rerun against the old version |
| Best fit | Discovery and one-off work | Tone and rules that apply everywhere | A recurring workflow with a clear definition of done |

I learned the same lesson with MCP. A weak MCP surface exposes tools, and a strong one teaches the company's method. Likewise, a strong skill teaches the agent the way this kind of work is done here.

I make that argument in [MCP is how agents learn your company's taste](/en/resources/articles/mcp-servers-dont-just-expose-tools-they-encode-how-work-gets-done). If the vocabulary is blurry, read [MCP, skills, and WebMCP explained](/en/resources/articles/mcp-skills-webmcp-explained).

## What changes when a recurring workflow becomes a skill?

The workflow gets a home. Repetition turns into infrastructure.

The first skill that made this obvious for me was inbox zero.

The agent had to know my mailbox routing, my archive rules, my active clients, and my follow-up posture. That does not fit in a cute prompt.

It became a skill: use cases, confidence thresholds, Granite lookups, a local HTML review surface, state files, and a small bridge so the agent can read back decisions made in the browser.

The same pattern showed up in publishing. "Write a blog post" hides a long chain: brief, internal research, external research, outline, draft, critique, semantic cocoon, asset decisions, repo packaging, preview validation, and publication gates.

The same routing logic now applies to coding agents too: [the DeepSWE benchmark explains why I use Opus for planning and Codex for execution](/en/resources/articles/why-codex-felt-better-than-claude-deepswe).

If all of that stays a prompt, half the workflow depends on luck. Did I paste the latest version?

## Why is improvement worth more than reuse?

Reuse saves typing, but a skill can also get better, and that compounds.

When a prompt fails, you often patch it emotionally. Add one more line. Add "do not forget" in capital letters. The next run feels better, but you rarely know if the system improved.

With a skill, you can treat the previous version as a baseline.

Snapshot it. Run the old and new versions on the same task. Compare outputs. Tighten the trigger. Move brittle shell commands into a script. Add an output contract. Add a review gate. Rerun.

Now I can ask a product question: does this skill behave better than yesterday's version? For a more systematic loop, see [my guide to training agent skills with SkillOpt](/en/resources/articles/how-to-use-skillopt-to-train-agent-skills).

## What boundaries make a skill reliable?

A reliable skill owns one workflow and says so. The best skills in my workspace are narrow.

`vibe_publish` owns content from idea to packaged preview. `vibe_inbox-zero` owns mailbox triage and disposition. `vibe_meeting-digest` owns post-meeting capture, synthesis, and follow-up. `vibe_skill-system` owns the health of the skill architecture itself.

The rule is simple: one workflow, one owner. If a skill is vague, the agent will use it vaguely.

Good skills are boring in the right places:

- clear trigger
- narrow scope
- staged process
- explicit artifacts
- known tools
- approval gates
- out-of-scope boundaries
- checks before completion

[OpenAI's practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/) frames agents as systems that perform workflows using a model, tools, and instructions. In a skill, those instructions become part of the operating surface around the agent, the same surface that decides whether [AI agents for business](/en/resources/articles/ai-agents-for-business) hold up on real work.

### Boundaries make delegation cleaner

Without a skill, delegating means copying a long instruction into another context and hoping the worker reads it the same way.

With a skill, the main agent keeps ownership while the subagent handles a bounded slice: review this draft as the target reader, run this benchmark, compare these two outputs.

The skill keeps the method stable. The subagent provides parallel evidence.

### Memory gives the skill continuity

A publishing skill that cannot see prior articles will repeat them. An inbox skill that cannot see client history will archive the wrong thing.

That is why [Granite, the company memory layer](/en/portfolio/granite), sits underneath most of my workflows. It gives skills a shared company memory: sources, notes, syntheses, people, organizations, and wakeup context.

The skill defines the job. The memory gives the job continuity. I wrote the personal version of that system in [My personal OS lives in a folder](/en/resources/articles/my-personal-os-lives-in-a-folder).

A prompt can ask the model to "remember the company context." A skill can load that context and write artifacts back.

## When should you keep a prompt instead of building a skill?

Keep a prompt when the work is new or will happen once. My current rule is blunt: if I have to explain the same workflow twice, the system is incomplete.

The first time is discovery. A prompt is fine.

The second time is evidence. Something is recurring.

The third time should never arrive as a pasted instruction. By then the workflow should be a skill, or belong inside an existing owner skill.

Most tasks do not deserve a folder. One-off work should stay one-off.

Prompts are where I discover the work. Skills are where I put the work once I understand it.

Prompt libraries were the prototype. Prompts still work. I replaced my library because the work started repeating, and repeated work deserves infrastructure.

## FAQ

### Are agent skills just prompts?

No. A skill contains instructions, so part of it reads like a prompt. Around them it adds a trigger description, supporting files, scripts, and review gates. It lives in a directory, so it can be versioned.

### What is the difference between a system prompt and an agent skill?

A system prompt sets standing behavior for every conversation. An agent skill owns one recurring workflow and comes into play when the work matches its trigger. I keep general preferences in the first and procedures in the second.

### When should you keep a prompt instead of building a skill?

Keep the prompt for discovery and one-off work. The second time I ask is evidence that something is recurring. By the third time, the workflow should be a skill or part of an existing owner skill.

### Where do agent skills fit alongside MCP servers?

They are complementary. An MCP server exposes tools to the agent. A skill packages one workflow: when to start, which steps to follow, and what must exist at the end.

## Turn recurring workflows into production skills

If your team keeps pasting the same instructions into chat, that workflow is ready to become a skill. See [AI agents in production](/en/ai-agents-in-production), or map your first skills with me.

[Book 30 minutes with Stan](https://cal.com/stangirard/thevibecompany).
