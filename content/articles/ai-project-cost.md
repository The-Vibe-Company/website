---
title: "AI Project Cost in 2026: Published Prices by Project Stage"
seoTitle: "AI Project Cost in 2026: Published Prices by Project Stage"
seoDescription: "Real AI project cost in 2026: €10,000 to €400,000 project ranges, live API token rates, hidden production costs, French CIR/CII credits and budget controls."
slug: ai-project-cost
translationKey: cout-projet-ia
language: en
summary: "What an enterprise AI project actually costs in 2026: €10,000 to €400,000 project ranges, December 2026 API token prices, hidden production costs, engineering levers, and French CIR/CII tax credits."
publishedAt: 2026-12-28
complexity: intermediate
topics: Strategy, AI Adoption, AI Agents
author: stan-girard
coverImage: /images/resources/cout-projet-ia/cover.webp
coverAlt: "Enterprise AI project cost breakdown: build budgets, API token rates and production run"
ogImage: /images/resources/cout-projet-ia/cover.webp
---

In France, The Vibe Company’s AI projects **start at €10,000 and can reach €300,000 to €400,000** in 2026. Budget separately for development and ongoing operations. Take an agent that drafts quotes. The model can stay the same. Costs change when the agent needs permission to write to your CRM.

*Updated on December 28, 2026.*

## What should you budget at each stage of an enterprise AI project?

Where does the agent’s job end? A draft lets your sales lead check whether the agent applies the right discounts. Saving that quote to a customer record means your engineers also need to handle failed writes.

These four tiers give you a rough guide to The Vibe Company’s published range. Data quality affects integration costs.

