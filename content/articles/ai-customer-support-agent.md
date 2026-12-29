---
title: "AI customer support agent: drafts your team can send"
seoTitle: "AI customer support agent: drafts your team can send"
seoDescription: "An AI customer service agent can send replies alone or draft them for a human. LocService's team reviews those drafts before they go out to customers."
slug: ai-customer-support-agent
translationKey: ai-customer-support-agent
language: en
summary: "What an AI customer service agent is, why to start with drafts a human reviews, and how LocService uses those drafts on real tickets."
publishedAt: 2026-10-15
dateModified: 2026-12-29
complexity: intermediate
topics: AI Agents, AI Adoption, AI Operations
author: stan-girard
coverImage: /images/resources/agent-ia-support-client/cover-mascotte-v3.webp
coverAlt: "The mascot drafts a reply that a human support agent approves before it goes out through a pneumatic tube"
ogImage: /images/resources/agent-ia-support-client/cover-mascotte-v3.webp
---

An AI customer support agent, also called an AI customer service agent, is software that reads a customer's request and writes a reply. It can send the reply itself or draft it for a person to review and send. Start with reviewed drafts to see which replies your team uses on real tickets.

LocService's support team uses AI drafts on [87% of tickets](/en/case-studies/locservice). The assistant The Vibe Company built for LocService has never sent a single reply.

That was a choice. LocService is a peer-to-peer property rental platform that handles several hundred support tickets a day. The right answer depends on each customer's file. A mistake by the AI shows right away, and it goes out with LocService's name on it.

[To automate without hurting service](/en/resources/articles/ai-automation-which-processes-first), count how many drafts your team actually uses. Then hand over the send button one kind of ticket at a time.

## Who sends the reply when you use an AI customer support agent?

An autonomous agent answers the customer directly. In draft mode, a support agent reads the draft, fixes it if needed, then sends it.

On a good day, either kind gets the customer the right answer. The difference shows when the agent gets it wrong.

| | Autonomous agent | Reviewed drafts |
| --- | --- | --- |
| Who sends the reply | The AI | A support agent |
| Who sees a mistake first | The customer | The agent reviewing the draft |
| What you measure | Requests closed without a person | Share of drafts the team uses |
| What you have to build around it | An easy way to reach a person | A review step fast enough to be worth using |

Say a customer asks why a payment was refused. An agent that has only read your help pages answers in general. If it sends that answer by itself, the customer gets a confident paragraph that has nothing to do with their account. In draft mode, the same weak answer lands in front of a colleague who knows better. It dies there.

A draft nobody sends is invisible outside your team. You can run [AI agents in production](/en/ai-agents-in-production) on live tickets for as long as you need without letting them send a single reply.

Both kinds can live on the same support desk. Simple questions with one answer can go to an autonomous agent. When the answer depends on the customer's file, have a person review the draft. Send sensitive cases straight to a person.

For the difference between a chatbot and a background agent, see this [comparison of chatbots and AI agents](/en/resources/articles/chatbot-vs-ai-agent).

## Why start with a person reviewing each reply?

A reviewer can catch mistakes before customers see them. Even with a person sending every reply, a support team can resolve more issues per hour.

