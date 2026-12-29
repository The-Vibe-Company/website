---
title: "HDS health data hosting for AI: where to run the model"
seoTitle: "HDS health data hosting for AI: where to run the model"
slug: hds-hosting-for-ai
translationKey: hds-hosting-ai
language: en
summary: "HDS hosting for AI in France: three ways to run the model on health data, what to read on the certificate, where logs and indexes live, and a vendor checklist."
seoDescription: "HDS hosting for AI in France: three ways to run a model on health data, what to check on the certificate, where logs and indexes go, and a vendor checklist."
publishedAt: 2026-11-03
dateModified: 2026-12-03
complexity: intermediate
topics: AI Agents, Health Data, Security
coverImage: /images/resources/hebergement-hds-ia/cover-mascotte.webp
coverAlt: "The mascot plugs a teal cable from an AI orb into a secure server cabinet, next to padlock and medical-cross medallions"
ogImage: /images/resources/hebergement-hds-ia/cover-mascotte.webp
---

**The short answer.** An AI model that processes health data runs inside your **HDS hosting** perimeter: self-hosted, or as a service listed in the host's certificate scope. Otherwise, pseudonymize before you call an external API. Don't send clear-text health data to a public API. The certificate has to cover the services you use, logs and indexes included.

*Updated 3 December 2026: added a section on where to run the model.*

This guide is about buying and architecture: **how to choose and configure HDS hosting so AI can run**. For the legal frame of the project (who must be certified, GDPR, CNIL), see [AI and health data: what HDS really requires](/en/resources/articles/ai-health-data-hds-france). Here we stay on the infrastructure side.

> This is not legal advice. For your case, talk to your DPO or a specialist lawyer.

## Where should the model run when it processes health data?

Inside the HDS perimeter, or behind pseudonymization done before the call. Three setups work. Each one moves what you have to check.

For self-hosting, check the [GPU requirements for open-weight models](/en/data/open-weight-models).

