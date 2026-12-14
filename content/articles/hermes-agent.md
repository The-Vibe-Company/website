---
title: "Hermes Agent : ce qu'il fait et pourquoi je l'ai quitté"
seoTitle: "Hermes Agent : ce qu'il fait et pourquoi je l'ai quitté"
seoDescription: "Hermes Agent, l'agent open source de Nous Research : skills, prix lus le 10 décembre 2026, installation en local, et pourquoi mon équipe l'a quitté."
slug: hermes-agent
translationKey: hermes-agent
language: fr
summary: "Ce que fait Hermes Agent d'après Nous Research, ce que promet son système de skills, pourquoi mon équipe l'a quitté pour Grok Bot, les prix lus le 10 décembre 2026, le matériel pour un modèle local et le choix face à OpenClaw et à un agent hébergé."
publishedAt: 2026-12-10
complexity: intermediate
topics: AI Agents, Skills, AI Operations
author: stan-girard
coverImage: /images/resources/hermes-agent/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company devant une pile de dossiers de fin de mois, entre un agent ailé et un agent dans le cloud"
ogImage: /images/resources/hermes-agent/cover-mascotte.webp
---

Hermes Agent est un agent IA open source (licence MIT) de Nous Research, qui crée et améliore ses skills selon son éditeur. Il tourne sur votre machine, un serveur ou le cloud. À tester si choisir votre modèle et héberger vous-même vous importe. Mon équipe ne lui a jamais fait faire une tâche utile et a migré sur Grok Bot.

Ces skills avaient pourtant attiré mon équipe, venue d'OpenClaw. Hermes a buté sur des tâches de base, du genre récupérer en fin de mois tous les dossiers pour faire les payes.

La suite met mon expérience en face de ce que Nous Research documente, puis compare Hermes Agent, OpenClaw et un agent hébergé dans un tableau.

*Mis à jour le 10 décembre 2026.*

## Hermes Agent, c'est quoi exactement ?

Hermes Agent est un agent IA publié par Nous Research sous licence MIT. Un agent IA est un programme qui confie une tâche et des outils à un LLM, un grand modèle de langage, puis le laisse enchaîner les étapes.

Son dépôt date de juillet 2025 et comptait 269 770 étoiles sur GitHub le 10 décembre 2026. La [version 1.0.0](https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.0), baptisée « The Olympus Release », est sortie le 8 décembre 2026. Ses notes de version annoncent une application de bureau et une application web refondues. Hermes démarre désormais à l'ouverture de session et ajoute une messagerie sans redémarrage.

Le modèle reste votre choix. Le README cite Nous Portal, OpenRouter, OpenAI ou votre propre endpoint, et la commande `hermes model` suffit pour en changer. Les messageries passent par un seul gateway, le programme qui relie l'agent à Telegram, Discord, Slack, WhatsApp et Signal.

La machine se choisit aussi. Le README liste six backends de terminal, c'est-à-dire six endroits où l'agent exécute ses commandes, dont votre machine, Docker et SSH.

Hermes embarque enfin un planificateur. Vous décrivez un rapport quotidien ou une sauvegarde nocturne en langage naturel, et la tâche tourne sans surveillance, selon le README. L'agent sait aussi lancer des sous-agents isolés pour travailler en parallèle, le principe d'un [orchestrateur IA](/fr/resources/articles/orchestrateur-ia-agents).
## Que promet le système de skills de Hermes ?

Selon Nous Research, Hermes crée des skills à partir de son expérience et les améliore pendant qu'il s'en sert. Son README le présente, en substance, comme le seul agent doté d'une boucle d'apprentissage intégrée. C'est une affirmation de l'éditeur.

Un skill est un document de consignes que l'agent charge quand la tâche le demande. Un autre guide relie [skills et serveurs MCP](/fr/resources/articles/mcp-definition-skills-webmcp). D'après [la documentation des skills](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills), ceux de Hermes suivent le standard ouvert agentskills.io et vivent tous dans le dossier `~/.hermes/skills/`. L'agent y range ceux qu'il écrit lui-même, et il peut modifier ou supprimer n'importe lequel.