| Stage | Typical scope | Position in the TVC range | Sourced public benchmark | What to check |
| --- | --- | --- | --- | --- |
| Discovery and focused prototype | Draft quotes from representative customer files | Starting at €10,000 | The public [Diag Data IA](https://www.entreprises.gouv.fr/priorites-et-actions/transition-numerique/accompagner-les-entreprises-dans-leur-transition/le-plan) programme costs €10,000 excl. VAT for 8 days of expert work. Published prices: [RIKŌ](https://riko-automatisation.fr/tarifs)’s supervised AI agent pilot (€9,900 to €15,000 excl. VAT). [Genee](https://www.genee.tech/llms.txt)’s AI agent proof of concept (€12,000 to €18,000). | Can sales agree on what counts as a correct quote? |
| First production tool | Read account details and save quotes in the CRM | Lower end | Published prices: RIKŌ’s AI agent integrated into the company’s IT system (€15,000 to €25,000 excl. VAT). Genee’s production-ready MVP for enterprise AI agents (€25,000 to €45,000). | Whose permissions govern the write? |
| Rollout across teams | Connect the CRM and ERP, automate evaluations and monitor usage | Middle to upper end | Published prices: Genee’s multi-agent platform (€50,000 to €80,000 or more). RIKŌ’s multi-agent architecture or critical process (from €25,000 excl. VAT). | Do tests cover each team’s discount rules? |
| Business-critical or regulated deployment | Restrict access and trace sensitive actions | Upper end, up to €300,000 or €400,000 | No published market range found for this tier. Estimates from 2026 public procurement notices ([YZ Automation study of BOAMP data](https://yz-automation.fr/etude-ia-marches-publics-2026)): Auvergne-Rhône-Alpes Tourisme, agentic RAG platform (€325,000 excl. VAT). Action Logement Services, customer chatbot (€316,000 excl. VAT). SITIV, AI solutions (€260,000 excl. VAT). | Who takes over if the agent fails? |

Give each supplier the same scenario. The CRM saves a quote. The connection drops before confirmation. Can the agent safely retry? Ask where the estimate covers recovery and duplicate prevention.

## Which expenses belong in the build and run budgets?

The **build** pays for data preparation, integrations, business rules and the initial test suite. The **run budget** covers API usage, hosting, connector maintenance and staff time spent reviewing quotes.

The [AI project cost breakdown](/en/data/ai-project-cost) helps estimate each budget item.

Follow one quote through approval. The agent reads the request, searches the catalogue and feeds the results back into the model. A product code is missing. The agent searches again. Each pass adds input and output tokens. Providers can also bill reasoning tokens as output, even if the rep sees a short reply.

December 2026 API prices are in dollars per million tokens. To reconcile conflicting contract terms with [Claude Opus 5.6](https://platform.claude.com/docs/en/about-claude/pricing), budget $4 for input and $20 for output. Drafting a proposal with Claude Sonnet 5.6 costs $2 per million input tokens and $10 per million output tokens.

To check overlapping discounts with [GPT-6.3 Astra](https://developers.openai.com/api/docs/pricing), budget $8 per million input tokens and $40 per million output tokens. For product code extraction, [Gemini Helium](https://ai.google.dev/gemini-api/docs/pricing) costs $1.50 per million input tokens and $7.50 per million output tokens.

Across all four models, **output costs 5 times as much as input** for the same token count. A million input tokens and a million output tokens on Claude Sonnet 5.6 cost $12 in total.

Divide total API spend by the number of approved quotes. Count abandoned drafts too. If a rep gives up and finishes the quote by hand, the API charges still count.

At one client, 300 developers spend €80,000 a month on API access. That works out to about €267 per developer per month.

For a sales agent, price every API call it takes to get a quote approved.

## What hidden costs surface in production?

In a demo, you hand the agent the right price list. In production, it might also find an expired copy in a shared folder. Which prices applied on the quote date? Budget time to identify the authoritative source and remove duplicate records. Who keeps the catalogue current?

The CRM holds negotiated terms. The ERP holds product codes. The connector needs to respect the rep’s permissions in both systems. Test a revoked permission. If the rep loses access to an account, the agent should lose access too.

When [moving an AI agent from proof of concept to production](/en/resources/articles/ai-agent-poc-to-production), collect real cases and record the expected outcome for each. Include the revoked account. Automate those tests and rerun them whenever the model or application code changes.

A discount looks suspicious. Can the sales manager trace it back to the price list and the rule the agent applied? Budget for logging, monitoring and time spent resolving exceptions. If reps rebuild every quote to check the maths, that time eats into the savings.

Execution logs can contain personal data. Decide what to retain and who can read it under the GDPR. Include these rules in your [custom AI app development](/en/custom-ai-app-development) brief.

## Where can you cut costs without sacrificing quality?

[KPMG reports](https://kpmg.com/fr/fr/media/press-releases/2026/05/ai-pulse-survey-2026.html) that only 8% of companies can demonstrate measurable ROI on their AI projects. Before rollout, time the full approval process. Include revisions. To [measure AI project ROI](/en/resources/articles/measure-ai-project-roi), compare quotes of similar complexity and count the time reps spend checking the agent’s work.

Start with the hardest cases. Check whether a frontier model can handle them. Then test a lighter model on product code extraction. Does it pass the same tests? Give it that step. Reserve the more capable model for exceptions that justify the extra cost.

A missing product code can send the agent searching indefinitely. A prompt leaves the stopping decision to the model. Cap tool calls in code. When the agent hits the limit, send the rep the unresolved item. Enable context caching for repeated instructions and stable catalogue content.

Who can fix the connector when the CRM changes? Your engineers may already maintain that integration and need help testing [AI agents in production](/en/ai-agents-in-production). That division of work helps you [compare an AI agency, a freelancer and an IT services firm](/en/resources/articles/ai-agency-vs-freelancer-vs-it-services). Tell [The Vibe Company, an AI agency in Paris](/en/ai-agency-paris), which tasks your engineers will handle. The team can then price ongoing support separately.

## Which French funding schemes can reduce your net AI project cost?

Bpifrance’s Diag Data IA programme can subsidise discovery and project selection. Where do reps lose time? They might spend longer tracking down prices than drafting quotes.

France’s research tax credit, the crédit d'impôt recherche (CIR), requires evidence of a technical obstacle and the R&D work undertaken. Article 244 quater B of the French tax code sets [a 30% rate](https://entreprendre.service-public.gouv.fr/vosdroits/F23533) for eligible R&D spending below €100 million. In mainland France, each euro of qualifying research payroll can generate €0.42 in CIR.

Since January 1, 2025, the [crédit d'impôt innovation (CII)](https://entreprendre.service-public.gouv.fr/vosdroits/F35494) has covered 20% of eligible innovation spending for small and medium-sized enterprises. The annual spending cap is €400,000. That puts the maximum annual credit at **20% × €400,000 = €80,000**.

Check [French AI funding and tax credit eligibility](/en/resources/articles/fund-ai-project-france-cir-cii) for your company and each expense before budgeting for a credit. This is not tax advice.

## FAQ

### What’s the minimum budget for an AI project in France?

The Vibe Company’s projects start at €10,000. Pick one task. Make sure your team can judge the results using real examples.

### Why do output tokens cost more?

A model can process input tokens in parallel, but it generates a response token by token. Providers bill generation separately. For the four models above, each output token costs 5 times as much as an input token.

### Is a subscription cheaper than API access?

A subscription makes costs predictable if the plan covers your team’s usage. For an agent embedded in a CRM, measure the full API cost per approved quote. Include retries.

### When does the investment pay off?

Compare the cost per approved quote before and after launch at the same quality standard. Deduct operating costs from the savings. The project pays for itself when cumulative net savings cover the initial build.

## What does an AI project cost in France in 2026?

The Vibe Company’s AI projects in France start at €10,000 for a focused prototype. Critical deployments can reach €300,000 to €400,000. Budget separately for the initial build and ongoing API usage, hosting, maintenance and human review. Compare the cost per approved quote before and after launch, including retries and corrections.

To price a specific workflow, [book a call with Stan Girard](https://cal.com/stangirard/thevibecompany).
