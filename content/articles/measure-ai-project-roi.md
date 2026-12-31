---
title: "AI ROI: how to measure it with 5 metrics and a template"
seoTitle: "AI ROI: how to measure it with 5 metrics and a template"
seoDescription: "AI ROI in practice: 5 metrics, a baseline recorded before launch and a calculation template (XLSX, CSV) to measure the return of an AI project."
slug: measure-ai-project-roi
translationKey: measure-ai-project-roi
language: en
summary: "How to measure the ROI of an AI project: a baseline before launch, 5 metrics tracked every week, a simple formula and a decision rule written in advance."
publishedAt: 2026-11-10
dateModified: 2026-12-15
complexity: intermediate
topics: Strategy, AI Adoption
coverImage: /images/resources/roi-ia/cover-mascotte.webp
coverAlt: "The Vibe Company mascot watches a scale weighing an AI gear against a stack of coins, notebook in hand"
ogImage: /images/resources/roi-ia/cover-mascotte.webp
---

AI ROI, the return on investment of an AI project, is calculated like any other investment: measured gains, minus the full cost, divided by the full cost. If your company is launching or running an AI project, the calculation needs a baseline, recorded before launch. That baseline is almost always missing. Only 8% of organizations in KPMG's survey can show established ROI on AI. This guide gives five metrics, when to read each one, a stop, continue or scale rule to write before launch, and a template with a worked example.

:::summary{title="In short"}
Track five metrics, defined before launch and recorded every week.
- **Time per case**: how many minutes the work takes, before and after.
- **Usage rate**: the share of the AI's output that actually gets used.
- **Correction rate**: the share a human rewrites or rejects.
- **Full cost per case**: model, infrastructure and review time included.
- **Business outcome**: the lead time, revenue or risk the process is meant to move.
ROI and payback period are calculated from these five numbers.
:::

*Updated December 15, 2026: question-led headings, a table of early signals and results, and a worked example of the template (illustrative figures).*

## Why do so few companies measure their AI ROI?

Without a number recorded before launch, a gain has nothing to be compared with. The surveys below measure the distance between using AI and proving a return.

[Enterprise AI adoption figures](/en/data/enterprise-ai-adoption) show how usage varies by company size.

