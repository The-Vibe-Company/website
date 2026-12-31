---
title: "Vibe coding: what it is, where it works and where it breaks"
seoTitle: "Vibe coding: what it is, where it works and where it breaks"
seoDescription: "What is vibe coding? The definition, Karpathy's February 2025 post, how the loop works, where it works, where it breaks and the rules to follow at work."
slug: vibe-coding-explained
translationKey: vibe-coding
language: en
summary: "What vibe coding is, why it multiplies good and bad practice alike, where it works and where it breaks, six rules for doing it properly and the frame a company needs around it."
publishedAt: 2026-12-04
dateModified: 2026-12-31
complexity: beginner
topics: Vibe Coding, AI Adoption, Engineering
author: stan-girard
coverImage: /images/resources/vibe-coding/cover-mascotte.webp
coverAlt: "The Vibe Company mascot holds a gauge in front of a laptop displaying code, near a grey silhouette"
ogImage: /images/resources/vibe-coding/cover-mascotte.webp
---

Vibe coding means building software by describing it to an AI that writes the code. Andrej Karpathy introduced the term in February 2025. It is a multiplier: it amplifies what you already know how to do, well or badly. It works where the result can be measured and breaks where nothing measures it.

Two people open the same tool and get different software. The one who doesn't know architecture gets something that works, then turns into a mess over time.

This guide brings together Simon Willison's definition, the Canadian Centre for Cyber Security guidance of October 29, 2026 and my practice since August 2025.

*Updated December 31, 2026.*

## What is vibe coding, exactly?

Vibe coding is a way of programming where you describe the need in plain language and an LLM generates the code. An LLM (large language model) is the kind of AI that produces text, and therefore code, from an instruction called a prompt.

In the original sense of the term, a vibe coder tells the AI what they want and checks that it works without reading the code.

