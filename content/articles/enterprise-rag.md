---
title: "Enterprise RAG: access rights and cited sources"
seoTitle: "Enterprise RAG: access rights and cited sources"
slug: enterprise-rag
translationKey: enterprise-rag
language: en
summary: "Enterprise RAG: answers drawn from your internal documents, with the passage cited, access rights applied at retrieval, and the LocService case."
seoDescription: "Enterprise RAG: answers from your internal documents, with cited sources and each user's access rights. What to test before launch, and the LocService case."
publishedAt: 2026-10-27
dateModified: 2026-12-04
complexity: intermediate
topics: AI Infrastructure, Knowledge Systems, Security
coverImage: /images/resources/rag-entreprise/cover-mascotte.webp
coverAlt: "The mascot on a library ladder holds out a highlighted index card linked back to its source folder, next to shelves locked behind a brass gate"
ogImage: /images/resources/rag-entreprise/cover-mascotte.webp
---

Enterprise RAG is a generative AI assistant that answers from your company's internal documents: contracts, procedures, tickets, the wiki. Every answer has to cite the passage it used and the document that passage came from, so anyone can check it. And retrieval must only return what the person asking is allowed to read.

The idea comes from a 2020 paper by Facebook AI Research, [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401). Our separate guide explains [what RAG is and how it is built](/en/resources/articles/rag-definition-architecture-guide).

This page stays on the company side: access rights, cited sources, the LocService case, and the choice between an off-the-shelf assistant and a custom build.

*Updated December 4, 2026.*

## When is RAG the right answer?

RAG is the right answer when you need answers drawn from thousands of documents that keep changing. For a few dozen stable pages, a change of tone or an action in a tool, the table shows what works better.

| What you need | Is RAG a fit? | What works better otherwise |
| --- | --- | --- |
| Answers drawn from thousands of documents that keep changing | Yes, this is its home turf | |
| A few dozen stable pages | Usually overkill | Put the whole corpus in the prompt |
| A different tone or output format | No | Instructions, examples, maybe fine-tuning |
| Numbers from a database or ERP | Partly | Query the API or the database directly |
| Taking action in a tool (open a ticket, edit a record) | No | An agent connected to your tools |

The second row catches people off guard. Anthropic makes the point in its post on [Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval): if your knowledge base is under 200,000 tokens, roughly 500 pages, you can drop the whole thing into the prompt and skip RAG. Measure how much content you really have before you scope a project.

The last row matters too. RAG reads, it doesn't act. If you want an assistant to open a ticket or update a customer record, it needs tools, for example through an [MCP server](/en/resources/articles/what-is-an-mcp-server). The two fit together well: RAG becomes one more tool the agent calls when it needs a source.

## Five building blocks of an enterprise RAG that holds up

### 1. Clean ingestion

Answer quality starts with the documents. A scanned PDF with no OCR, three versions of the same procedure, a wiki nobody has touched since 2022: the model will answer from all of it, confidently. Start by picking the sources that are authoritative and removing duplicates. Keep the date and version of every document, and plan how the index resyncs when one changes.

### 2. Chunking that keeps context

A passage on its own loses meaning fast. "The notice period is extended to 30 days" says nothing about which contract or since when. Anthropic's approach is to prepend a short, generated line of context from the full document to each chunk before indexing it. In their tests, that alone cut failed retrievals by 35%. Paired with keyword search it reached 49%, and 67% once a reranking step was added.

### 3. Hybrid search

Vector search finds passages that mean something similar. It can miss exact matches: a contract number, a product reference, an error code. Keyword search (BM25, the classic search engine algorithm) has the opposite profile. Combining both beats vectors alone, which is one of the clearest findings in Anthropic's tests. For storage, PostgreSQL with an extension like [pgvector](https://github.com/pgvector/pgvector) is enough for many projects.

### 4. Reranking before the answer