La mémoire, elle, tient dans deux fichiers bornés. La documentation limite `MEMORY.md` à 2 200 caractères, environ 800 tokens, et `USER.md` à 1 375 caractères, environ 500 tokens. Un token est un fragment de mot, l'unité dans laquelle un modèle compte le texte.

Pour mon équipe, c'était l'argument. Elle a beaucoup investi dans les skills, et un agent doté d'un système de skills était « extrêmement pertinent ».

Reste une question que la promesse ne règle pas. Qui relit un skill que l'agent a réécrit seul ? Par défaut, l'agent écrit ses skills librement, précise la documentation. Le réglage `skills.write_approval: true` met chaque écriture en attente. Vous l'approuvez avec `/skills approve` ou la rejetez avec `/skills reject`. Sans cette relecture, vous retrouvez le problème des [skills mis en prod au doigt mouillé](/fr/resources/articles/vos-skills-ia-en-prod-au-doigt-mouille).

L'offre Hermes Business va plus loin. D'après [sa page officielle](https://hermesagent.com/business), elle publie les skills créés par un membre dans la bibliothèque de l'équipe, où l'agent de chacun les trouve. Un partage de ce genre demande une [gouvernance des skills](/fr/resources/articles/gouvernance-skills-claude-code).

Reste à terminer la tâche.

## Pourquoi mon équipe a-t-elle quitté Hermes ?

[TO PROVIDE: réponse de Stan attendue, durée du test de Hermes et ce qu'il a raté concrètement sur la paie de fin de mois]

Les tâches basiques ne passaient pas, « parfois en cacahuète ».

Faites passer le même test à votre agent. Avant de le juger sur ses promesses, confiez-lui une tâche de base bien réelle. Regardez s'il la termine de bout en bout.

L'autre piège est de perdre du temps à configurer des tâches qui ne servent à rien. Mesurez d'abord celles qui apportent de la valeur, par exemple avec la grille pour décider [quels processus automatiser en premier](/fr/resources/articles/automatisation-ia-entreprise).

Une précision, par équité. Mon retour porte sur Hermes avant sa version 1.0.0, publiée le 8 décembre 2026. L'équipe avait déjà migré.

## Qu'est-ce que Grok Bot a fait de mieux ?

Avec Grok Bot, mon équipe a eu un agent qui marche, pour beaucoup moins de réglages. Il est sorti en bêta le 11 août 2026. Mon équipe l'a testé : « ça marchait du feu de Dieu ».

Une des raisons : ils « ont bien fait le truc » avec la gestion des mots de passe. [Selon sa documentation](https://docs.grok.com/grok-bot/computer-and-apps), un Bot qui doit se connecter cherche d'abord un identifiant dans le Vault, puis dans un gestionnaire connecté comme 1Password. À défaut, il vous le demande par un formulaire sécurisé. Le Vault et le formulaire remplissent les identifiants sans que le Bot les voie.

Le reste tient au temps. L'équipe passe beaucoup moins de temps à configurer et en perd beaucoup moins. Le temps humain économisé est rentabilisé. Mon avis : « Grok Bot a complètement explosé la compétition ». Aujourd'hui, c'est lui qui fait tourner l'envoi des reçus et des factures dans Pennylane, l'outil comptable de The Vibe Company.

Ce choix a ses contreparties.

- Grok Bot est un abonnement, et vous ne pouvez pas y utiliser vos propres modèles. Sa [FAQ de sécurité](https://docs.grok.com/grok-bot/security-faq) le confirme : le client n'a pas de sélecteur de modèle.
- Les ordinateurs des Bots tournent aux États-Unis, sans déploiement sur site.
- Tous les Bots d'un même utilisateur partagent le même ordinateur, identifiants et fichiers compris.

La documentation actuelle de Hermes décrit elle aussi un coffre de mots de passe. Hermes les chiffre sur la machine et les injecte dans la page, sans que le modèle les voie. Mon retour date d'avant la version actuelle.

OpenClaw, lui, laisse choisir son modèle, y compris un modèle local. Le guide [OpenClaw en entreprise](/fr/resources/articles/openclaw) détaille son installation et sa sécurité. Mes agents tournent sur Grok Bot, « pour l'instant ».

## Combien coûte Hermes Agent ?

Le logiciel Hermes Agent est gratuit et open source, sous licence MIT. Vous payez seulement l'usage du LLM chez le fournisseur choisi, et un modèle local ne coûte rien à faire tourner, d'après la FAQ de sa documentation.

Nous Research vend aussi des formules. Sur [le site officiel](https://hermes-agent.nousresearch.com/), le 10 décembre 2026, elles s'affichent en dollars. Free est à 0 $ avec paiement à l'usage, Plus à 20 $ par mois, Super à 100 $ par mois, Ultra à 200 $ par mois. Les formules payantes incluent l'usage de Hermes Agent, l'accès à plus de 200 modèles, des outils intégrés et un agent dans le cloud.

Pour une équipe, la page Hermes Business décrit un solde central, avec un plafond de dépense par membre. Lue le 10 décembre 2026, elle n'affiche pas de montant.

Gratuit ne dit rien du temps de réglage. C'est ce temps que mon équipe a cessé de perdre en passant sur Grok Bot.

## Quel matériel pour Hermes Agent en local ?

Pour faire tourner Hermes avec un modèle local servi par Ollama, la documentation demande 8 Go de RAM au minimum et en recommande 32 ou plus. Le minimum vaut pour les modèles notés 3B, la recommandation pour les modèles 27B et au-delà. La carte graphique n'est pas requise.

L'installation tient en une commande sous Linux, macOS ou WSL2. Les deux suivantes choisissent le modèle et diagnostiquent les problèmes.

```bash
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash
hermes model
hermes doctor
```

Dans le terminal, `hermes model` puis « Local models » installe le moteur, télécharge le modèle et le lance. Une fois le modèle téléchargé, rien ne quitte votre ordinateur : ni compte, ni clé d'API, ni accès réseau. Avec Ollama, lancez `hermes setup`, choisissez « Custom Endpoint » et saisissez l'adresse `http://localhost:11434/v1`.

Pour une tâche réelle, le point qui compte est le tool calling, l'appel d'outils : le modèle déclenche une action, comme modifier un fichier ou lancer une commande. Un modèle qui ne le gère pas ne peut que discuter, prévient le guide Ollama. Parmi les modèles qu'il liste, seul `gemma4:31b` a un appel d'outils fiable, et il demande 24 Go de RAM ou plus. Un modèle sans appel d'outils ne mènera donc aucune tâche réelle à son terme.

Si vous venez d'OpenClaw, Hermes sait importer votre configuration. L'option `--dry-run` montre ce qui serait importé sans rien modifier.

```bash
hermes plugins install agent-importers
hermes import-agent openclaw --dry-run
hermes import-agent openclaw
```

L'import reprend le fichier de persona `SOUL.md`, les mémoires, les skills que vous avez créés, la liste des commandes autorisées et les réglages de messagerie, détaille [le guide de migration](https://hermes-agent.nousresearch.com/docs/guides/migrate-from-openclaw). Les clés d'API ne suivent qu'avec l'option `--migrate-secrets`.

## Hermes, OpenClaw ou agent hébergé : que choisir ?

Entre Hermes Agent, OpenClaw et un agent hébergé comme Grok Bot, le choix dépend de ce que vous voulez garder en main. Le tableau reprend les documentations de Hermes et de Grok Bot lues le 10 décembre 2026, et la colonne OpenClaw vient du guide cité plus haut.

| Critère | Hermes Agent | OpenClaw | Agent hébergé (ex. Grok Bot) |
| --- | --- | --- | --- |
| Où il tourne | Votre machine, un VPS, un cluster GPU ou le cloud de son éditeur | Votre machine ou votre serveur | Un ordinateur dans le cloud, aux États-Unis |
| Modèles | Au choix : Nous Portal, OpenRouter, OpenAI, votre propre endpoint ou un modèle local | Hébergés ou locaux, au choix (Ollama, LM Studio, vLLM) | Choisis par le service, sans sélecteur de modèle |
| Skills | Créés et améliorés par l'agent, selon Nous Research ; standard agentskills.io | Fichiers Markdown ; un skill tiers se relit avant activation | Une tâche réussie s'enregistre comme skill, selon sa documentation |
| Mots de passe | Coffre local, d'après la documentation actuelle ; le modèle ne les voit pas | Secret Store, aux valeurs non chiffrées au repos | Vault, 1Password ou Secure Form ; le Bot ne les voit pas |
| Prix public | Logiciel gratuit (MIT) ; formules de 0 $ à 200 $ par mois sur le site officiel le 10 décembre 2026 | MIT, sans offre payante | Réservé aux abonnés de certaines formules SuperGrok et Cursor, en bêta |
| Pour qui | Vous voulez choisir le modèle et garder vos skills chez vous | Vous êtes prêt à configurer, avec une machine dédiée à l'agent | Vous ne voulez aucune machine à maintenir |

Hermes est le meilleur choix dans trois situations.

- Vous tenez à choisir votre modèle, y compris un modèle local.
- Vos skills doivent rester dans un format ouvert, rangés chez vous, avec une bibliothèque partagée pour l'équipe.
- Il vous faut votre propre serveur. Au-delà de 500 personnes, Nous Research propose aussi un déploiement sur site ou en cloud privé.

L'agent hébergé gagne dans deux autres.

- Vous ne voulez maintenir aucune machine.
- Le service doit gérer lui-même les connexions et les mots de passe.

Dans les deux cas, jugez sur la même épreuve : une tâche de base, terminée de bout en bout.

## FAQ

### Hermes Agent est-il gratuit ?

Oui. Le logiciel Hermes Agent est gratuit et open source sous licence MIT, et vous payez seulement l'usage du LLM chez votre fournisseur, d'après sa documentation. Le 10 décembre 2026, le site officiel affichait aussi des formules payantes, de 20 $ à 200 $ par mois.

### Qui développe Hermes Agent ?

Nous Research développe Hermes Agent. Son fichier de licence porte la mention « Copyright (c) 2025 Nous Research », et son dépôt GitHub date de juillet 2025.

### Hermes Agent fonctionne-t-il sous Windows ?

Oui. Le README de Hermes Agent annonce une prise en charge native de Windows, avec la commande PowerShell `iex (irm https://hermes-agent.nousresearch.com/install.ps1)`. La commande Linux fonctionne aussi dans WSL2.

### Hermes Agent sait-il importer une configuration OpenClaw ?

Oui. Une fois le plugin `agent-importers` installé, la commande `hermes import-agent openclaw` importe la persona, les mémoires, vos skills et les réglages de messagerie. L'option `--dry-run` affiche un aperçu sans rien modifier.

### Hermes Agent gère-t-il les mots de passe ?

Oui, d'après sa documentation actuelle : Hermes Agent chiffre les mots de passe sur la machine et les injecte dans la page sans que le modèle les voie. Les notes de la version 1.0.0 citent aussi Bitwarden et 1Password pour remplir les identifiants. Mon équipe a utilisé Hermes avant cette version, sortie le 8 décembre 2026.

## Besoin d'un agent qui tient la fin de mois ?

Hermes Agent vaut le test si vous tenez à choisir votre modèle, y compris local, et à garder vos skills sur votre machine. Si vous voulez d'abord qu'une tâche de base tourne sans machine à maintenir, regardez un agent hébergé : c'est le choix de mon équipe. The Vibe Company accompagne les PME et les ETI pour mettre un [agent IA en production](/fr/agents-ia-production), du POC au run quotidien. Les budgets vont de 10 000 € à 300 000 ou 400 000 € selon le périmètre.

Si vous hésitez entre Hermes Agent et un agent hébergé pour une tâche précise, [réservez un échange avec moi](https://cal.com/stangirard/thevibecompany).
