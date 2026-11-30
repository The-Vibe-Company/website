---
title: "Autoresearch : 508 essais sur un vrai moteur de recherche"
seoTitle: "Autoresearch : 508 essais sur un vrai moteur de recherche"
seoDescription: "Autoresearch hors entraînement de modèle : 508 essais sur un moteur de recherche, +8,5 points de nDCG@10, 31 % de mémoire en moins, une évaluation verrouillée."
slug: autoresearch-moteur-de-recherche
translationKey: autoresearch-search-engine
language: fr
summary: "L'autoresearch de Karpathy appliquée à la recherche dans les dépêches d'un client média : l'évaluation verrouillée avant la boucle, le tableau avant/après, les idées jetées et ce que la boucle ne voit pas."
publishedAt: 2026-11-30
complexity: intermediate
topics: AI Agents, Knowledge Systems, AI Infrastructure
author: stan-girard
coverImage: /images/resources/autoresearch-moteur-de-recherche/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company, de nuit, regarde un mur de petites fiches d'expériences, certaines gardées, d'autres écartées"
ogImage: /images/resources/autoresearch-moteur-de-recherche/cover-mascotte.webp
---

Oui, l'autoresearch de Karpathy marche hors entraînement de modèle, à condition de verrouiller l'évaluation avant de lancer la boucle. Sur le moteur de recherche d'un client média, 508 essais ont fait gagner 8,5 points de nDCG@10 sur des sujets jamais vus pendant le réglage, avec 31 % de mémoire vectorielle en moins.

Le piège est dans la mesure. Tobi Lütke l'a écrit de son propre essai chez Shopify : « This is probably somewhat overfit ».

J'ai fait tourner cette boucle fin novembre sur Quivr, le moteur open source de The Vibe Company. Cet article détaille les verrous posés avant le premier essai, le tableau avant/après et ce que la boucle ne voit toujours pas.

*Mis à jour le 30 novembre 2026. Chiffres tirés du rapport final de campagne du 28 novembre 2026, anonymisé.*

## L'autoresearch de Karpathy, et ce qui change hors entraînement

L'autoresearch est une boucle d'expériences qu'un agent IA mène seul : il modifie le code, lance un essai court, regarde si le résultat s'améliore, garde ou jette, puis recommence. Andrej Karpathy l'a publiée dans [son dépôt GitHub](https://github.com/karpathy/autoresearch), créé le 6 mars 2026. Il la résume ainsi : « give an AI agent a small but real LLM training setup and let it experiment autonomously overnight ».

Le dépôt tient en trois fichiers. `prepare.py` fixe les constantes, les données et l'évaluation, et l'agent n'y touche pas. `train.py` est le seul fichier que l'agent modifie. `program.md` porte les consignes, et c'est l'humain qui l'édite. Chaque entraînement dure cinq minutes, soit « approx 100 experiments while you sleep ». La métrique, val_bpb (bits par octet en validation), doit baisser. L'agent n'a donc aucune prise sur l'évaluation.