In the loop [Google Cloud](https://cloud.google.com/discover/what-is-vibe-coding) describes, you explain what you want in plain language. The AI writes the code. You run it, tell the AI what went wrong and keep testing each fix until you get the result you wanted. In my experience, that loop only works if you can measure the result.

Take a task dashboard. When you filter by team member, a test can check that the tasks you see belong to the person you picked.

The term comes from Andrej Karpathy, an OpenAI co-founder and former head of AI at Tesla. Simon Willison [quotes his original post in full](https://simonwillison.net/2025/Mar/19/vibe-coding/). Karpathy describes a kind of coding where you "forget that the code even exists". He accepts everything the tool suggests. He no longer reads the diffs, the differences between two versions of the code. His own verdict: "not too bad for throwaway weekend projects". According to [French Wikipedia](https://fr.wikipedia.org/wiki/Vibe_coding), the Merriam-Webster dictionary listed the word the following month.

On March 19, 2025, Simon Willison drew a line. For him, vibe coding means "building software with an LLM without reviewing the code it writes". Once you have reviewed that code, tested it thoroughly and can explain it to someone else, he calls it software development. Wikipedia puts the test another way: the user accepts the code without fully understanding it.

So two practices share one tool. Willison was already seeing the word applied to any code written with the help of AI. This guide keeps that broad sense and separates the two practices with two questions: who reviews, and who measures?

## Why does vibe coding multiply mistakes too?

The tool amplifies the person holding it and doesn't fix what they don't know, so vibe coding multiplies their mistakes too. The way I put it: vibe coding is a multiplier. Bad, you multiply what you do badly. Good, what you do well. Many people think everyone reaches the same level with it. The quality of the output, in my experience, varies a lot from one person to the next.

Since August 2025, I have built almost all my software this way. I started earlier, as soon as Claude Code came out, when the output quality was poor.

Security shows the effect well. In [a study by the vendor Veracode](https://www.veracode.com/blog/spring-2026-genai-code-security/), updated in spring 2026, 45% of generation tasks introduce a known security flaw. Only 55% end in secure code. The scope matters. The test covers 80 coding tasks in 4 languages. Each function can be written in a secure or an insecure way, and the prompt gives no security guidance. Syntax correctness passed 95%. The code runs. Nothing says it is safe.

The Canadian Centre for Cyber Security, a government body, widens the list in [its guidance of October 29, 2026](https://www.cyber.gc.ca/en/guidance/managing-security-risks-vibe-coding-itsm60043). By its account, an AI can produce fragile or bloated code. It can deliver an application that cannot scale. It can also leave vulnerabilities or data leaks in it.

Feeling misleads too. In 2025, [a randomized controlled trial by METR](https://arxiv.org/abs/2507.09089) followed 16 experienced open-source developers across 246 tasks, with early-2025 tools. After the study, they estimated that AI had cut their completion time by 20%. The measurement said the opposite: 19% more time. METR published [an update on February 24, 2026](https://metr.org/blog/2026-02-24-uplift-update/). It believes developers are likely more sped up in early 2026. Its newer data, it adds, is "only very weak evidence" of that. So that figure is dated. The gap between feeling and measurement remains: a reason to measure.

## Where does vibe coding work, and where does it break?

In my experience, vibe coding works very well when the model can measure its own result, and it breaks on the front end, where the result is hard to measure. The backend is the server side of an application: the data and the APIs. The front end is the screens.

The table sums up that experience, mine and my team's. It holds for my projects, and may not hold for yours.

| Area | Verdict | Why |
| --- | --- | --- |
| Backend | Works very well | The result can be measured, and the model can measure it itself |
| Research and performance iterations | Works very well | The result can be measured here too |
| User journeys tested by the model | Works well | The model tests the user journeys itself |
| New front-end components and pages | "catastrophic the majority of the time" | The result is hard to measure and the taste is not there yet |
| Mobile | Hard at the start | At the start, no MCP servers for the simulators: human validation |

A user journey is the sequence of screens and actions a person goes through to complete a task. [MCP (Model Context Protocol)](/en/resources/articles/mcp-skills-webmcp-explained) is a standard that connects an AI to tools, here a phone simulator.

On mobile, my team validated by hand at the start, for lack of MCP servers for the simulators: running several agents in parallel was very hard. Once those servers came out, the work became much simpler. That took time.

One example, mine: at The Vibe Company, about 20 to 30 agents run almost 24 hours a day. My team relies on two in-house tools, Armada and [OpenBoard](https://github.com/The-Vibe-Company/openboard), a message board and task queue for humans and agents. Everyone on the team has a Claude Code Max subscription and a Codex subscription, each at 200 euros per month, plus Antigravity. The team moves very fast this way, and I described [my method for running a fleet of agents](/en/resources/articles/agentic-engineering-agent-fleet) step by step.

In my practice: for the front end, my team built [All Eyes On Me](https://github.com/The-Vibe-Company/all-eyes-on-me), a public project on GitHub, presented on the [AEOM](/en/portfolio/aeom) page. It tries to improve what LLMs produce on screens. It is in pre-alpha. The problem is still very hard.

For new pages, the order of work matters. Set up the first interface properly, and what follows goes simply and cleanly.

## Which rules make vibe coding hold up?

The six rules below put measurement and review back where the tool imposes neither. Each one names its source: the Canadian guidance, Simon Willison or my practice.

1. **Write the need before the first prompt.** The Canadian Centre asks you to define goals and requirements before you start. When the task needs planning, it advises a series of prompts: each stage is a chance to test and validate. On my projects, that time goes into the ticket, as explained in [my take on Claude Code plan mode](/en/resources/articles/claude-code-plan-mode).
2. **Set up the base interface and the architecture before the pages.** Without architecture, you get something that works and turns into a mess. From my experience, build the first interface carefully before anything else, the account pages for example. The next pages lean on it.
3. **Give the model a way to measure.** In my practice, vibe coding works when the model tests its own result, user journeys included. Start with [fast tests on the machine](/en/resources/articles/ai-software-factory-fast-tests): an agent that waits until the next morning to learn what it broke is no use.
4. **Match review to risk.** The Canadian text places risks on a spectrum: the higher the risk, the more review, testing and approval it asks for. For important operations, turn off auto-accept. Apply Willison's golden rule too: commit nothing you couldn't explain to somebody else. And don't count on the model to review itself alone. In the Centre's words, "a single model's self-review is a weak control on its own".
5. **Isolate the agents.** An agent is AI software that acts in its environment to reach a goal. The guidance recommends a sandbox, a controlled area where the code runs with restricted access to systems and data. It also recommends testing in an isolated environment before you deploy. My team uses [Armada](/en/portfolio/armada), which gives every coding task its own machine.
6. **Put security tests in CI.** CI is the pipeline that runs the tests automatically. Before deployment, the Canadian Centre asks for SAST and DAST testing, meaning an analysis of the code at rest, then of the running application. It also warns about packages the AI makes up, which attackers register to plant malware. Its answer: forbid agents from installing packages alone, and pin versions. A concrete example: [two security agent workflows tested in CI/CD](/en/resources/articles/ci-security-agent).

An example skeleton for rule 1, to adapt to your project. The Canadian Centre for Cyber Security guidance gives this illustrative prompt, quoted word for word in the skeleton:

```text
Goal: Create a task dashboard for my team that shows completed and upcoming tasks. Include a graphic weekly timeline and filters for each team member and their projects.
```

The other lines of the skeleton (out of scope, data, requirements, check) remain to be filled in for your project: this example from the guidance does not give them.

## Can a company use vibe coding?

Yes, on one condition. The level of control must follow the risk of the code produced. That is the position of the Canadian Centre for Cyber Security. A prototype or an internal tool with no sensitive data carries less risk than a tool that handles authentication, secrets or personal information.

The guidance sets two clear limits. Avoid vibe coding when sensitive information is present. Avoid it too when a security flaw would have serious consequences.

That leaves review. A person with limited programming experience may miss a complex defect in generated code. So a qualified programmer or reviewer should verify, correct and approve that code before deployment. Take an example. A product manager can prototype an internal tool with no sensitive data. The component that handles authentication belongs to someone who can review it.

On governance, the same text asks for written policies and trained users, permissions included. It also asks that no sensitive information go into an unapproved AI service. For a tool like Claude Code, the guide to [rolling out Claude Code in a company, from managed settings to the pilot](/en/resources/articles/claude-code-enterprise-rollout) details those settings.

## FAQ

### Who coined the term vibe coding?

Andrej Karpathy, an OpenAI co-founder and former head of AI at Tesla, introduced the term vibe coding in a post on X on February 2, 2025. The Merriam-Webster dictionary listed it the following month as a slang and trending noun.

### Do you need to know how to code to vibe code?

No, for a prototype. According to the Canadian Centre for Cyber Security, vibe coding lets users with limited programming experience build projects. The same guidance states that secure, reliable and production-ready code still requires technical expertise.

### What is the difference between vibe coding and AI-assisted programming?

Review. For Simon Willison, vibe coding means building software with an LLM without reviewing the code it writes. Code you reviewed, tested thoroughly and can explain is software development, even if an LLM wrote it.

### Which tools do people use for vibe coding?

Everyone on my team uses Claude Code Max, Codex and Antigravity. Vibe coding tools fall into three groups. Command-line agents edit project files and run commands. In your editor, an assistant completes your code. Online app generators build the whole app in your browser.

### Is vibe coding a security risk?

Vibe coding is risky when nobody reviews or tests the code. In the study by the vendor Veracode (80 tasks, 4 languages, prompts with no security guidance), 45% of tasks introduce a known flaw. The Canadian Centre for Cyber Security recommends SAST and DAST security testing before deployment.

### Can a company do without developers thanks to vibe coding?

Not without a skilled programmer, according to the Canadian Centre for Cyber Security. Its guidance of October 29, 2026 states that AI tools alone cannot maintain a functional code base. Skilled programmers must provide ongoing human oversight.

## Who should build an application when risk rises?

In a company, vibe coding holds up when someone measures the result and reviews whatever carries risk. The Vibe Company [designs and builds custom AI applications](/en/custom-ai-app-development) for SMEs and mid-sized companies. Delivery runs in short cycles with real code reviews. Budgets range from €10,000 to €300,000 or €400,000 depending on scope.

If you're unsure what you can hand to vibe coding in your project, [book a call with me](https://cal.com/stangirard/thevibecompany).
