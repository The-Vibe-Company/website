---
title: "RAG : définition, architecture et ce que Quivr m'a appris"
seoTitle: "RAG : définition, architecture et ce que Quivr m'a appris"
seoDescription: "RAG : la définition en une phrase, l'architecture brique par brique et les mesures d'un moteur en production, de la taille des passages au temps de réponse."
slug: rag-definition-architecture
translationKey: rag-definition-architecture-guide
language: fr
summary: "Ce qu'est un RAG, de quelles briques il est fait, et pourquoi sa qualité se joue dans la recherche : les mesures de Quivr, de la taille des passages au temps de réponse."
publishedAt: 2026-12-01
complexity: beginner
topics: AI Infrastructure, Knowledge Systems
author: stan-girard
coverImage: /images/resources/rag-definition-architecture/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company, dans une bibliothèque, trie des fiches dans deux bacs étiquetés « recherche » et « réponse »"
ogImage: /images/resources/rag-definition-architecture/cover-mascotte.webp
---

Un RAG (Retrieval-Augmented Generation, génération augmentée par récupération) est une architecture qui va chercher les bons passages dans vos documents, puis les donne à un modèle de langage pour qu'il réponde en citant ses sources. Elle tient en deux temps : indexer, puis chercher et répondre. Sa qualité dépend d'abord de la recherche.

Un RAG qui répond faux le fait avec la même assurance qu'un RAG qui répond juste. Sur un schéma, les deux se ressemblent trait pour trait.

Ce guide reprend l'architecture brique par brique. Il y ajoute ce que j'ai mesuré fin novembre, pendant une campagne de réglage automatisée sur [Quivr](/fr/portfolio/quivr), le moteur open source de The Vibe Company.

*Mis à jour le 1er décembre 2026.*

## Que veut dire RAG ?

RAG veut dire Retrieval-Augmented Generation, soit « génération augmentée par récupération ». Le terme vient d'[un article de recherche de 2020](https://arxiv.org/abs/2005.11401). Ses auteurs travaillaient chez Facebook AI Research, à University College London et à New York University.

Leur idée marie deux mémoires. La première est celle du modèle de langage, logée dans ses paramètres. La seconde est un index de documents, que le modèle consulte avant de répondre. Dans l'article, cet index contenait Wikipédia.

Un modèle seul a des défauts, que les auteurs énumèrent. Il ne peut pas facilement étendre ou corriger sa mémoire. Il n'explique pas simplement ses prédictions. Il peut produire des « hallucinations », des réponses inventées. Avec un index, écrivent-ils, la connaissance se corrige et s'étend directement, et vous pouvez inspecter ce que le modèle a consulté.

En 2023, j'ai créé Quivr avec Antoine Dewez sur ce principe. Vous posez une question, il répond à partir de vos fichiers.

Reste à voir de quelles pièces un tel système est fait.

## Quelle est l'architecture d'un RAG ?

L'architecture d'un RAG tient en deux temps. L'indexation prépare vos documents à l'avance. La requête se rejoue à chaque question.