Shopify a sorti la boucle de l'entraînement. Dans [« Autoresearch isn't just for training models »](https://shopify.engineering/autoresearch), publié le 15 avril 2026, David Cortés raconte que l'entreprise l'a généralisée pour améliorer plus de 40 métriques. La recette reste la même : une hypothèse par itération, gardée si le chiffre s'améliore.

Le même article note que l'agent « also does ugly hacks sometimes, like removing a lot of files. Yeah, it's faster, but that's not acceptable. » Il cite aussi Tobi Lütke, le 12 mars 2026, après un essai sur Liquid : « 53% faster combined parse+render time, 61% fewer object allocations. This is probably somewhat overfit ». Surajusté, donc. Hors entraînement, le vrai travail est l'évaluation.

## Le terrain : la recherche dans les dépêches d'un client média

Le terrain, c'est la recherche de [Quivr](/fr/portfolio/quivr) sur un corpus de dépêches d'actualité en français chez un client média : un cas d'[IA pour les médias](/fr/ia-medias). Deux pièces étaient figées, et les agents n'avaient pas le droit d'y toucher : Weaviate v1.39.14 et le modèle d'embedding google/embeddinggemma-2 (768 dimensions). Chaque composant livré devait être 100 % open source, sous licence Apache-2.0 ou MIT.

Le jeu d'évaluation, en version v0 du 27 novembre 2026, compte 295 049 dépêches et 18 sujets au format TREC. Il porte 3 659 jugements « silver », produits par un LLM, et 185 jugements « gold », posés par des annotateurs humains.

La recherche est une bonne cible. Chaque essai rend un chiffre : le nDCG@10, un score entre 0 et 1 qui monte quand les documents pertinents arrivent en tête des dix premiers résultats. Un essai reste aussi léger. Aucun modèle n'est à entraîner.

Le point de départ : Quivr par défaut, avec des morceaux de texte (chunks) de 512 tokens. Sur les 7 sujets gardés pour la confirmation, il obtient 0,6694 de nDCG@10 et répond en 646 ms au 95e centile (p95, à chaud). C'est le chiffre à battre.

## Verrouiller l'évaluation avant la première itération

J'ai verrouillé l'évaluation avant la première itération, parce que le risque était connu. Le 26 novembre 2026, en réunion de cadrage avec le partenaire d'annotation, j'ai proposé un pipeline d'évaluation automatique et, en parallèle, une boucle d'agents autonomes pour optimiser le retriever. Le risque de surajustement sur un petit jeu de données a été soulevé pendant cette réunion.

La parade tient en cinq étapes, celles du [guide public de Quivr](https://github.com/The-Vibe-Company/quivr/blob/main/docs-site/plugins/optimize-newsroom-search.mdx) :

1. Couper le jeu d'évaluation avant tout réglage : un split de travail, un split « heldout » verrouillé, jamais inspecté pendant le développement.
2. Suivre un tuple de Pareto complet plutôt qu'une seule métrique : nDCG@10, Gold nDCG@10 humain, Recall@50, MRR@10, faux positifs, p95 à chaud, RAM pour 10 millions de documents.
3. Tester une hypothèse par essai, face à une porte « garder ou jeter ».
4. Passer les garde-fous publics de généralisation avant de livrer : miracl-fr (343 requêtes, Wikipédia en français) et xpqa-fr (200 requêtes, questions sur des produits).
5. Confirmer une seule fois sur le heldout verrouillé, puis valider le contrat de plugin.

Chez ce client, la coupe donne 11 sujets de travail, où les agents règlent, et 7 sujets heldout (3 407 dépêches) qu'aucun réglage n'a vus. Les fichiers sont chiffrés séparément, split par split. Un agent du split de travail ne peut pas lire le heldout. Seul le runner de confirmation le lit, au plus 10 fois par campagne, et seul le coordinateur le lance (« Gate C »).

Entre deux essais, la porte « garder ou jeter » vit dans le harnais public de Quivr ([PR #4081](https://github.com/The-Vibe-Company/quivr/pull/4081), fusionnée le 28 novembre 2026). Un candidat reste s'il remplit quatre conditions. Zéro requête en échec. Un nDCG@10 au moins égal à 0,99 fois celui du champion. Un p95 sous 400 ms et un p50 d'hydratation sous 10 ms, tous deux sur le pire jeu de requêtes. Avec ces verrous, la boucle peut tourner toute la nuit sans me mentir.

## 508 essais : ce que la boucle a gardé, ce qu'elle a jeté

La campagne, en 3 phases, a compté 508 essais réels sur le split de travail, dont 351 en phase 1 (recherche et reranking) et 155 en phase 2 (ingestion et stockage). Le coordinateur a ensuite confirmé sur le heldout.

| Configuration | nDCG@10 (jugements fusionnés) | Gold nDCG@10 (humains) | Recall@50 | Mémoire vectorielle, 10 M de documents | p95 à chaud |
| --- | --- | --- | --- | --- | --- |
| Base : Quivr par défaut, chunks de 512 tokens | 0,6694 | 0,2706 | 0,7593 | 42,2 Go | 646 ms |
| Palier rapide, sans GPU à la requête | 0,7540 (+0,0846) | 0,3981 | 0,8477 | 29,1 Go (-31,2 %) | 77 ms |
| Palier profond, avec le reranker Qwen3-Reranker-4B | 0,7987 (+0,1294) | 0,3982 | 0,8921 | 29,1 Go | 7,13 s |

**Des morceaux plus longs.** Sur le split de travail, le score monte avec la fenêtre de découpe : 0,8381 à 192 tokens, 0,8969 à 512, 0,9133 à 768. Il retombe à 0,8856 à 1024. Les petits morceaux, de 192 à 384 tokens, pénalisent les deux retrievers, parce qu'ils arrachent les mentions de passage à leur contexte. Ils multiplient aussi la RAM vectorielle par 1,24 à 2,44. Le réglage gagnant : un corps de 768 tokens, nettoyé du texte répétitif des fils, avec le titre dans le premier morceau. Plus de 62 % des dépêches tiennent dans un seul morceau. C'est ce qui donne les 31,2 % de mémoire vectorielle (HNSW) en moins.

**Une requête nettoyée.** Retirer les mots vides et les élisions du français (l', d', qu') avant la recherche par mots-clés rapporte +0,0174 de nDCG@10. Sans aucun GPU.

**La règle de la pyramide inversée.** La fusion retenue pèse 65 % pour le dense et 35 % pour les mots-clés, plus trois signaux d'« aboutness ». Une dépêche qui traite le sujet dès son titre et son chapô passe devant une dépêche qui le mentionne en passant. Sur le split de travail, le palier rapide passe de 0,8624 à 0,9026. Aucun des 11 sujets ne régresse.

**Une surprise de latence.** Le 27 novembre, le suivi en direct a montré que la recherche hybride native prenait 440 à 900 ms. Lancées séparément, la recherche vectorielle prenait 24 ms et la recherche par mots-clés 36 ms.

La boucle a aussi jeté des idées. Les préfixes contextuels denses à la Anthropic sont restés derrière la base, de 0,0063 à 0,0200, sur des dépêches courtes. Une « fiche entité » façon GraphRAG a gonflé la mémoire vectorielle de 46 %. Plusieurs rerankers, dont bge-reranker-v2-m3 (-0,086), ont perdu face au seul Qwen3-Reranker-4B.

Le résultat est dans la [PR #4043 de Quivr](https://github.com/The-Vibe-Company/quivr/pull/4043), fusionnée le 28 novembre 2026. Elle ajoute le plugin newsroom-retrieve : 101 fichiers, zéro modification du cœur du moteur. Les garde-fous publics suivent : 0,7135 contre 0,6696 sur miracl-fr, 0,6913 contre 0,6638 sur xpqa-fr. Le plugin passe les 35 tests du contrat de plugin.

## Latence, licence : ce que la boucle ne voit pas

Le palier profond ajoute 4,5 points de nDCG@10 fusionné au palier rapide, pour environ 90 fois sa latence : 7,13 s contre 77 ms.

Regardez pourtant la colonne des humains. Le Gold nDCG@10, calculé sur les jugements des annotateurs, vaut 0,3981 pour le rapide et 0,3982 pour le profond. Égalité. Une boucle qui ne suivrait que le score fusionné couronnerait le palier le plus lent.

La latence doit donc figurer dans la porte. C'est le rôle du seuil de 400 ms au p95. Même chose pour la licence : j'ai écarté le reranker zerank-2 à cause de sa licence CC-BY-NC-4.0, non commerciale.

Reste la décision. Le plugin livre les deux paliers sur le même index. Choisir entre 77 ms et 7,13 s dépend de l'usage. Ce choix revient à un humain.

Le code passe par le même filtre. Le soir du 28 novembre 2026, 10 PR Quivr étiquetées autoresearch ont été fusionnées. La PR #4085, un « Captain challenger audit », les a relues avant la release v2.4.0 : aucun problème P0 ou P1, 2 suivis P2. C'est le même réflexe que [le juge que je place toutes les 10 PR](/fr/resources/articles/orchestrateur-ia-agents).

## Qui a fait tourner la boucle : Captain, Armada, Gemini 4 Neon

Trois pièces ont fait tourner la boucle : Captain, Armada et Gemini 4 Neon. Captain est un skill maison qui encode ma méthode d'orchestration d'agents, avec un mode auto-research. Armada est l'outil de The Vibe Company qui lance des agents de code dans des sandboxes cloud. Gemini 4 Neon est le modèle annoncé par Google le 18 novembre 2026.

D'après Armada, entre le 27 novembre à 14h et le 30 novembre à 11h, Captain a lancé 45 sandboxes pour Quivr et son déploiement : 30 sur Gemini 4 Neon, 15 sur Claude, surtout Claude Opus 5.5. Parmi les sandboxes reliées à une PR Quivr dans la même fenêtre, 25 sur 28 tournaient sur Claude Opus 5.5. Neon a porté la majorité des sandboxes de recherche et d'expérience. Le code arrivé en PR vient surtout de Claude Opus 5.5.

Mon avis, dicté le 30 novembre : « Globalement, j'ai trouvé que Neon était incroyable. C'est un modèle extrêmement performant qui arrive très bien sur les longues run tasks. »

Le 29 novembre 2026 arrive la campagne photo (PR Quivr #4126, fusionnée ce jour-là). Elle annonce +27,91 points de nDCG@10 sur un heldout intact. 8 de ses 9 sandboxes tournaient sur Neon.

Sur votre système, commencez par les verrous : un split que personne n'ouvre, une porte qui inclut la latence et la licence, puis un humain pour trancher. Mettre [des agents IA en production](/fr/agents-ia-production) demande la même discipline. L'autoresearch marche hors entraînement de modèle quand l'agent ne peut ni lire ni régler ce qui le juge.

## FAQ

### Qu'est-ce que l'autoresearch ?

L'autoresearch est une boucle où un agent IA modifie du code, lance un essai, mesure, garde ou jette, puis recommence. Andrej Karpathy a publié le dépôt d'origine le 6 mars 2026, pour l'entraînement d'un petit LLM.

### Faut-il un GPU pour faire de l'autoresearch ?

Pour le dépôt de Karpathy, oui : il demande un seul GPU NVIDIA (testé sur H100) et Python 3.10+. Dans mon cas, les embeddings ont tourné sur GPU, et le palier rapide n'en demande aucun au moment de la requête.

### Autoresearch et agent qui s'améliore tout seul : quelle différence ?

La différence tient à la cible. Dans une autoresearch, l'agent améliore un système extérieur à lui, face à une métrique. Skillpack, le site frère de The Vibe Company, traite le versant agent dans un article en anglais sur [les agents qui s'améliorent seuls et l'évaluation gelée](https://skillpack.app/blog/self-improving-agents-frozen-eval).

### L'autoresearch s'applique-t-elle à un RAG d'entreprise ?

Oui, pour la partie recherche d'un [RAG en entreprise](/fr/resources/articles/rag-entreprise) : c'est ce que mon cas mesure. Il vous faut des requêtes avec leurs documents de référence, coupées en deux splits avant le premier essai.

Si votre moteur de recherche, votre RAG ou un autre système a un chiffre qui dit s'il va mieux, [parlons de votre boucle d'autoresearch](https://cal.com/stangirard/thevibecompany).