Retrieve wide, say 150 passages, then let a reranking model keep the ones that actually fit the question. The answering model reads less text, which cuts cost and noise. The trade-off is a bit of extra latency, so tune it to the use case.

### 5. A cited answer, or "I don't know"

Every answer should link to the passage and document it came from, so the user can check it in one click. When retrieval comes back with nothing solid, the assistant has to say so. The next section goes through what the answer should show, item by item.

## Cited sources: what should an enterprise RAG show?

An enterprise RAG should show, with every answer, the exact passage it used and the source document with a link to it. It also shows that document's date and version, and it says "I don't know" when retrieval comes back with nothing solid.

| What the answer shows | Why | What we check in testing |
| --- | --- | --- |
| The exact passage | A model can still misread a passage or fill a gap; the reader sees the text it used | On a set of real questions, the right passage shows up near the top |
| The source document, with a link | The user can check the answer in one click | The answer cites the right source: the reference document for that question |
| The document's date and version | Several versions of the same procedure can sit side by side; the reader sees which one was used | Ingestion kept the date and version, and the index resyncs when the document changes |
| "I don't know" when retrieval finds nothing solid | Without the instruction, the assistant fills the gap with what it thinks it knows | When the answer isn't in the documents, the assistant says "I don't know" |
| Only documents the user can read | Retrieval filters on permissions; filtering the generated answer is too late | With low-privilege test accounts, no answer cites an out-of-scope document |

The "I don't know" behaviour has to be written into the instructions and tested. It doesn't happen by default. The last row of the table takes work on permissions.

## Who can read what: where does an enterprise RAG leak?

An enterprise RAG leaks when the index ignores the permissions of the source document, or when those permissions were already too loose in your tools.

In enterprise RAG, the biggest risk is usually leakage, not hallucination: an employee asks a question and gets a passage from a document they were never supposed to see. [OWASP](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/) lists this in its 2025 Top 10 for LLM applications as LLM08, vector and embedding weaknesses. It covers unauthorized access, leaks between customers or teams sharing one index, and data poisoning. Their example is a résumé with white-on-white text telling the AI to ignore previous instructions and recommend the candidate.

