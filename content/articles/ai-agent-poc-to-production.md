---
title: "AI agent POC to production: 12-row go/no-go checklist"
seoTitle: "AI agent POC to production: 12-row go/no-go checklist"
seoDescription: "Move an AI agent from POC to production with a 12-row go/no-go checklist: evals, permissions, traces, AI Act Art. 50, and cost per task before go-live."
author: stan-girard
slug: ai-agent-poc-to-production
translationKey: ai-agent-poc-to-production
language: en
summary: "A 12-row go/no-go checklist to move an AI agent from POC to production: for each row, the proof to produce and the text behind it."
publishedAt: 2026-10-14
dateModified: 2026-12-22
complexity: intermediate
topics: AI Adoption, AI Agents, Engineering
coverImage: /images/resources/poc-agent-ia-production/cover-mascotte-v3.webp
coverAlt: "A paper airship prototype in the foreground, the real airship behind it, and the mascot ticking off a checklist"
ogImage: /images/resources/poc-agent-ia-production/cover-mascotte-v3.webp
---

An AI agent leaves the POC stage when every row of a 12-row go/no-go checklist, plus a row 0, holds a written proof. The rows rest on the [ANSSI](https://messervices.cyber.gouv.fr/guides/en-essentiels-ia-agentique) guide of October 2026 (version 1.0), OWASP, Anthropic and Article 50 of the AI Act. One empty cell means the agent stays a POC.

*Updated December 22, 2026.*

:::summary{title="In short"}
- Write one proof per risk before the go, and name the text each proof rests on.
- MIT's “95%” follows a method its authors limit themselves; Gartner's “40%” is a forecast.
- Replay every case several times: 75% per trial drops to about 42% over three runs.
:::

## What does an AI agent POC actually prove?

One thing. On this type of task and with this sample data, the model produces something usable. Everything else remains unproven:

- How the agent holds up on rare, ambiguous or conflicting cases.
- Daily use by your teams.
- An acceptable cost per task at scale.
- A human escalation path that works when the agent gets it wrong.
- Handing the system over without the team that built it.

An agent calls tools and reads context before it proposes an action. In production, every tool becomes a door. Before the go, you need to know which doors are open. You also need a named person who watches them and takes back control.

ANSSI, the French cybersecurity agency, sets the rule in its guide “Securing an agentic AI system”: “Appoint a designated person to be responsible for each measure. Block the deployment of the system if there remain any unacceptable risks.” The guide targets organizations that deploy, configure or integrate an agentic system, off-the-shelf products included. These recommendations carry no legal obligation.

One question comes first. Do you really need an agent? Gartner notes that “Many use cases positioned as agentic today don't require agentic implementations”, and recommends pursuing agentic AI only where the value or [AI project ROI](/en/resources/articles/measure-ai-project-roi) is clear. That is row 0 of the checklist.

## Why do AI agent failure rates vary so much?

Because each figure comes from a different method. MIT's “95%” rests on interviews and disclosures, with a limit its authors state themselves, while Gartner's “40%” is a forecast.

The “95%” comes from an MIT report, project NANDA: [”The GenAI Divide: State of AI in Business 2025”](https://mlq.ai/media/quarterly_decks/v0.1_State_of_AI_in_Business_2025_Report.pdf), version 0.1 from July 2025, covering January to June 2025. The link leads to a copy of the PDF hosted by mlq.ai. [Fortune](https://fortune.com/2025/08/18/mit-report-95-percent-generative-ai-pilots-at-companies-failing-cfo/) summarized it on August 18, 2025: 95% of the generative AI pilots studied showed no measurable impact on the P&L.

The method rests on three sources. The report draws on more than 300 publicly disclosed initiatives, interviews with 52 organizations and 153 responses from senior leaders gathered at four conferences. Its authors flag the limit. These figures rest on individual interviews, not on company accounts, and the definition of success varies from one organization to another. They therefore call their figures “directionally accurate”. For task-specific tools, the report counts 60% of organizations evaluating, 20% piloting and 5% implementing them with a lasting impact. Success there means deployment beyond the pilot, with measurable KPIs, and ROI measured six months after the pilot.

Gartner forecasts, in a [press release of June 25, 2025](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027), the cancellation of over 40% of agentic AI projects by the end of 2027. It names escalating costs, unclear business value and inadequate risk controls as the causes. It is a forecast. The investment figures in the same release come from a January 2025 poll of 3,412 webinar attendees. Gartner also estimates that only about 130 of the thousands of agentic AI vendors are real.

A survey tells another story. In LangChain's [State of Agent Engineering](https://www.langchain.com/state-of-agent-engineering), 57.3% of respondents have agents running in production. The survey is public. It ran from November 18 to December 2, 2025 and gathered 1,340 responses from LangChain's audience. One third of respondents cite quality as their primary blocker. 89% have some form of observability and 62% detailed tracing, but only 52.4% run offline evaluations on test sets. That gap matters. Traces without evaluation tell you what happened, without saying whether it was good.

## What belongs in an AI agent go/no-go checklist?

Twelve rows plus a row 0. Each row asks for a written proof before the go and points to the text that justifies it. The checklist takes the nine criteria of the original version (scope, real data, success criterion, owner, escalation, observability, permissions, cost, handover) and extends them.

| # | Row | Proof to produce before the go | Basis |
|---|---|---|---|
| 0 | Do you really need an agent? | One sentence: why a workflow or an assistant is not enough | Gartner, 06/25/2025 |
| 1 | Written mission, out-of-scope cases listed | Mission document and refused cases | ANSSI; “Bounded use case” criterion |
| 2 | Eval set drawn from real failures | 20 to 50 real cases, anonymized if needed | Anthropic, 01/09/2026; “Real data” criterion |
| 3 | Go/no-go criterion written before the test | Numeric threshold and the name of who signs it off | “Measurable success” criterion; MIT: success = measurable KPIs |
| 4 | Consistency measured | Each case replayed several times, “all trials succeed” rate | Anthropic, pass^k |
| 5 | One human owner per measure, and an escalation path that works | Names (not a committee); queue, doubt thresholds, on-call person | ANSSI; “Business owner” and “Human escalation plan” criteria |
| 6 | Actions classified: autonomous, human approval, forbidden | Table of the agent's actions | ANSSI; “Progressive permissions” criterion |
| 7 | Authorization outside the model, deny by default | Check on the called system's side | ANSSI; OWASP, authorization in downstream systems |
| 8 | Functions, permissions and autonomy kept minimal | List of tools and scopes, each justified | OWASP LLM06; ANSSI |
| 9 | Replayable traces, logs out of the agent's reach | One request → authorization → action → result trace, replayed | ANSSI; LangChain; “Observability” criterion |
| 10 | Call caps and emergency stop | Limit and a tested shutdown procedure | ANSSI; OWASP, rate limiting |
| 11 | Transparency if the agent talks directly to people | “You are talking to an AI” message from the first exchange, or a “non-direct interaction” analysis | AI Act, Art. 50(1); Commission FAQ |
| 12 | Cost per successful task and internal handover | Budget at the expected volume, runbook, access, docs | “Cost per task” and “Internal handover” criteria |

Copy-ready version of the checklist:

```markdown
# AI agent go/no-go checklist
0. Do you really need an agent? Proof: why a workflow or an assistant is not enough.
1. Written mission, out-of-scope cases listed. Proof: mission document and refused cases.
2. Eval set drawn from real failures. Proof: 20 to 50 real cases, anonymized if needed.
3. Go/no-go criterion written before the test. Proof: numeric threshold and the name of who signs it off.
4. Consistency measured. Proof: each case replayed several times, "all trials succeed" rate.
5. One human owner per measure, and an escalation path that works. Proof: names (not a committee); queue, doubt thresholds, on-call person.
6. Actions classified: autonomous, human approval, forbidden. Proof: table of the agent's actions.
7. Authorization outside the model, deny by default. Proof: check on the called system's side.
8. Functions, permissions and autonomy kept minimal. Proof: list of tools and scopes, each justified.
9. Replayable traces, logs out of the agent's reach. Proof: one request → authorization → action → result trace, replayed.
10. Call caps and emergency stop. Proof: limit and a tested shutdown procedure.
11. Transparency if the agent talks directly to people. Proof: "you are talking to an AI" message from the first exchange, or a "non-direct interaction" analysis.
12. Cost per successful task and internal handover. Proof: budget at the expected volume, runbook, access, docs.
```

## Which proof fills each row of the go/no-go checklist?

Each group of rows calls for its own kind of proof. The sections below take them in order, with the source behind each one.

### Rows 0 to 4: the mission and the evaluation

The written mission states which task the agent does and which it refuses, with out-of-scope cases listed. The eval set comes from production tickets, files or messages. It can stay small. For [Anthropic](https://www.anthropic.com/research/demystifying-evals-for-ai-agents), “20-50 simple tasks drawn from real failures is a great start”. If the agent already runs, Anthropic suggests starting from your bug tracker and support queue.

You write the go/no-go criterion before the test. It can rest on usage rate, time saved or quality signed off by a business owner. Then comes consistency. Anthropic's pass^k metric gives the probability that all k trials of the same case succeed. According to Anthropic, an agent with a 75% per-trial success rate passes all three trials of a case only 42% of the time, that is (0.75)³. Run the same calculation at 90% per trial and you get 0.9³ = 0.729. Three successful trials on the same case happen only 73% of the time. Anthropic considers this metric especially important for customer-facing agents.

### Rows 5 to 8: owners, actions and permissions

Each measure gets its own human owner. The business owner, who decides whether an answer is acceptable, is a named person. Escalation completes row 5. When the agent hesitates or gets it wrong, the case goes to a queue, based on written doubt thresholds, and lands with an on-call person. ANSSI then asks you to sort possible actions into three categories: autonomous execution, mandatory human approval, forbidden action. For an action that needs approval, the approver sees the exact action, its goal and its expected effects. Only the approved action runs. The approval mechanism stays out of the agentic system's reach.

Authorization checks happen outside the model. ANSSI asks you to authenticate the requester and check their rights against a policy the model cannot change: “Deny the action by default.” [OWASP](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) files this risk under LLM06:2025, “Excessive Agency”, with three causes: excessive functionality, excessive permissions, excessive autonomy. Its main fix is to implement authorization in downstream systems, without letting the LLM decide whether the action is allowed. OWASP also recommends a human in the loop to approve high-impact actions.

The progression from the original checklist still holds: read first, write under control, send only after human validation. ANSSI adds a condition. You widen autonomy only after you have verified that the security measures and incident procedures work.

### Rows 9 and 10: traces and the emergency stop

A useful trace lets you replay a tool call, a prompt and a decision. ANSSI asks for logs out of reach of the agent's changes, to rebuild the request → authorization → action → result sequence. The simplest proof? Replay one of those sequences in front of the owner.

Caps limit the damage. ANSSI recommends limiting the number of successive calls between agents, planning an emergency stop with access revocation and keeping secrets out of the model's context. OWASP asks for logging and rate limiting.

### Row 11: Article 50 of the AI Act

Article 50 of the AI Act has applied since August 2, 2026, according to the [European Commission FAQ](https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act), last updated on July 24, 2026. A provider of an AI system that interacts directly with people must inform them that they are interacting with an AI, unless this is obvious, from the first interaction. The FAQ sets four cumulative criteria. One of them requires a direct interaction: the AI itself communicates with the person, with no human intermediary. The grace period until December 2, 2026 covers only the marking set out in Article 50(2), for systems placed on the market before August 2, 2026.

A draft reviewed and sent by a human is therefore not, a priori, a direct interaction under these criteria. This reading comes from the text itself. Have your lawyer confirm it.

### Row 12: cost and handover

Two proofs close the checklist. You measure cost per successful run, at the expected volume, with a known budget and an alert if it drifts. Deliverables prove the internal handover: docs, access, runbook and training. Your team must be able to evolve the system without the vendor.

## Support draft agent: what does the filled checklist look like?

Below is a fictional version for an agent that writes support reply drafts, which a member of the support team reviews. No figure in it is real. Thresholds stay in the form [x]%.

| # | Row | Fictional filled-in example |
|---|---|---|
| 0 | Do you really need an agent? | The agent reads the customer history and picks the documents to cite; a fixed reply template can't do that |
| 1 | Mission | Draft replies for billing tickets; refuse legal disputes and account deletion requests |
| 2 | Eval set | [x] real anonymized tickets, taken from replies the support team corrected |
| 3 | Go/no-go criterion | Draft accepted without rewriting on [x]% of cases, signed off by the support lead |
| 4 | Consistency | Each case replayed 3 times; “all trials succeed” threshold set at [x]% |
| 5 | Owners and escalation | One name for evaluation, one name for access, one name for the emergency stop; doubt or dispute: ticket sent back to queue [x], on-call person named |
| 6 | Classified actions | Read a ticket: autonomous; save a draft: autonomous; send: human approval; refund: forbidden |
| 7 | Authorization | The ticketing service checks the agent's rights on every call; deny by default |
| 8 | Minimal permissions | Read access to tickets and docs, write access to drafts only |
| 9 | Traces | One request → authorization → action → result sequence replayed in front of the support lead |
| 10 | Caps | [x] calls per ticket; access shutdown tested once before the go |
| 11 | Article 50 | Draft reviewed and sent by a support agent: “non-direct interaction” analysis sent to the lawyer |
| 12 | Cost and handover | Cost per accepted draft tracked weekly; runbook and access handed to the internal team |

## Which three mistakes block production go-live?

Demo-only evals and hidden tool calls top the list. Removing the human too early completes it.

Start with the eval set. Examples picked for the demo prove little. The set has to come from real cases, and a lab number without real usage says almost nothing.

Next, tool calls. What the agent reads, calls and proposes must stay auditable.

Last, the human. Keep a person in the loop as long as the risk justifies it. Widen autonomy only after you have checked your security measures and incident procedures.

For the big picture (tools, memory, authority, measurement), read the [guide to AI agents for business](/en/resources/articles/ai-agents-for-business). The checklist also serves as the basis for the [AI agents in production](/en/ai-agents-in-production) offer. Once you have picked a vendor, here is [how a project with an AI development agency runs, from the first call to production](/en/resources/articles/working-with-an-ai-development-agency).

## FAQ

### What timeline moves an AI agent from POC to production?

It depends on scope and constraints: data, security, integrations. The fixed point sits before the start. Write the success criterion first. Then fill in the checklist.

### Do you always need a human in the loop?

For a first business deployment, almost always. Start in read-only or draft mode under validation, and widen permissions when the metrics and the business allow it. If the agent answers people on its own, Article 50 of the AI Act requires telling them they are talking to an AI from the first exchange.

### Is a good lab accuracy score enough?

No. A lab number without real usage says almost nothing, and an average rate hides inconsistency. Replay each case several times: according to Anthropic, a 75% per-trial success rate gives about 42% of cases passing three times out of three. Measure what your teams actually accept.

### Who maintains the agent after go-live?

Decide before the go. Either your team takes the system over with docs, a runbook and training, or you plan a maintenance engagement. An agent with no business owner and no observability stays a POC.

### Which metrics prove an AI agent POC is ready for production?

Rows 1 to 4 and row 12 hold them. Row 1 fixes the scope the numbers apply to. Row 2 asks for an eval set of 20 to 50 real cases drawn from real failures. Row 3 sets a numeric threshold before the test, such as the share of outputs your business team accepts. Row 4 checks consistency over several runs: per Anthropic, 75% success per trial gives about 42% of cases passing three times in a row. Row 12 tracks cost per successful task at the expected volume.

## Move from POC to an agent that holds up

You have a pilot that works in a demo. You want to know whether it is ready for production. Bring your use case, your constraints and what “success” means for you.

[Book 30 minutes with Stan](https://cal.com/stangirard/thevibecompany).