| Option | Where prompts and answers go | What to check | When to pick it | Limit |
|---|---|---|---|---|
| Open-source model, self-hosted inside the HDS perimeter (GPU at the certified host, or the client's existing HDS environment) | They stay inside the HDS perimeter. | Are the GPU and the services around it (Kubernetes, object storage, registry) all in the certified perimeter? Who administers the model (activity 5)? | The prompt or context holds clear-text health data, and you want to keep control of the model. | If you (or your vendor) administer the model, a cloud certified for 1 to 4 doesn't cover activity 5. |
| Model provided as a service by the host (private endpoint) | To the host, without prompts being sent out. | Is this exact service in the certificate's scope (activities and version), or is only part of the catalog covered? | The prompt or context holds clear-text health data, and you'd rather not run the model yourself. | It works only if that service is on the certificate. The word "HDS" on a homepage doesn't tell you. |
| Pseudonymization before calling an external API | The pseudonymized prompt leaves. Clear-text health data doesn't. | The mapping table stays inside the HDS perimeter. The DPO validates the pseudonymization. | The model you chose sits behind an external API, a US LLM for example. | Leave clear-text health data in the prompt and you're usually outside the frame. |

Logs, traces and the vector index follow the same rule as prompts: same perimeter, or pseudonymized before they leave it. The stack map further down takes them one by one. A "Europe region" settles location. The certified activities and the contract are still yours to check.

## What does HDS certification guarantee, and what doesn't it?

[HDS](https://esante.gouv.fr/produits-services/hds) certification (hébergeur de données de santé) shows that a host applies a security level suited to personal health data, against a référentiel published by France's Agence du Numérique en Santé (ANS). It covers the activities on the certificate, for the services in scope; whatever you run beside them is left out. The duty comes from [article L.1111-8 of the French public health code](https://gnius.esante.gouv.fr/fr/reglementation/fiches-reglementation/hebergement-des-donnees-de-sante-hds), and the [HAS-CNIL guide](https://www.cnil.fr/sites/default/files/2026-03/guide_has_cnil_recommandations_ia.pdf) (March 2026) repeats it for AI systems in care settings: hosting with a third party means HDS plus a compliant contract. The legal detail lives in our article on the legal frame, starting with [who must be certified and why](/en/resources/articles/ai-health-data-hds-france).

The Vibe Company isn't an HDS host. On health projects, we usually build inside the client's existing HDS environment, as with [Monka](/en/case-studies/monka). Offer page: [Healthcare AI and HDS](/en/healthcare-ai-hds).

## Which certificate activities cover an AI project?

The ones that match what you actually outsource, administration (activity 5) and outsourced backup (activity 6) included. Read a certificate one activity at a time.

The référentiel splits hosting into **six activities** (article R.1111-9 of the public health code, as set out in the [HDS v2 référentiel](https://esante.gouv.fr/sites/default/files/media_entity/documents/referentiel_certification_hds---en--v2.pdf)):

1. Physical sites (facilities that house the infrastructure).
2. Hardware infrastructure (servers, equipment).
3. Virtual infrastructure.
4. Application hosting platform.
5. Administration and operation of the information system that holds the health data.
6. Backup of health data (**outsourced** backups; backups intrinsic to activities 1 to 5 stay inside those activities).

These aren't stacked "levels". Each host picks the activities it gets certified for. The [official ANS list](https://esante.gouv.fr/offres-services/hds/liste-des-hebergeurs-certifies) shows activities and référentiel version for each entry.

**What that means for an AI project:**

- If you only buy a cloud certified for 1 to 4, and **you** (or your vendor) administer databases, models and access, activity 5 isn't covered by default.
- If backups go to a separate third party, check that party's activity 6.
- The word "HDS" on a homepage doesn't tell you which activities are on the certificate, or on which version.

## What changes with the 2024 HDS référentiel when you host AI?

It adds four sovereignty requirements, including storage of health data in the EEA and a public map of transfers outside the EEA. When you buy, require v2.

The [sovereign AI figures](/en/data/sovereign-ai) also cover SecNumCloud-qualified services.

The revised référentiel was published in the Official Journal on May 16, 2024 ([ANS release](https://esante.gouv.fr/espace-presse/publication-au-journal-officiel-du-referentiel-de-certification-hds-souverainete-des-donnees-et-ameliorations-du-referentiel)):

- new candidates assessed on v2 since **November 16, 2024**;
- already-certified hosts: transition by **May 16, 2026** at the latest;
- four sovereignty requirements ([requirements 28 to 31, chapter 7 of the référentiel](https://esante.gouv.fr/sites/default/files/media_entity/documents/referentiel_certification_hds---en--v2.pdf#page=16)), including: physical storage of health data in the **European Economic Area**; remote access from outside the EEA only on a GDPR adequacy decision or, failing that, Article 46 safeguards the client is told about; disclosure in the contract of any exposure of the host or a subcontractor to the law of a third country without adequate protection; a **public** map of transfers outside the EEA.

ANS is explicit: EEA location strengthens protection, **without guaranteeing extraterritorial immunity**. HDS is not aligned, for now, with SecNumCloud immunity requirements on that point (to be reassessed by 2027 at the latest).

The May 16, 2026 transition deadline has passed, so a certificate still shown as v1.1 isn't good enough. Ask for the up-to-date certificate, activities, version, and the transfer map.

## Which AI data flows should you map before you sign?

Every flow health data can travel through: application, model call, logs and traces, embeddings and indexes, backups, staging. A classic app already has data flows, and an AI stack adds more. Before you ask for a quote, draw:

| Component | HDS question |
|---|---|
| Application / API | Where does it run? Who administers it (activity 5)? |
| Model call | Does the prompt or context hold health data? Is the model inside the HDS perimeter, or are data pseudonymized before the call? |
| Logs and traces | Do prompts, answers and observability metadata stay in the same perimeter? |
| Embeddings / indexes | Is the vector store built from clinical notes hosted like the rest? (see [Enterprise RAG](/en/resources/articles/enterprise-rag)) |
| Backups | Who stores them, where, under which activity? |
| Staging / demos | Are real data used outside a certified environment? |

If even one path leaves the frame, the prod rack certificate isn't enough.

## Which cloud pitfalls stall health AI projects?

The ones we see often come down to seven cases. They stall projects more often than the choice of model.

1. **"We have a Europe region" ≠ HDS on your services.** Region matters for location. It doesn't replace certified activities or the contract.
2. **Public LLM API with a patient file in clear.** Even if the database is HDS, the call leaves. Host the model inside the perimeter, pseudonymize first, or don't call out.
3. **Logs shipped to a SIEM or APM outside HDS.** Prompt traces are often clear-text health data.
4. **Certificate for 1-4 without activity 5**, while your team (or the agency) has root on the database.
5. **Backups, snapshots and exports** on object storage outside the perimeter "because it's temporary".
6. **Test environments** filled with a prod extract "to move faster".
7. **Subcontractor chains** (ops partner, ML platform vendor, offshore support) missing from the contract and the transfer map.

## How we configured this with Monka

At [Monka](/en/case-studies/monka), the HDS environment was already in place. In two months we shipped the caregivers' app (a 165-question assessment that becomes an action plan), Lifeline for coordinating nurses, and a versioned clinical engine. Since then the cadence is about one release every two days; 90 app versions in six months, 12 versions of the clinical référentiel.

What matters for architecture: we didn't "add HDS after the demo". We built inside the hosting frame already decided, with encrypted health data and a go-live tied to that foundation. It's the same order we recommend in [From AI agent POC to production](/en/resources/articles/ai-agent-poc-to-production): hosting perimeter before prompt polish.

## What should you ask an HDS host?

Ten questions you can send as they are. They cover the certificate, location, administration, the services in scope, and what happens to logs, the model and your exit.

1. What is the certificate number / verification URL at the certification body?
2. Which **activities** (1 to 6) are covered, and on which **référentiel version** (v2.0)?
3. Where are the data physically stored (EEA country)?
4. Are there remote accesses or subcontractors outside the EEA? Which risks and measures are written in the contract?
5. Where is the public **transfer map** outside the EEA published?
6. Who handles **administration** (activity 5): you, us, a third-party ops partner?
7. Are the services we will use (Kubernetes, object storage, queues, GPU, registry) **all** in the certified perimeter, or only part of the catalog?
8. Where do **logs**, metrics, traces and backups of our AI stack live?
9. Can we host a **model** (self-hosted or private endpoint) without sending prompts out?
10. How does **export / exit** work at contract end without breaking the chain of responsibility?

Keep the answers in writing. They feed the [DPIA](https://www.cnil.fr/fr/realiser-une-analyse-dimpact-si-necessaire) and the CNIL formalities in the [AI and health sheets](https://www.cnil.fr/fr/ia-et-sante-developper-et-evaluer-des-systemes-ia-conformes).

## Where to start

1. Draw the flows (table above) with the DPO and the technical lead.
2. Filter the [ANS list](https://esante.gouv.fr/offres-services/hds/liste-des-hebergeurs-certifies) for the activities you need, on v2.
3. Send the checklist and compare two or three answers, not ten slides.
4. Lock the contract and architecture plan **before** a "realistic" POC on health data.
5. Then build the AI product inside that frame (see also [AI agency in Paris](/en/ai-agency-paris) if you outsource the build).

## FAQ

**Do you need an HDS host for every health AI?**  
As soon as personal health data is hosted with a third party under L.1111-8, yes. If you only host data that's anonymized in the strict sense, things change: have your DPO validate the anonymization. It isn't a marketing shortcut.

**Does an "HDS-certified" cloud automatically cover my AI agent?**  
No. It covers the activities on its certificate, for the services in scope. The agent, its tools, its logs and its model calls still need mapping.

**Where can I host an open-source AI model with health data?**  
Inside the HDS perimeter. Either on GPUs at a certified host whose certificate covers that service, or in the client's own already-certified environment. Prompt logs and the vector index stay in the same perimeter as the model.

**Is a European cloud region enough for a health AI model?**  
No. EEA location is one requirement of the 2024 référentiel. You still have to check the activities on the certificate, the services it covers and the contract.

**What does the 2024 référentiel change in an RFP?**  
Require v2, EEA storage, transparency for access outside the EEA, and the public transfer map. A quote without those pieces is incomplete.

**Can we call a US LLM from an HDS database in France?**  
Technically, often yes. With clear-text health data, though, you're usually outside the frame you're trying to respect. Pseudonymize first, host the model inside the perimeter, or don't send the data out.

**Who must be certified: the vendor, the hospital, the agency?**  
Whoever performs hosting activities for someone else. A development agency is not a host by default. It depends on who has production access. Detail in the [HDS obligations article](/en/resources/articles/ai-health-data-hds-france).

**How long to ship an AI product on a ready HDS foundation?**  
It depends on the foundation. At Monka, with HDS already in place, app + CRM + clinical engine went to production in two months. We don't give a generic timeline.

**Is The Vibe Company an HDS host?**  
No. We're not a health-data host. We build to HDS/GDPR requirements, usually inside the client's already-certified environment.

---

Need to frame hosting for a health AI project? [Book 30 minutes](https://cal.com/stangirard/thevibecompany).
