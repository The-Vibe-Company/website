---
title: "Langfuse : tracer vos agents IA pour améliorer leurs skills"
seoTitle: "Langfuse : tracer vos agents IA pour améliorer leurs skills"
seoDescription: "Langfuse enregistre chaque run de vos agents IA. La boucle en six étapes pour améliorer leurs skills, les prix au 7 décembre 2026 et un plan pour démarrer."
slug: langfuse
translationKey: langfuse
language: fr
summary: "Ce que Langfuse enregistre, la boucle en six étapes pour améliorer un skill d'agent à partir des traces, la gestion des skills arrivée en novembre 2026, le choix entre cloud et auto-hébergement, et un plan pour démarrer cette semaine."
publishedAt: 2026-12-07
complexity: intermediate
topics: AI Agents, Skills, Evaluation
author: stan-girard
coverImage: /images/resources/langfuse/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company examine le fil d'un run d'agent sur un grand écran de traces, une loupe à la main"
ogImage: /images/resources/langfuse/cover-mascotte.webp
---

Langfuse est une plateforme open source d'observabilité et d'évaluation pour les agents IA. Elle enregistre chaque run, c'est-à-dire chaque exécution d'un agent : les prompts envoyés, les réponses du modèle, les appels d'outils, le coût et la durée. Vous notez ces runs, vous en tirez des cas de test, puis vous corrigez les skills sur des faits.

Un agent IA est un programme qui confie une tâche et des outils à un LLM (grand modèle de langage), puis le laisse enchaîner les étapes. Si rien ne les enregistre, ces étapes vous échappent. Un skill, la procédure écrite que l'agent charge pour une tâche, se retouche alors au feeling. Rien ne dit que la nouvelle version fait mieux.

Ce guide déroule une boucle en six étapes pour améliorer un skill avec Langfuse, fonction par fonction. Il donne aussi les prix, le choix entre le cloud et vos propres serveurs, et un plan pour cette semaine.

*Mis à jour le 7 décembre 2026.*

## Langfuse, c'est quoi exactement ?

Langfuse se décrit comme une plateforme open source d'ingénierie IA. Vous l'utilisez en version hébergée, Langfuse Cloud, qui a une offre gratuite. Ou vous l'installez sur votre propre infrastructure : c'est l'auto-hébergement, ou self-hosting.

Ses fonctions s'enchaînent. Le tracing enregistre ce que fait l'application. L'évaluation note les résultats. Les datasets, des jeux de cas de test, servent aux experiments, qui comparent des versions de prompts, de modèles ou d'agents. La gestion des prompts et des skills sort les consignes du code et les range dans Langfuse, avec des versions.