Un peu de vocabulaire d'abord. Un passage (chunk, en anglais) est un morceau de document découpé pour la recherche. Sa taille se compte en tokens, les fragments de mots que lit un modèle. Un modèle d'embedding transforme chaque passage en vecteur : une liste de nombres qui capte son sens, dit [la documentation de Quivr](https://docs.quivr.thevibecompany.co/how-quivr-works). BM25 est un algorithme de recherche par mots-clés. Un reranker, ou modèle de reclassement, remet en ordre les passages trouvés. La consigne (prompt) est le texte envoyé au modèle.

| Temps | Brique | Rôle | Ce que Quivr fait ou a mesuré |
| --- | --- | --- | --- |
| Indexation | 1. Stocker l'original | Garder la référence | PostgreSQL enregistre chaque document et chaque version, le stockage objet garde les octets d'origine |
| Indexation | 2. Extraire le texte | Lire les fichiers | Un plugin lecteur extrait le texte d'un PDF |
| Indexation | 3. Découper en passages | Donner des morceaux à la recherche | Passages cherchables par mots-clés, en général en moins d'une seconde. Sur les dépêches de la campagne, 768 tokens ont battu 192 et 1024 |
| Indexation | 4. Calculer les vecteurs | Rendre le sens cherchable | Un vecteur par passage |
| Indexation | 5. Ranger dans l'index | Chercher vite | L'index de recherche de Quivr (Weaviate) tient une copie du texte et des vecteurs |
| Requête | 6. Chercher | Trouver les passages, par mots-clés et par sens | Mots-clés, sens, ou les deux. Sur les dépêches de la campagne : 65 % sens, 35 % mots-clés |
| Requête | 7. Reclasser | Remettre les meilleurs passages en tête | Sur Quivr : 77 ms sans reranker, 7,13 s avec (temps tenu par 95 % des requêtes) |
| Requête | 8. Répondre | Construire la consigne, générer une réponse citée | Chaque résultat pointe vers le passage exact, le document et la version |

Deux choix de Quivr se lisent entre les lignes.

Le premier : l'index est jetable. PostgreSQL et le stockage objet détiennent les vraies données. L'index de recherche en est une copie, et [le dépôt de Quivr](https://github.com/The-Vibe-Company/quivr) précise qu'il peut toujours être reconstruit. Pour changer de modèle d'embedding, par exemple, l'index se reconstruit pendant que la recherche répond depuis l'ancien.

Le second : la recherche dit la vérité. Quivr vérifie chaque résultat face au contenu stocké et aux droits de l'appelant avant de le renvoyer. Si un service dont elle dépend tombe, la recherche renvoie une erreur, jamais un « rien trouvé » vide. La nuance compte. Un « rien trouvé » renvoyé à tort laisse croire que le document n'existe pas.

Dans ce tableau, chaque brique occupe une ligne. En production, celles de la recherche décident de presque tout.

## Pourquoi la recherche fait-elle la qualité d'un RAG ?

La recherche fait la qualité d'un RAG parce que le modèle ne peut citer que ce qu'elle lui apporte. Un passage resté hors de la consigne, il ne le lira pas.

Je l'ai mesuré fin novembre 2026, avec [508 essais d'autoresearch sur un moteur de recherche](/fr/resources/articles/autoresearch-moteur-de-recherche). Le moteur était Quivr, [chez un client média](/fr/resources/articles/ia-generative-medias), sur des dépêches d'actualité en français. L'autoresearch est une boucle où des agents IA testent un réglage, mesurent, puis gardent ou jettent. La campagne suivait une note, le nDCG@10. Elle monte quand les bons documents arrivent dans les dix premiers résultats.

Le modèle d'embedding et Weaviate sont restés figés pendant la campagne. Le gain vient donc d'ailleurs : la découpe et les réglages de recherche. Sur 7 sujets jamais vus pendant le réglage, Quivr par défaut obtenait 0,6694. Le réglage rapide sorti de la campagne, appelé palier rapide, obtient 0,7540. Soit 8,5 points de plus.

Trois réglages ont compté.

**La taille des passages.** Sur les sujets de travail, ceux qui servent au réglage, la note vaut 0,8381 avec des passages de 192 tokens. Elle monte à 0,9133 avec 768, puis retombe à 0,8856 à 1024. Les petits passages arrachent à leur contexte les mentions faites en passant. Ils multiplient aussi la mémoire des vecteurs, de 1,24 à 2,44 fois. Le réglage gagnant garde 768 tokens, avec le titre dans le premier passage.

**Les mots de la requête.** Les mots vides sont les petits mots sans contenu propre. Les retirer, avec les élisions du français (l', d', qu'), avant la recherche par mots-clés rapporte 0,0174 de nDCG@10.

**Le dosage entre sens et mots-clés.** Les embeddings peuvent rater une correspondance exacte, explique Anthropic dans [son article sur la Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval). BM25 la retrouve, par exemple sur un identifiant unique ou un terme technique. D'où la recherche hybride, qui combine les deux. Sur les dépêches, le dosage retenu donne 65 % du poids au sens et 35 % aux mots-clés. Trois signaux s'y ajoutent : ils font passer devant la dépêche qui traite le sujet dès son titre. Avec eux, le palier rapide passe de 0,8624 à 0,9026 sur les sujets de travail. Aucun des 11 sujets ne recule.

Une technique connue a pourtant perdu. Anthropic propose d'ajouter à chaque passage un court texte de contexte avant de l'indexer. Dans ses tests, cette méthode combinée à BM25 réduit de 49 % les recherches qui ratent le bon passage. Avec un reclassement, 67 %. Dans la campagne, ces préfixes contextuels sont restés derrière le réglage de base, de 0,0063 à 0,0200. Ces dépêches sont courtes : plus de 62 % tiennent dans un seul passage.

Les deux résultats tiennent, chacun sur ses documents. Une technique de recherche se juge donc sur les vôtres. La pertinence fait la moitié de la mesure. L'autre moitié est le temps.

## Quel temps de réponse un RAG peut-il tenir ?

Côté recherche, un RAG peut tenir 77 ms ou 7,13 s : ce sont les deux paliers mesurés sur Quivr, sans et avec reclassement. Le bon chiffre dépend de qui attend la réponse.

J'ai connu ce choix avec le premier Quivr. L'équipe visait une réponse de qualité en moins de 5 secondes. Une bonne réponse en prenait en général 30. C'est l'histoire du [chatbot trop lent face au client](/fr/resources/articles/chatbot-vs-agent-ia). Par mail, sur Zendesk, 30 secondes à 1 minute pour rédiger une réponse ne gênaient personne. Quivr a pivoté vers le support client pour cette raison.

La campagne de novembre rejoue cet arbitrage dans la recherche. Le palier rapide répond en 77 ms au p95 : 95 % des requêtes passent sous ce temps. Aucun GPU au moment de la requête. Le palier profond ajoute le reranker Qwen3-Reranker-4B et monte à 7,13 s.

Ce temps achète un meilleur nDCG@10, la note suivie par la campagne : 0,7987 contre 0,7540. Mesuré sur les jugements d'annotateurs humains, l'écart disparaît. Le palier rapide obtient 0,3981, le palier profond 0,3982. Égalité.

Les tests d'Anthropic concluent qu'un reclassement vaut mieux que pas de reclassement. Ce cas ajoute la facture. À elles seules, 7,13 s de recherche dépassent les 5 secondes que visait le chatbot Quivr. Le reclassement se décide selon l'usage.

Encore faut-il que le RAG soit la bonne architecture pour votre besoin.

## Faut-il toujours un RAG ?

Non, un RAG ne s'impose pas toujours. Sous 200 000 tokens, soit environ 500 pages, Anthropic indique que vous pouvez placer toute votre base de connaissances dans la consigne, sans RAG. Comptez vos pages d'abord.

Autre limite : un RAG lit vos documents et s'arrête là. Pour créer un ticket ou mettre à jour un dossier, il faut un [agent IA en entreprise](/fr/resources/articles/agent-ia-entreprise), équipé d'outils. Les deux se combinent. Avec la commande `quivr mcp`, un agent cherche dans Quivr et cite ce qu'il trouve, avec la source de chaque passage.

Reste à savoir qui a le droit de lire quoi. Ce sujet a sa page : [droits d'accès et citation des sources en entreprise](/fr/resources/articles/rag-entreprise).

Dernière raison de ne pas répondre « RAG » à chaque besoin, tirée de l'histoire de Quivr : trop de cas d'usage. Un client voulait analyser des milliers de PDF. Un autre, de la recherche web. Un troisième, des graphiques tirés de fichiers CSV. Mieux vaut ouvrir un RAG sur un seul usage, et par la mesure.

## Par quoi commencer un RAG ?

Commencez un RAG par la mesure, avant le premier réglage. Cinq étapes, dans l'ordre.

1. **Écrivez des questions réelles, chacune avec son document de référence.** Coupez ce jeu en deux avant tout réglage. Dans la campagne de novembre, 11 sujets servaient au réglage et 7 restaient verrouillés.
2. **Démarrez simple, avec une recherche hybride.** Dans les tests d'Anthropic, embeddings et BM25 ensemble font mieux que les embeddings seuls.
3. **Mesurez la recherche à part de la réponse.** Une note comme le nDCG@10 dit si le bon passage remonte. Sinon, le modèle n'a rien de juste à citer.
4. **Testez une idée à la fois, puis confirmez sur la part verrouillée.** La campagne a jeté ainsi les préfixes contextuels.
5. **Mettez la latence dans la décision.** Le seuil public de Quivr exige un p95 sous 400 ms sur le pire jeu de requêtes. Le palier à 7,13 s ne le passe pas.

Le réglage gagnant est public, dans la [PR #4043 de Quivr](https://github.com/The-Vibe-Company/quivr/pull/4043), fusionnée le 28 novembre 2026.

Une fois la recherche mesurée, la suite a sa checklist : [passer du POC à la production](/fr/resources/articles/poc-agent-ia-production), puis [mettre un RAG ou un agent en production](/fr/agents-ia-production).

Un RAG qui répond faux et un RAG qui répond juste partagent le même schéma. Ce qui les sépare tient en deux chiffres, relevés sur des questions verrouillées : la note de recherche et le temps de réponse.

## FAQ

### RAG ou fine-tuning : quelle différence ?

Le fine-tuning modifie le modèle lui-même, en poursuivant son entraînement sur vos exemples. Le RAG laisse le modèle intact et lui donne vos documents à lire à chaque question. L'article de 2020 souligne l'avantage d'un index : la connaissance rangée dans un index se corrige et s'étend directement.

### Faut-il une base vectorielle pour un RAG ?

Un RAG qui cherche par le sens a besoin d'un index où ranger des vecteurs. Quivr utilise Weaviate pour cet index. Cet index reste une copie des données gardées dans PostgreSQL et le stockage objet.

### Qu'est-ce que le RAG agentique ?

Le RAG agentique désigne ici un agent IA qui appelle la recherche comme un outil, ce que permet `quivr mcp`. L'agent cherche et cite ce qu'il trouve, avec la source de chaque passage.

### Le RAG supprime-t-il les hallucinations ?

Non, le RAG réduit les hallucinations sans les supprimer. L'article de 2020 a mesuré des modèles RAG plus factuels qu'un modèle sans index. Plus factuel ne veut pas dire sans erreur. Un RAG répond mieux quand la recherche lui apporte le bon passage.

### Existe-t-il un RAG open source ?

Oui, Quivr est un moteur open source, sous licence MIT. Son dépôt GitHub, créé en mai 2023, comptait 39 665 étoiles le 1er décembre 2026. Quivr 2 stocke du contenu, le cherche par mots-clés, par sens ou les deux, et alerte sur les sujets que vous suivez. Il couvre la partie recherche d'un RAG.

Si vous avez un RAG à lancer ou à auditer, [réservez un échange avec moi](https://cal.com/stangirard/thevibecompany) et venez avec vos vraies questions.
