---
title: "Claude Sonnet 5.6 : prix, accès gratuit et choix vs Opus"
seoTitle: "Claude Sonnet 5.6 : prix, accès gratuit et choix vs Opus"
seoDescription: "Claude Sonnet 5.6, sorti le 21 décembre 2026 : prix API (2 $/10 $ par MTok), accès gratuit sur claude.ai, benchmarks et critères de choix face à Opus 5.6."
slug: claude-sonnet-5-6
translationKey: claude-sonnet-5-6
language: fr
summary: "Sortie de Claude Sonnet 5.6 le 21 décembre 2026 : prix API (2 $/10 $ par MTok), accès gratuit sur claude.ai, benchmarks et choix face à Opus 5.6."
publishedAt: 2026-12-22
complexity: intermediate
topics: AI Agents, Claude, Engineering
author: stan-girard
coverImage: /images/resources/claude-sonnet-5-6/cover.webp
coverAlt: "Comparatif Claude Sonnet 5.6 face à Opus 5.6 : prix API, accès gratuit et usages"
ogImage: /images/resources/claude-sonnet-5-6/cover.webp
---

Claude Sonnet 5.6, sorti le 21 décembre 2026, vise les tâches bien cadrées et les gros volumes. Opus 5.6 obtient de meilleurs scores, mais coûte le double par token (l'unité de texte facturée). En API, Sonnet coûte 2 $ par million de tokens en entrée, 10 $ en sortie. Sur claude.ai, il est le modèle par défaut de l'offre gratuite.

*Mis à jour le 22 décembre 2026.*

## Que change Claude Sonnet 5.6 et qui y accède gratuitement ?

Anthropic a lancé Sonnet 5.6 le 21 décembre 2026, d'après [son annonce officielle](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) (lue le 22 décembre 2026). La [fiche technique du modèle](https://platform.claude.com/docs/en/models/sonnet-5-6/overview) (lue le 22 décembre 2026) exclut tout retrait avant le 21 décembre 2027.

La [chronologie des modèles IA](/fr/data/sorties-modeles-ia) retrace les lancements successifs de la gamme Claude. Pour élargir la comparaison, voyez ce que donne [la bêta de Grok 5 face à Claude, GPT et Gemini](/fr/resources/articles/grok-5) dans les benchmarks.

Sonnet 5.6 devient le modèle par défaut de l'offre Free sur claude.ai, sur le web comme sur mobile (iOS, Android). Opus 5.6 reste réservé aux offres payantes. Sonnet 5.6 associe vitesse et intelligence pour des tâches bien cadrées de code, d'agents et d'entreprise. Anthropic le décrit comme plus fiable sur les gros volumes. D'après les premiers testeurs, ses réponses du quotidien sont plus claires et plus faciles à lire que celles de Sonnet 5.5.

La fiche technique tient en quatre lignes :

- fenêtre de contexte de 1 million de tokens (1M) ;
- sortie maximale de 128 000 tokens (128K) ;
- identifiant `claude-sonnet-5-6` sur l'API Claude, Claude Platform sur AWS, Google Cloud (géré par Anthropic ou par Google) et Microsoft Foundry ;
- identifiant `global.anthropic.claude-sonnet-5-6` sur Amazon Bedrock.

Pour situer ce lancement face à ChatGPT, le [comparatif Claude vs ChatGPT en entreprise](/fr/resources/articles/claude-vs-chatgpt-entreprise) donne le contexte.

## Que valent les benchmarks de Claude Sonnet 5.6 face à Opus 5.6 ?

Le tableau reprend les scores publiés par Anthropic pour ses modèles, pour [GPT-6.3 Astra](/fr/resources/articles/gpt-6-3-astra) et pour Gemini 4 Neon. À lire en premier : Sonnet 5.6 devance Sonnet 5.5 sur trois des quatre benchmarks, mais reste derrière Opus 5.6 sur les quatre.

| Modèle | FrontierCode 2.0 Main | Terminal-Bench 4.1 | AutomationBench 1.5 | Harvey LAB 2.0 (Elo) | Prix API entrée/sortie par MTok |
|---|---|---|---|---|---|
| Claude Sonnet 5.6 | 52,1 % (Xhigh) | 67,9 % | 50,0 % | 2109 | 2 $ / 10 $ |
| Claude Opus 5.6 | 57,6 % (Xhigh) | 73,0 % | 63,0 % | 2219 | 4 $ / 20 $ |
| Claude Sonnet 5.5 | 42,2 % | 68,8 % | 35,0 % | 2029 | 2 $ / 10 $ |
| GPT-6.3 Astra | 44,1 % | 67,3 % | 45,0 % | 1996 | non relevé ici |
| Gemini 4 Neon | 46,2 % (High) | 65,2 % | 71,0 % | 1719 | non relevé ici |

Sauf mention contraire, scores au niveau d'effort le plus élevé publié pour chaque modèle. L'éditeur publie lui-même ces mesures.

Deux résultats hors tableau se distinguent. Sur BenchCAD 2.1 (raisonnement visuel avec outils), Sonnet 5.6 atteint 82,0 %, contre 60,9 % pour Sonnet 5.5. Sur HealthBench Professional, il obtient 76,1 %.

Tout ne progresse pas : Sonnet 5.6 recule légèrement sur Terminal-Bench 4.1 face à Sonnet 5.5, et Gemini 4 Neon reste loin devant sur AutomationBench 1.5.

Pour arbitrer entre prix et performance, consultez les [comparatifs de modèles IA](/fr/data).

## Combien coûte Claude Sonnet 5.6 en API et quels quotas s'appliquent ?

Selon la [grille tarifaire d'Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) (lue le 22 décembre 2026), le tarif ne bouge pas par rapport à Sonnet 5.5 : 2 $ par million de tokens en entrée, 10 $ en sortie. Opus 5.6 coûte le double, soit 4 $ et 20 $.

Pour 10 MTok en entrée et 2 MTok en sortie :

- Sonnet 5.6 standard : 40 $ ;
- Sonnet 5.6 en Batch API : 20 $ ;
- Opus 5.6 standard : 80 $ ;
- Opus 5.6 en Batch API : 40 $.

La Batch API applique 50 % de remise en échange d'un traitement asynchrone.

Le prompt caching réduit encore la facture sur les contextes répétés, jusqu'à 95 % d'économie. Écriture en cache de 5 minutes : 2,50 $/MTok. Écriture d'une heure : 4 $/MTok. Lecture : 0,10 $/MTok. Le reste de la grille figure dans le [guide des prix et de l'accès entreprise à l'API Claude](/fr/resources/articles/claude-api-prix-acces-entreprise).

Attention au coût par tâche. Dans Claude Code, à l'effort par défaut, Sonnet 5.6 charge davantage d'outils dans le contexte pour être plus minutieux. Il coûte alors environ 10 % de plus que Sonnet 5.5. Régler l'effort sur `low` réduit le coût, avec des résultats qui restent meilleurs que ceux de Sonnet 5.5 selon Anthropic. Le volet abonnement est couvert par les [tarifs de Claude Code](/fr/resources/articles/claude-code-prix).

Dernier point : les quotas. Les limites d'usage peuvent doubler sur les offres Pro, Max, Ultra, Team et Enterprise par siège éligibles, du 21 décembre 2026 au 3 janvier 2027 à 16 h PT. Seuls les comptes et organisations créés avant le 21 décembre à 10 h PT sont concernés.

## Quels points techniques vérifier avant de migrer vers Sonnet 5.6 ?

La rétention des données vient en premier. Opus 5.6 impose une rétention de 30 jours, sauf pour les organisations éligibles au ZDR (zéro conservation des données). Sonnet 5.6 ne figure pas dans la [liste des modèles soumis à cette obligation](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention#model-specific-data-retention-requirements). La différence compte surtout pour les organisations en ZDR. En rétention standard, l'API supprime les entrées et sorties [sous 30 jours, sauf exceptions](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data) : choisir Sonnet 5.6 ne signifie pas zéro conservation.

Les garde-fous diffèrent aussi. Anthropic applique des protections « fortes » aux deux modèles. Sur Sonnet 5.6, la couverture en biologie s'élargit et de nouveaux garde-fous de cryptographie s'ajoutent à ceux de cybersécurité. Le classifieur lié à la recherche sur le préentraînement de LLM ne s'applique qu'à Opus 5.6.

Quand un classifieur se déclenche, la requête bascule vers un modèle moins capable et l'utilisateur est prévenu. C'est automatique dans les applications Anthropic. Sur l'API, les développeurs peuvent l'activer.

Côté API, quatre ruptures par rapport à Sonnet 5.5 demandent une vérification :

- La réflexion adaptative est toujours active, avec un niveau par défaut `medium` (contre `high` sur Sonnet 5.5). Le paramètre `thinking: {"type": "between_tools"}` renvoie une erreur 400. L'effort `low` sert à réduire la réflexion.
- Les réponses peuvent commencer par des blocs `thinking`. La réflexion compte dans `max_tokens`.
- Modifier un tour précédent de la conversation renvoie par défaut une erreur 400, si un bloc de réflexion est renvoyé ensuite.
- Certains noms de serveurs MCP, comme `localhost:8080`, renvoient une erreur 400. Les noms courts (lettres ASCII, chiffres, tirets, underscores) passent ; tout autre nom est à tester.

Les autres changements (sorties structurées, outil advisor, entre autres) sont documentés dans [whats-new-sonnet-5-6](https://platform.claude.com/docs/en/models/sonnet-5-6/whats-new-sonnet-5-6). Pour organiser le chantier, le guide de [déploiement de Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise) sert de cadre.

## Sonnet 5.6 ou Opus 5.6 : quel modèle choisir selon le besoin ?

Cette grille découle des chiffres et de la documentation publiés par Anthropic. Aucun test maison ne l'appuie. Quatre critères ressortent.

- **Budget.** À volume égal, Sonnet 5.6 coûte moitié moins par token.
- **Nature des tâches.** Tâches bien cadrées et gros volumes : Sonnet 5.6. [Opus 5.6](/fr/resources/articles/claude-opus-5-6) mène sur les quatre benchmarks du tableau : à retenir si cet écart, vérifié sur vos propres tâches, justifie le double du prix par token.
- **Conformité.** Organisation en ZDR ? Vérifier son éligibilité avant de choisir Opus 5.6. Sonnet 5.6 n'apparaît pas dans la liste des modèles soumis à la rétention de 30 jours.
- **Accès.** Sonnet 5.6 est disponible sans abonnement sur claude.ai. Opus 5.6 exige une offre payante.

Pour des [agents IA en production](/fr/agents-ia-production), le prix par token pèse à chaque appel. Le budget passe alors en tête.

## FAQ

### Claude Sonnet 5.6 est-il gratuit ?

Oui. C'est le modèle par défaut de l'offre Free sur claude.ai, sur le web comme sur mobile.

### Quel est le prix de Claude Sonnet 5.6 en API ?

2 $ par million de tokens en entrée et 10 $ en sortie. La Batch API divise ces tarifs par deux.

### Quelle est la principale différence avec Opus 5.6 ?

Opus 5.6 obtient de meilleurs scores et coûte le double par token. Il reste réservé aux offres payantes et impose une rétention de 30 jours hors éligibilité ZDR.

### Est-il possible de désactiver la réflexion adaptative ?

Non. Elle est toujours active sur Sonnet 5.6. L'effort `low` permet de la réduire.

Un doute sur le modèle à déployer ? [Réserver un échange avec The Vibe Company](https://cal.com/stangirard/thevibecompany).