Off-the-shelf assistants generally respect existing permissions. Microsoft spells it out in its [Copilot privacy documentation](https://learn.microsoft.com/en-us/copilot/microsoft-365/microsoft-365-copilot-privacy): Copilot only surfaces data the user has at least view access to. That's the right design. It also means an HR folder someone shared with the whole company by mistake three years ago is now one question away. Your permissions problem was already there. RAG just exposes it.

What we put in place on a custom RAG:

- **Filter during retrieval, not after.** Every indexed passage carries the permissions of its source document, and search only returns what the user can read. Filtering the generated answer is too late.
- **Keep permissions in sync.** When someone changes teams, their access changes at the source. The index has to follow, not wait for the next full reindex.
- **Isolate customers.** In a multi-tenant app, one index or partition per customer. Never an optional filter.
- **Check what comes in.** External documents (résumés, attachments, web pages) go through an extraction step that drops hidden text before indexing.
- **Log everything.** Who asked what, and which passages came back. That's how you reconstruct a leak if one happens.

This is also a good place for agents that harden your systems. Before the index goes live, an agent can crawl your shares. It flags "anyone with the link" files, stale groups, and sensitive folders that are too open. It then proposes fixes for a human to approve. Once the RAG is running, a second agent probes it with low-privilege test accounts. It flags any answer that cites an out-of-scope document. That's the approach behind our [AI agents for product hardening](/en/ai-agents-product-hardening) offer.

## The LocService case: documents plus the live customer record

[LocService](/en/case-studies/locservice) is a peer-to-peer property rental platform whose support team handles several hundred tickets a day. We built an assistant that reads all their past tickets and internal documentation to draft a reply to every new ticket. Each draft is tailored to the customer's profile and history. The drafts are used on 87% of tickets, and the support team still decides what gets sent.

Two lessons carry over to any enterprise RAG.

**Documents aren't enough.** The assistant is also connected to LocService's internal APIs to pull the customer's actual situation. An answer that's right in general can be wrong for this particular customer. RAG brings the company's knowledge. The API brings the state of the account.

**Business rules matter as much as retrieval.** The same question needs a different answer depending on the type of customer. Classification rules identify the case before anything gets drafted. The full story is in our piece on [AI customer support agents](/en/resources/articles/ai-customer-support-agent).

## What to measure before production?

Before production, test a RAG system at two levels, separately: retrieval first, then answers.

1. **Retrieval.** Build a set of real questions, each paired with the document that holds the answer. Check that the right passage shows up near the top. Anthropic measures it as the share of relevant chunks missed in the top 20 results.
2. **Answers.** On the same questions, check the answer is correct and cites the right source. When the answer isn't in the documents, it should say "I don't know".

In production, track one simple number: the share of answers people actually use. At LocService, that's 87% of drafts. The rest of the go-live checks are in our [POC to production checklist](/en/resources/articles/ai-agent-poc-to-production).

## Off-the-shelf assistant or custom RAG?

If your documents live in Microsoft 365 or Google Workspace and the questions are general, a ready-made assistant with connectors may be enough. We compare the plans in our [ChatGPT Enterprise rollout guide](/en/resources/articles/chatgpt-enterprise-rollout).

Custom work pays off when the right answer depends on internal systems, business rules or fine-grained permissions. Or when the data can't leave your infrastructure. In France, health data has to sit with an [HDS-certified host](/en/resources/articles/hds-hosting-for-ai), which we cover in [AI and health data: what HDS really requires](/en/resources/articles/ai-health-data-hds-france).

For a custom build, budget separately for each [AI project cost category](/en/data/ai-project-cost).

If you want to self-host, our open-source search engine [Quivr](/en/portfolio/quivr) combines keyword and vector search, shows the exact passage, and plugs into agents through MCP. It runs on your own servers. It's still in evaluation, with an API that may change.

## Where to start a document RAG in a company?

A document RAG in a company starts with one specific, frequent business question, then with the sources that answer it. The rest follows in this order.

1. Pick one specific, frequent business question, not "all our documents".
2. List the sources that answer it, with their owners and permissions.
3. Clean and date those sources before indexing them.
4. Write 50 to 100 real questions, each with its reference document.
5. Launch with pilot users, measure retrieval, answers and usage, then widen.

## FAQ

### What should you check when a RAG cites a source?

When a RAG cites a source, first check that the cited passage really contains the answer. Then look at whether the document is the current, authoritative version and whether the user is allowed to read it. In testing, a set of real questions, each paired with its reference document, lets you run these checks before production.

### What do you do with an outdated document in the index?

Remove an outdated document from the index the day it goes stale. The model reads passages at question time and never "learned" the document, so there is nothing to retrain. To spot these documents, ingestion keeps the date and version of each one and plans a resync when the source changes.

### Does RAG get rid of hallucinations?

It reduces them, without wiping them out. A model can still misread a passage or fill a gap. That's why citations, an explicit "I don't know" instruction and a test set built from real questions matter.

### Do our documents end up with the model provider?

The retrieved passages are sent to the model with every question. Check retention, training opt-out and data location in the contract that applies to you, or run a model inside your own infrastructure.

### RAG or agent memory: what's the difference?

RAG pulls passages from your documents at question time. Agent memory keeps what the agent learned while working: a customer's preference, a decision made last week, where a case stands. To answer from documentation, RAG is often enough. Once an agent has to follow work over time, it also needs a memory a person can read and correct. The building blocks of an agent, memory included, are in our [guide to AI agents for business](/en/resources/articles/ai-agents-for-business).

## Connect AI to your documents

The Vibe Company is an AI agency in Paris. We build RAG systems and agents that plug into your documents and tools, respect your company's access rights, and cite their sources.

[Book a call about your RAG project →](https://cal.com/stangirard/thevibecompany)