Le propriétaire a changé cette année. ClickHouse, l'éditeur de la base de données sur laquelle tourne Langfuse, a racheté l'entreprise. [Langfuse l'a annoncé le 16 janvier 2026](https://langfuse.com/blog/joining-clickhouse). L'annonce est claire sur l'essentiel : Langfuse reste open source et auto-hébergeable, sans changement de licence prévu, et Langfuse Cloud continue à l'identique.

## Que contient une trace Langfuse ?

Une trace Langfuse est le journal structuré d'une requête. D'après [la documentation d'observabilité](https://langfuse.com/docs/observability/overview), elle contient le prompt exact envoyé, la réponse du modèle, les tokens consommés, la latence, et les appels d'outils ou les étapes de recherche entre les deux.

Le modèle de données repose sur trois notions. Une observation est une étape de l'application : un appel au LLM, un appel d'outil, une étape de recherche. Les observations s'imbriquent, comme les étapes de votre application. Une trace regroupe les observations d'une même requête ou opération. Une session regroupe les traces d'une même interaction, par exemple une conversation. Des attributs servent ensuite à filtrer : environnement, tags, utilisateur, métadonnées, version.

Langfuse repose sur OpenTelemetry, un standard ouvert de collecte de données de télémétrie. Vous n'êtes donc pas enfermé dans les SDK de Langfuse, et vos traces peuvent partir vers plusieurs destinations à la fois.

Les SDK regroupent les traces et les envoient en arrière-plan. Le temps de réponse de votre application n'est pas affecté. Attention aux scripts courts, ceux qui démarrent, exécutent une tâche et s'arrêtent. Le processus peut se terminer avant l'envoi. Appelez `flush()` avant la sortie, comme le demande la documentation.

Les agents de code se tracent aussi. Langfuse fournit [un plugin pour Claude Code](https://langfuse.com/integrations/developer-tools/claude-code) et une intégration pour Codex, l'agent de code d'OpenAI.

## Pourquoi tracer vos agents avant de toucher à un skill ?

Parce qu'un skill modifié sans trace est modifié à l'aveugle. La documentation de Langfuse le dit en substance : les systèmes d'IA générative ne sont pas déterministes, et déboguer sans outil d'observabilité revient à deviner.

Mon équipe utilise Langfuse sur ses projets, et presque tout y est tracé. Ses agents tournent dans des sandbox [Armada](/fr/portfolio/armada). Une sandbox est un environnement d'exécution séparé, ici un par ticket. Ces sandbox envoient tout dans Langfuse. Ensuite, mon équipe analyse facilement les derniers runs pour améliorer les skills, corriger des bugs et optimiser.

Un exemple, hypothétique. Si 50 agents passent chacun 5 minutes à installer des outils dans la sandbox, ça se voit et ça se mesure. Sans trace, ce temps perdu reste invisible.

Plus vous lancez d'agents en parallèle, par exemple avec un [orchestrateur IA](/fr/resources/articles/orchestrateur-ia-agents) qui distribue le travail à des sous-agents, moins vous pouvez relire chaque run à la main. La trace reste alors le récit de ce que le skill a vraiment fait.

## Quelle boucle suivre pour améliorer un skill avec Langfuse ?

Suivez six étapes : tracer, repérer, transformer en cas de test, corriger le skill, comparer les versions, promouvoir. Langfuse décrit sa propre boucle : tracer, surveiller, construire des datasets, expérimenter, évaluer. Elle repart à chaque déploiement, avec de nouvelles traces. Le tableau l'applique à un skill.

| Étape | Ce que vous faites | Fonction Langfuse | Ce que vous obtenez |
| --- | --- | --- | --- |
| 1. Tracer | Vous instrumentez l'agent et vous déclarez la liste des skills sur chaque appel au modèle | Tracing (SDK ou OpenTelemetry) et page « Link to traces » | Chaque run enregistré, avec les versions de skills disponibles et les fichiers chargés |
| 2. Repérer | Vous cherchez les runs lents, coûteux ou mal notés | Tableaux de bord personnalisés, Topics, scores, alertes sur seuil | Les runs où l'agent n'a pas fait ce qui était attendu |
| 3. Transformer en cas de test | Vous cliquez sur `+ Add to dataset` sur l'observation fautive, puis un expert ajoute la sortie attendue | Datasets | Des cas de test tirés de la production |
| 4. Corriger le skill | Vous revoyez ce qui s'est passé avec le skill, vous modifiez `SKILL.md` ou ses fichiers, puis Publish et Create version | Skill Management | Une nouvelle version du skill entier, à côté de l'ancienne |
| 5. Comparer les versions | Vous lancez l'ancienne et la nouvelle version sur le même dataset | Experiments, évaluateurs, action GitHub `langfuse/experiment-action` | Des scores par version, et un job en échec si un score passe sous votre seuil |
| 6. Promouvoir | Vous déplacez le label `production` vers la version gagnante, puis vous lancez `langfuse skills update` | Labels | Les agents chargent la version validée, et le retour arrière tient en un déplacement de label |

Le premier piège est à l'étape 1. Installer ou récupérer un skill ne suffit pas. D'après [la page « Link to traces »](https://langfuse.com/docs/skill-management/tracing), cela n'enregistre ni la liste des skills disponibles ni celle des fichiers chargés. Déclarez la liste vous-même. Avec le SDK Python, `discover_skills` lit le dossier d'installation et `propagate_attributes(attach_skills=True)` attache la liste au run. En OpenTelemetry brut, l'attribut s'appelle `langfuse.observation.skills_available`.

L'étape 3 fabrique vos cas de test. Chacun tient en une entrée et une sortie attendue. Pour aller plus vite, ouvrez la table Observations, filtrez, cochez les lignes, puis cliquez sur Actions et Add to dataset.

À l'étape 4, partez des faits. Pour améliorer un skill, mon équipe revoit ce qui s'est passé avec le skill, puis propose des améliorations. L'onglet Usage d'une version vous y aide : il affiche les compteurs Available et Loaded, les chargements par fichier et les observations liées.

L'étape 5 sépare la mesure de l'impression. Sans elle, vos [skills partent en prod au doigt mouillé](/fr/resources/articles/vos-skills-ia-en-prod-au-doigt-mouille). Pour comparer deux versions, épinglez-en une avec `langfuse skills install skill_name --version 2`. Pour noter, Langfuse accepte le LLM-as-a-judge (un LLM qui note la sortie selon vos critères), des évaluateurs en code, des files d'annotation humaine et des scores venus de vos propres pipelines.

La comparaison peut tourner en CI, l'intégration continue, c'est-à-dire les vérifications automatiques lancées à chaque modification du code. Ajoutez l'action GitHub `langfuse/experiment-action` à un workflow `pull_request`. Votre script lève `RegressionError` quand un score viole votre seuil, et le job échoue. L'action fonctionne aussi en auto-hébergé.

Dernier piège, à l'étape 6. Publier une version ne la met pas en production. Le label `production` reste sur l'ancienne tant que vous ne le déplacez pas. Dans l'interface, sélectionnez la version, ouvrez Labels, choisissez `production`, puis cliquez sur Save and promote to production.

## Que change la gestion des skills arrivée en novembre 2026 ?

Depuis le 3 novembre 2026, Langfuse gère aussi les skills. Son changelog l'annonce ainsi, en substance : collaborer sur les skills d'agents IA, les versionner dans Langfuse et les connecter aux traces de vos agents.

Un skill Langfuse est un fichier `SKILL.md`, avec des fichiers de support si besoin, au format ouvert Agent Skills. Une version couvre le skill entier : si un seul fichier change, tout le skill reçoit une nouvelle version. Un label comme `production` pointe vers une version, et votre code vise en général le label.

Le gain est d'abord une affaire d'équipe. D'après la documentation, des personnes non techniques modifient le skill dans l'interface pendant que l'application récupère la version étiquetée `production`. Aucun déploiement de code. Reste à décider qui valide une version avant de lui donner ce label : c'est le rôle du [skill architect](/fr/resources/articles/gouvernance-skills-claude-code).

Trois comportements sont à connaître avant de brancher vos agents.

- Un skill installé avec le CLI est un fichier lu sur le disque. Son chargement n'appelle pas Langfuse. Il garde sa version jusqu'à `langfuse skills update`.
- Les SDK ne mettent pas les skills en cache. Chaque récupération par SDK ou par API est une requête. Elle ajoute du temps réseau et dépend de la disponibilité de Langfuse.
- Si aucune version ne porte le label demandé, la requête échoue avec une erreur 404. Langfuse ne se rabat pas en silence sur `production`.

La fonction est disponible sur les plans Hobby, Core, Pro et Enterprise. En auto-hébergé, elle demande Langfuse v4.73.0 ou plus récent.

## Langfuse Cloud ou auto-hébergé : que choisir ?

Prenez Langfuse Cloud si personne chez vous ne peut exploiter une infrastructure de plus. Prenez l'auto-hébergement si vos données doivent rester chez vous.

Côté Cloud, voici les prix au 7 décembre 2026, selon [la page tarifs de Langfuse](https://langfuse.com/pricing). Le plan Hobby est gratuit : 50 000 unités par mois, 30 jours d'accès aux données, 2 utilisateurs. Le plan Core coûte 29 $ par mois, avec 100 000 unités incluses et 90 jours d'accès. Le plan Pro coûte 199 $ par mois, avec 3 ans d'accès aux données. Une unité facturable est une trace, une observation, un score ou un résultat de facette. Les régions proposées : EU, US, Japon et HIPAA.

Côté auto-hébergement, le cœur de la plateforme est sous licence MIT et vos données restent sur votre infrastructure. Docker Compose sert à l'usage local et aux tests : une seule machine virtuelle, sans haute disponibilité, sans montée en charge et sans sauvegardes. Pour la production, la documentation cite Kubernetes avec Helm, AWS, Azure ou GCP. Vous exploitez alors PostgreSQL, Redis ou Valkey, ClickHouse et un stockage de type S3. Certaines fonctions additionnelles demandent une clé de licence.

Pour un simple essai, il existe langfuse-lite, un émulateur local en bêta. Une commande suffit : `npx -y langfuse-lite serve`. Pas de compte, pas de Docker. La documentation conseille ensuite de passer à Langfuse Cloud ou à une instance auto-hébergée.

## Par où commencer avec Langfuse cette semaine ?

Commencez par un seul agent et un seul skill. Les étapes suivent la boucle du tableau.

1. Ouvrez un projet. Créez un compte Langfuse Cloud sur le plan Hobby, ou lancez `npx -y langfuse-lite serve` en local. Sur le Cloud, copiez les clés d'API depuis les réglages du projet.
2. Tracez un agent. Pour Claude Code, installez le SDK Python, lancez les deux commandes du plugin, puis redémarrez l'outil. Le plugin demande vos clés d'API et l'URL de Langfuse. Il exige Python 3.9 ou plus récent.

```bash
pip install "langfuse>=4.0,<5"
claude plugin marketplace add langfuse/Claude-Observability-Plugin
claude plugin install langfuse-observability@langfuse-observability
```

3. Publiez votre skill dans Langfuse avec le label `production`, puis installez-le sur la machine de l'agent. Le CLI écrit les fichiers dans `.agents/skills/skill_name/` par défaut.

```bash
npm install -g @langfuse/cli
langfuse skills push ./skill_name --label production
langfuse skills install skill_name --label production
```

4. Déclarez la liste des skills sur vos traces. Vérifiez ensuite l'onglet Usage du skill.
5. Repérez les runs ratés. Ajoutez-les à un dataset avec `+ Add to dataset`, et faites écrire la sortie attendue par un expert.
6. Corrigez le skill et publiez la nouvelle version avec `langfuse skills push ./skill_name --label staging`. Comparez-la à l'ancienne sur le dataset.
7. Déplacez le label `production` vers la version gagnante. Lancez `langfuse skills update` sur les machines qui l'ont installée.

Si vous équipez toute une équipe, posez d'abord les réglages et les permissions décrits dans le guide [Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise).

Je recommande ce genre de système, parce qu'il rend l'amélioration continue facile.

## FAQ

### Langfuse est-il gratuit ?

Oui, pour démarrer. Au 7 décembre 2026, selon la page tarifs de Langfuse, le plan Hobby de Langfuse Cloud est gratuit, avec 50 000 unités par mois, 30 jours d'accès aux données et 2 utilisateurs. Le plan Core coûte 29 $ par mois et le plan Pro 199 $ par mois.

### Langfuse est-il vraiment open source ?

Oui. Le cœur de la plateforme Langfuse est sous licence MIT et s'installe sur votre propre infrastructure avec Docker ou Kubernetes. Certaines fonctions additionnelles de la version auto-hébergée demandent une clé de licence.

### Langfuse ralentit-il votre application ?

Non, d'après la documentation de Langfuse. Les SDK mettent les événements de trace en file locale et les envoient par lots en arrière-plan, donc le temps de réponse de l'application n'est pas affecté.

### Langfuse trace-t-il Claude Code et Codex ?

Oui. Pour Claude Code, le plugin Langfuse Observability s'installe en deux commandes. Il capture vos messages, les réponses de l'assistant, les appels d'outils avec leurs entrées et leurs sorties, les sessions et les durées. Langfuse publie aussi une intégration de tracing pour Codex, l'agent de code d'OpenAI.

### Que change le rachat de Langfuse par ClickHouse ?

Peu de choses pour un utilisateur, d'après l'annonce du 16 janvier 2026. Langfuse reste open source et auto-hébergeable, aucun changement de licence n'est prévu et Langfuse Cloud continue à l'identique.

## Besoin d'aide pour passer vos agents en production ?

Langfuse donne à une équipe qui fait tourner des agents la trace de chaque run, des cas de test tirés de la production et des versions de skills comparables. The Vibe Company accompagne les PME et les ETI pour mettre leurs [agents IA en production](/fr/agents-ia-production), du POC au run quotidien, avec les logs de chaque appel et les escalades humaines visibles. Les budgets vont de 10 000 € à 300 000 ou 400 000 € selon le périmètre.

Si vous voulez voir ce que font vraiment vos agents avant de retoucher leurs skills, [réservez un échange avec moi](https://cal.com/stangirard/thevibecompany).