In [Generative AI at Work](https://www.nber.org/papers/w31161), Brynjolfsson, Li and Raymond tracked the rollout of a generative AI assistant to 5,179 customer support agents. The NBER published the study. With the assistant, agents resolved 14% more issues per hour on average. Novice and low-skilled workers improved by 34%. Experienced, highly skilled ones barely moved.

People still answered the customers. The assistant worked alongside them.

Klarna reported its own figures for autonomous replies. On February 27, 2024, [Klarna announced](https://www.klarna.com/international/press/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month/) that its AI assistant had handled two-thirds of its customer service chats in its first month, the equivalent work of 700 full-time agents. The same announcement said customers could still choose a live agent.

Thirteen days earlier, a tribunal in British Columbia had [found Air Canada liable](https://businesslawtoday.org/2024/02/bc-tribunal-confirms-companies-remain-liable-for-information-provided-by-ai-chatbot/) for wrong information its chatbot gave a customer about a bereavement fare. It's one ruling in one province. Plan around it anyway. Your company answers for what its agent says.

The EU adds a transparency rule. [Article 50 of the AI Act](https://artificialintelligenceact.eu/article/50/) covers AI systems meant to interact directly with people. They must be designed so those people know they are dealing with an AI, unless that is obvious from the context. A draft that a support agent reviews and sends may be a different case, so check with your lawyer.

## What does an AI customer support agent need to write a good reply?

LocService's assistant needs the customer's file and rules for deciding which answer applies. The same question can have a different answer depending on the type of customer.

The assistant reads all of LocService's past tickets and internal documentation. It connects to LocService's internal APIs to check the customer's file. Classification rules identify the type of case before the assistant drafts a reply to each new ticket, tailored to the customer's profile and history. The team decides what to send.

LocService tracks whether the team uses the draft on each live ticket. Nobody scores the assistant on a test set chosen in advance. Edited drafts count, too. A support agent fixes the reply when needed.

For other ways to measure the return on a project, see the guide to [AI ROI metrics](/en/resources/articles/measure-ai-project-roi).

## Which tickets can the agent answer on its own?

Look for simple questions where your team sends nearly every draft as written. Start with your own tickets before you choose a tool.

1. Export a recent batch of tickets and sort it into three piles. Separate simple questions with one answer from those that depend on the customer's file. Set sensitive cases aside for a person.
2. For the second pile, give the assistant access to past tickets, internal documentation and the customer's account.
3. Turn on drafts only. A support agent reviews every reply, and you track whether the drafts get used.
4. Write down which type of customer gets which answer and which tickets go straight to a person.
5. Widen the agent's authority one category at a time, and only when the usage figures support it.

The sorting comes first because it tells you how much of your volume an autonomous agent could ever handle, and how much needs the customer's file. Without it you are choosing a product for tickets you haven't looked at.

At step three, a person still touches every ticket. That's the cost of the first phase. In the NBER study, agents resolved more issues per hour even with that review step. Reviewing a good draft beats starting from a blank reply. Reviewing a bad one doesn't, which sends you back to context and rules.

Step four helps new hires, too. If the right answer for each type of customer lives only in your senior agents' heads, neither an assistant nor a new hire can apply it.

At step five, look at what your team rewrites. If the same category keeps needing edits, check the context and the rules for gaps. When you do let the agent answer alone, keep an obvious route to a person and tell customers they're talking to an AI.

Buying or building comes out of the same sorting. If your tickets are mostly simple questions and your knowledge fits in a help center, an off-the-shelf helpdesk tool can be enough. Test it on your tickets first. Building makes sense when the right answer lives in your internal systems and in rules specific to your business, which was LocService's situation. Cost depends on that choice and on the integrations, so be wary of any figure quoted before someone has looked at your tickets.

If you build, see the guide to [taking an AI agent from POC to production](/en/resources/articles/ai-agent-poc-to-production). For agents beyond the support desk, there is a wider [guide to AI agents for business](/en/resources/articles/ai-agents-for-business).

Go back to the refused payment. Would you send the draft as written?

Open this week's queue and pick the category your team answers most often. Who should press send today? If the answer is a person, start with reviewed drafts.

## FAQ

### What is an AI customer service agent?

An AI customer service agent is software that reads a customer's request, pulls the context it needs and writes a reply. Some agents send that reply themselves. Others draft it for a support agent, who reviews it and sends it. At LocService, The Vibe Company's assistant drafts the replies. A person sends every one.

### Can an AI customer service agent replace a support team?

An AI customer service agent can take on simple, closed questions, but replacing the whole team is a much bigger bet. In the NBER study Generative AI at Work, people still answered the customers, and the largest gains went to novice and low-skilled workers. At LocService, a support agent reviews and sends every reply. A tribunal has also held Air Canada liable for wrong information from its chatbot, so your company still answers for what the agent says.

### Can I use ChatGPT for customer service?

You can use a general-purpose assistant such as ChatGPT to help write customer service replies, as long as a person reads each one before it goes out. At LocService, what made the drafts right was the real customer context pulled from internal systems, plus rules that recognize the case before drafting. Whatever tool you use, check that it can see the customer's file and follow your rules.

### Do I have to tell customers they are talking to an AI?

In the EU, customers have to be told when an AI system interacts with them directly. Article 50 of the AI Act has applied since August 2, 2026. It requires that people be informed they are interacting with an AI system unless that is obvious, and the [European Commission](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) names chatbots as an example. A reply drafted by AI but reviewed and sent by a support agent may be a different case, so confirm yours with a lawyer.

### Can I test an AI support agent without customers seeing it?

Yes. In draft mode, an AI support agent writes replies that customers never see unless a person sends them. A draft nobody sends stays invisible outside your team, so you can trial the agent on live tickets for as long as you need, and its bad days stay internal.

### What does an AI customer service agent cost?

The cost depends on whether you buy a helpdesk tool or build an agent and which integrations you need. The Vibe Company's projects range from €10,000 to €400,000 across all types of work. That range isn't a quote for a support agent. See the guide to [AI project cost](/en/resources/articles/ai-project-cost).

## What should you bring to a first conversation about your tickets?

Bring an export of recent tickets. It's enough to start sorting them by who should press send.

*Updated on December 29, 2026. The external sources were read on November 16, 2026. The LocService figure comes from The Vibe Company's own case study.*

Stan Girard and Antoine Dewez founded The Vibe Company in 2024 after Quivr went through Y Combinator (W24). The Paris agency built LocService's assistant. [Book 30 minutes with Stan](https://cal.com/stangirard/thevibecompany) to go through which tickets suit drafts, which could be automated, and which should stay with a person.