[KPMG's Global AI Pulse](https://assets.kpmg.com/content/dam/kpmgsites/xx/pdf/2026/04/global-ai-pulse.pdf), Q1 2026 edition, was fielded from February 19 to March 17, 2026, among 2,110 senior executives in 20 countries. Just 8% of the organizations surveyed report established return on investment. Yet 95% of them have an AI strategy, and 64% report meaningful business value.

Other surveys point the same way. In [IBM's 2025 CEO Study](https://newsroom.ibm.com/2025-05-06-ibm-study-ceos-double-down-on-ai-while-navigating-enterprise-hurdles) of 2,000 CEOs, only 25% of AI initiatives delivered the expected ROI, and 16% scaled enterprise-wide. In [McKinsey's State of AI 2025](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai-2025), 39% of respondents attribute any EBIT impact to AI. For most of them, that impact stays under 5% of EBIT.

France measures even less well. [KPMG](https://kpmg.com/fr/fr/media/press-releases/2026/05/ai-pulse-survey-2026.html) found that 50% of French companies struggle to measure the indirect benefits of AI, against 44% worldwide.

These numbers point to a method problem. Most projects start without a starting number. They count licenses without looking at results. And they forget the time humans spend reviewing.

Another figure travels a lot, often summed up as "95% of AI projects fail". It comes from an MIT report (NANDA initiative) covered by [The Register](https://www.theregister.com/software/2025/08/18/generative-ai-does-nothing-for-95-percent-of-companies/1118115): 95% of enterprise organizations got zero return from their AI efforts. The report draws on 52 structured interviews with enterprise leaders, a survey of 153 business professionals and an analysis of more than 300 public AI initiatives. It describes zero return, not a failure rate.

## What baseline should you record before launch?

Record the baseline on the current process, before the AI touches it. Three numbers are enough to start:

1. **Volume**: how many cases per week (tickets, files, documents, quotes).
2. **Time per case**: how many minutes a person spends on one, start to finish.
3. **Error rate**: the share of cases reworked, corrected or disputed afterwards.

Record them over a few representative weeks, with the people who do the work. Write down, at the same time, the number that triggers what comes next: the level above which to widen the scope, and the one below which to stop.

Take the measurement with a stopwatch, before you touch anything. A test time recorded before and after, like [tests that went from 4h27 to 4 min 30](/en/resources/articles/ai-software-factory-fast-tests), gives a time per case. It isn't an ROI yet: the [full cost](/en/resources/articles/ai-project-cost) still has to be counted.

This step fits on one page. It carries a lot of weight when you defend the budget for the second project.

## Which metrics measure the ROI of an AI project?

Five metrics are enough: time per case, usage rate, correction rate, full cost per case and business outcome. You record them every week, once the baseline is in place.

![A baseline, then 5 metrics recorded every week, give the ROI and the payback period. Detailed below.](/images/resources/roi-ia/ai-roi-5-metrics.png)

The diagram follows the order of measurement: the baseline (volume, time per case, error rate) recorded before launch, the five metrics recorded every week, then the ROI and the payback period.

### 1. Time per case

Time per case measures how many minutes the work takes with AI, compared with the baseline. Record it on the same scope, with the same people. The gross time saved is: (time before − time after) × volume.

Count end to end. If the AI drafts in ten seconds and someone then spends several minutes checking, the total is what counts.

### 2. Usage rate

Usage rate counts what the AI produces that really gets put to work: drafts sent, alerts handled, documents kept. It's the most honest metric. It doesn't depend on anyone's opinion.

At [LocService](/en/case-studies/locservice), a peer-to-peer rental platform that gets several hundred tickets a day, the measure tracked day to day comes down to one question: is the draft used? On real usage, Quivr's reply-drafting tool produces a draft that gets used on 87% of tickets. A human reviews and sends every reply.

A low usage rate often signals missing context. The article on [AI agents for customer support](/en/resources/articles/ai-customer-support-agent) covers this in detail.

### 3. Correction rate

Correction rate measures the share of the AI's work that a human rewrites, corrects or rejects. It completes the usage rate. A draft that gets used, then half rewritten, saves little time.

### 4. Full cost per case

Full cost per case adds up everything it costs to handle one case with AI:

- model calls (tokens or subscription, brought down to one case);
- infrastructure and hosting;
- human review time;
- maintenance: prompt or skill updates, monitoring, incidents.

Review time is the line people forget most. On its own, it can wipe out the time saved in metric 1. Log the upfront investment (scoping, development, integration) separately. It feeds the payback period.

Tag model spend by use case or by project from day one. Without that tag, the cost per case stays an estimate.

### 5. Business outcome

Business outcome measures what the process should change for the company: a shorter response time, more files handled with the same team, fewer costly errors, a risk better covered. One project, one main outcome. Pick the one leadership already tracks.

This metric ties the project to the P&L. [McKinsey](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai-2025) notes that the companies getting the most value from AI redesign their workflows far more often than others. Time saved that changes nothing in the process often stays invisible in the accounts.

## Early signal or result: when do you read each metric?

Usage rate and correction rate can be read in the first weeks, which makes them early signals. Time per case, full cost per case and business outcome are results, to be read on stable weeks after the run-in period.

| Metric | Type | When to read it | What it tells you | Who reads it |
| --- | --- | --- | --- | --- |
| Usage rate | Early signal | From the first weeks | Whether the AI's output really gets put to work | The team doing the work |
| Correction rate | Early signal | From the first weeks | The share a human rewrites, corrects or rejects | The people who review |
| Time per case | Result | On stable weeks, after the run-in period | The minutes saved against the baseline | The process owner |
| Full cost per case | Result | On stable weeks, after the run-in period | What one case costs, review included | Whoever holds the budget |
| Business outcome | Result | On stable weeks, after the run-in period | What the process changes for the company | Leadership |

An early signal is a warning. If drafts go unused or come back rewritten, you know it before time per case settles.

Some gains are hard to price. Think of customer satisfaction, a risk better covered or a more comfortable working day for the team. Report them beside the ROI and say how you observe them. The formula takes measured gains only, because an amount set by guesswork skews the whole calculation.

## What formula gives ROI and the payback period?

ROI divides the net gain by the full cost. The payback period divides the upfront investment by the net monthly gain.

Compare that period with [reported payback periods for AI projects](/en/data/ai-project-cost).

The five numbers are enough to calculate ROI and the payback period:

- **ROI** = (measured gains − full cost) / full cost, over a given period (often 12 months).
- **Payback period** = upfront investment / net monthly gain.
- **Net monthly gain** = (A + B + C − D) brought down to one month, using the line letters of the template below.

Measured gains combine time saved (metric 1, valued at the real hourly cost), errors avoided and the business outcome when it can be priced. Full cost takes metric 4, plus the upfront investment spread over the period.

The template takes these formulas, so it doubles as a simple AI ROI calculator. Fill in the last column, or download it as [XLSX](/downloads/ai-roi-template.xlsx) or [CSV](/downloads/ai-roi-template.csv).

| Line | Formula | Source | Your number |
| --- | --- | --- | --- |
| A. Time saved | (time before − time after) × volume × hourly cost | Metric 1 and baseline | to fill in |
| B. Errors avoided | drop in error rate × volume × cost of one error | Metric 3 and baseline | to fill in |
| C. Business outcome | priced gain on the main outcome, if measurable | Metric 5 | to fill in |
| D. Running cost | full cost per case × volume | Metric 4 | to fill in |
| E. Upfront investment | scoping, development, integration | Project budget | to fill in |
| Measured gains | A + B + C | Lines A to C | to fill in |
| Full cost | D + E spread over the period | Lines D and E | to fill in |
| ROI | (measured gains − full cost) / full cost | Lines above | to fill in |
| Net monthly gain | (A + B + C − D) brought down to one month | Lines A to D | to fill in |
| Payback period (months) | E / net monthly gain | Lines A to E | to fill in |

**Reading example, with illustrative figures.** These values show how the calculation works. They come from no real project.

- **A. Time saved**: 600 cases a month, 20 minutes before, 14 minutes after, at €40 an hour. (20 − 14) × 600 = 3,600 minutes, or 60 hours, or €2,400 a month.
- **B. Errors avoided**: the error rate drops from 10% to 6%, which is 24 fewer cases a month, at €25 an error. That is €600 a month.
- **C. Business outcome**: not measured, so left at €0.
- **D. Running cost**: €1.50 a case, review time included, × 600 cases = €900 a month.
- **E. Upfront investment**: €12,000.

Over 12 months, measured gains come to (2,400 + 600 + 0) × 12 = €36,000. Full cost comes to 900 × 12 + 12,000 = €22,800. ROI is therefore (36,000 − 22,800) / 22,800, or 58%. Net monthly gain is 2,400 + 600 + 0 − 900 = €2,100. Payback period is 12,000 / 2,100, or 5.7 months.

Keep the assumptions visible. Anyone who disputes them should be able to change one number and watch the result move. If the budget goes through a French public scheme, the guide on [how to fund an AI project in France (CIR, CII, France 2030)](/en/resources/articles/fund-ai-project-france-cir-cii) helps you factor the aid into the calculation.

## Which traps skew AI ROI measurement?

Five traps come up: measuring adoption, forgetting review time, measuring too early, crediting AI with everything, changing scope. Each of these traps skews the comparison with the baseline.

- **Measuring adoption instead of results.** A tool the whole team opens every day can leave the process unchanged.
- **Forgetting review time.** It's often the first real cost line.
- **Measuring too early.** The first weeks mix learning and tuning. Compare stable weeks.
- **Crediting AI with the whole gain.** If the process changed at the same time, say so. When possible, compare with a team or a period that stayed without AI. That control group isolates the share of the gain due to AI.
- **Changing scope along the way.** Compare the same volume, the same kind of case, the same teams.

## When should you stop, continue or scale an AI project?

When the rule you wrote before launch says so. It rests on the five metrics, read after the run-in period.

According to [Gartner](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027), over 40% of agentic AI projects will be canceled by the end of 2027, because of rising costs, unclear business value or inadequate risk controls. A rule written before launch keeps you out of that scenario.

- **Stop** if the usage rate stays below the threshold you set after the run-in period, or if full cost exceeds the gain.
- **Continue as is** if ROI is positive but the correction rate stays high: improve the context given to the AI first.
- **Widen** (more volume, more autonomy) when all five metrics hold for several weeks in a row.

Moving from pilot to production is where most projects break. The [AI agent POC to production checklist](/en/resources/articles/ai-agent-poc-to-production) covers what to plan. The guide to [AI agents for business](/en/resources/articles/ai-agents-for-business) shows how to connect one to real tools. If the rule says widen, the next step is to [put AI agents into production](/en/ai-agents-in-production).

## FAQ

### Is there an ROI for AI?

There can be, and measuring is how you find out: AI ROI compares what a project returns with what it costs. Few organizations manage to prove theirs. The figures are in the section "Why do so few companies measure their AI ROI?".

### What formula calculates the ROI of an AI project?

ROI = (measured gains − full cost) / full cost. The lines of the calculation and a worked example (illustrative figures) are in the section "What formula gives ROI and the payback period?".

### Which KPIs should you track for an AI project?

Five: time per case, usage rate, correction rate, full cost per case and business outcome. Each one is defined in the section "Which metrics measure the ROI of an AI project?".

### Measuring AI ROI: how long does it take?

Usage rate and correction rate can be read in the first weeks; time per case, full cost and business outcome only after the run-in period.

### Why do so few companies report measurable AI ROI?

Mostly for lack of a baseline: without a number recorded before launch, a gain has nothing to be compared with. See the section "What baseline should you record before launch?".

### Does the first AI project need a positive ROI?

It needs reliable numbers at least. A first project that is well measured, even a modest one, tells you what to do next. The stop, continue or scale rule is in the section "When should you stop, continue or scale an AI project?".

## Measuring ROI on the first project starts before deployment

An AI project in mind and a pilot nobody can say is paying off start at the same step: the baseline. Bring the process, the volume and what you measure today. During the call, The Vibe Company looks at these three elements with you. The baseline and the five metrics get set next, before writing a line of code.

[Book 30 minutes with Stan](https://cal.com/stangirard/thevibecompany).
