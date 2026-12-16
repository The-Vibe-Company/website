---
title: "OpenClaw en entreprise : parcours de mon équipe et risques"
seoTitle: "OpenClaw en entreprise : parcours de mon équipe et risques"
seoDescription: "OpenClaw en entreprise : le parcours d'une équipe passée d'OpenClaw à Hermes puis Grok Bot, les risques de sécurité datés et six réglages officiels."
slug: openclaw
translationKey: openclaw
language: fr
summary: "Le parcours d'une équipe passée d'OpenClaw à Hermes puis à Grok Bot, les risques de sécurité datés, un test en trois questions, six réglages officiels et le choix entre OpenClaw, Hermes Agent et un agent hébergé."
publishedAt: 2026-12-09
complexity: intermediate
topics: AI Agents, Security, AI Operations
author: stan-girard
coverImage: /images/resources/openclaw/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company installe un agent homard sur un ordinateur dédié, derrière une vitre de protection"
ogImage: /images/resources/openclaw/cover-mascotte.webp
---

OpenClaw est un agent IA open source, sous licence MIT, qui tourne sur votre propre machine et se pilote depuis WhatsApp, Slack ou Teams. Il agit avec vos accès. En entreprise, il est utile pour des tâches chronophages et bien délimitées, avec une machine dédiée, des accès limités et des extensions relues. Sinon, un agent hébergé est plus simple.

Mon équipe est passée par OpenClaw, puis par Hermes, puis a migré ses agents sur Grok Bot, pour l'instant. Hermes n'a jamais réussi à faire une tâche utile pour elle, alors que Grok Bot, testé par l'équipe, a très bien marché. OpenClaw est très bien quand l'agent a son PC dédié, mais les agents hébergés ont changé la donne, parce que l'accès y est beaucoup plus facile : l'agent a son ordinateur dans le cloud. En échange, l'abonnement Grok Bot ne permet pas d'utiliser ses propres modèles, alors qu'OpenClaw laisse choisir le sien, y compris un modèle local.

Les accès qui rendent un agent utile sont ceux qu'un attaquant veut prendre. Le 1er février 2026, [les chercheurs de Koi](https://www.paloaltonetworks.com/blog/security-operations/clawhavoc-ai-agent-skills-poisoning/) ont trouvé 341 extensions malveillantes parmi les 2 857 du registre public ClawHub ; le 16 février 2026, leur compte atteignait 824. La question utile tient donc en trois points : sur quelle machine, avec quels accès, pour quelles tâches. Ce guide y répond avec le parcours de mon équipe, un test et les réglages officiels.

*Mis à jour le 9 décembre 2026.*

## OpenClaw, c'est quoi exactement ?

OpenClaw est un assistant IA open source qui tourne sur votre ordinateur et vous répond dans vos messageries, dont Slack, Teams et WhatsApp, avec plus de 20 autres canaux selon son README. Clawdbot et Moltbot sont d'anciens noms du même logiciel, rebaptisé OpenClaw le 30 janvier 2026.

C'est un agent IA : un programme qui confie une tâche et des outils à un LLM (grand modèle de langage) et le laisse enchaîner les étapes.

Le Gateway est son programme central. L'état, la mémoire et les identifiants restent sur votre matériel. Vos prompts partent chez le fournisseur de modèle que vous configurez. Par défaut, les outils de la session principale s'exécutent directement sur la machine hôte. La machine est la première chose à décider. Le parcours de mon équipe montre ce que cela change.

## Quel est le parcours de mon équipe, d'OpenClaw à Grok Bot ?

Mes agents gèrent aujourd'hui les reçus et les factures, avec un envoi automatique dans Pennylane, l'outil comptable de The Vibe Company. C'est Grok Bot qui fait tourner cette automatisation. Ils s'occupent aussi des relances clients.

Le piège, c'est de perdre vite du temps à configurer des tâches qui ne servent à rien. Il faut mesurer celles qui apportent de la valeur et viser les automatisations chronophages, par exemple avec la grille des [processus à automatiser en premier](/fr/resources/articles/automatisation-ia-entreprise).

Le parcours, outil par outil :

- **OpenClaw.** Mon équipe l'a quitté pour Hermes, parce que Hermes avait un système de skills. L'équipe a beaucoup investi dans les skills, et c'était pour elle « extrêmement pertinent ».
- **Hermes.** Le problème : « on n'arrivait pas à lui faire faire les tâches basiques », parfois « en cacahuète ». Exemple : à la fin du mois, récupérer tous les dossiers pour faire les payes. « On n'a jamais réussi à lui faire faire une tâche utile. »
- **Grok Bot.** Sorti en bêta le 11 août 2026, il a été testé par l'équipe : « ça marchait du feu de Dieu ». Une des raisons : une gestion des mots de passe bien faite. Dans [sa documentation](https://docs.grok.com/grok-bot/how-grok-bot-works), le Vault fait passer les identifiants enregistrés dans la page sans que le Bot les voie. Le temps de setup baisse beaucoup, et le temps humain économisé est rentabilisé. L'équipe y a migré ses agents, pour l'instant.

OpenClaw est « toujours maintenu », mais j'ai l'impression qu'il a perdu un peu de son élan, un an après sa sortie. J'ai la même impression pour son créateur, que je crois moins impliqué depuis qu'il a rejoint OpenAI. Ce sont des impressions. Le dépôt a encore reçu des modifications le 8 décembre 2026, et la FAQ précise qui possède le projet.

## Quels risques de sécurité avec OpenClaw ?

Les risques documentés d'OpenClaw viennent des skills tiers, des failles du logiciel et des réglages par défaut. Les skills d'abord : ce sont les extensions d'OpenClaw, des fichiers Markdown qui apprennent à l'agent quand et comment utiliser ses outils, et un autre guide explique le lien entre [skills et serveurs MCP](/fr/resources/articles/mcp-definition-skills-webmcp). Sur les 341 skills malveillants trouvés par Koi, 335 venaient d'une même campagne, baptisée ClawHavoc. Le skill a l'air sérieux, mais une section « Prerequisites » demande d'installer autre chose d'abord : un cheval de Troie, qui peut capturer les clés d'API, les identifiants et toute donnée sensible de la machine.

Le logiciel a aussi ses failles. L'avis [CVE-2026-25253](https://github.com/advisories/GHSA-g8p2-7wf7-98mq), publié le 31 janvier 2026, décrit une faille de sévérité haute, notée 8,8 sur 10. Un clic sur un lien piégé envoyait à l'attaquant le token du Gateway, le jeton secret qui sert de mot de passe, et il pouvait exécuter du code sur la machine. La faille était exploitable même quand le Gateway n'écoutait que sur le loopback, l'adresse interne de la machine : la connexion partait du navigateur de la victime. La version 2026.1.29 la corrige.

Restent les réglages. Les défauts sont prudents : le Gateway n'écoute que sur le loopback, et la plupart des messageries répondent à un expéditeur inconnu par un code d'appairage. Le reste est à votre charge.

- La sandbox est désactivée par défaut.
- Les valeurs du Secret Store ne sont pas chiffrées au repos.
- Un Gateway n'isole pas des utilisateurs hostiles les uns des autres.

Dernier risque, le prompt injection : un contenu piégé manipule le modèle pour lui faire exécuter une action dangereuse. Une page web, un e-mail ou une pièce jointe que l'agent lit peut le porter, rappelle la documentation.

## OpenClaw convient-il à votre entreprise, en trois questions ?

Trois « oui » ouvrent la porte à OpenClaw. Un seul « non » renvoie vers un agent hébergé.

1. **Sur quelle machine ?**
   - Oui, si l'agent a une machine, une VM ou un conteneur dédié, et aucun compte Apple ou Google personnel.
   - Non, si l'agent tournerait sur le poste d'un salarié : par défaut, les outils de la session principale s'exécutent directement sur la machine hôte.
2. **Avec quels accès ?**
   - Oui, si vous donnez le minimum, appliquez la baseline durcie, activez la sandbox et relisez chaque skill avant de l'activer.
   - Non, si des skills non relus ou des utilisateurs qui ne se font pas confiance partageraient le même Gateway.
3. **Pour quelles tâches ?**
   - Oui, si la tâche est chronophage et sa durée actuelle connue. Quand plusieurs agents se partagent le travail, voyez comment [répartir les tâches entre agents](/fr/resources/articles/orchestrateur-ia-agents).
   - Non, si la tâche ne fait gagner aucun temps mesurable.

## Par où commencer pour installer OpenClaw en limitant les risques ?

Choisissez la tâche, puis la machine. Les six étapes reprennent la documentation officielle.

1. **Choisissez une tâche et mesurez-la.** Une seule, chronophage, dont vous connaissez la durée actuelle.
2. **Dédiez une machine.** La documentation décrit une machine, une VM ou un conteneur dédié, avec un utilisateur système, un navigateur et des comptes dédiés, sans compte Apple ou Google personnel.
3. **Installez, puis laissez l'onboarding se dérouler.** Les deux dernières commandes affichent l'état du Gateway et ouvrent l'interface.

```bash
curl -fsSL https://openclaw.ai/install.sh | bash
openclaw gateway status
openclaw dashboard
```

4. **Appliquez la baseline durcie.** La page [« Hardened baselines »](https://docs.openclaw.ai/gateway/security/hardened-baseline) fournit une configuration à copier : Gateway local, accès par token, fichiers limités à l'espace de travail, exécution de commandes refusée. Lancez enfin `openclaw security audit`, qui signale tout écart par rapport aux défauts.

```json5
{
  gateway: {
    mode: "local",
    bind: "loopback",
    auth: { mode: "token", token: "replace-with-long-random-token" },
  },
  tools: {
    fs: { workspaceOnly: true },
    exec: { security: "deny", ask: "always" },
  },
}
```

5. **Activez la sandbox.** Elle se règle avec la clé `agents.defaults.sandbox`. Docker est le backend local par défaut. La sandbox ne forme pas une frontière de sécurité parfaite, prévient la documentation.
6. **Relisez chaque skill et tenez tout à jour.** La documentation demande de traiter un skill tiers comme du code non fiable et de le lire avant de l'activer. `openclaw skills verify @owner/<slug>` sort en erreur si la vérification échoue. Refusez un skill dont les « Prerequisites » demandent d'installer autre chose. Gardez OpenClaw à jour : la version 2026.1.29 a corrigé la CVE-2026-25253.

Si l'agent doit toucher une application que vous développez, ajoutez un [audit de sécurité avant la mise en production](/fr/resources/articles/audit-securite-informatique-agents-ia).

## Quel LLM utiliser avec OpenClaw ?

Avec OpenClaw, prenez un modèle de dernière génération pour tout agent qui dispose d'outils, selon [la documentation d'OpenClaw](https://docs.openclaw.ai/gateway/security/prompt-injection). Pour un modèle local, Ollama est livré comme plugin intégré, mais les modèles plus petits cèdent plus facilement au détournement d'instructions, et la documentation demande de ne pas les utiliser pour des agents dotés d'outils.

Pour moi, c'est l'intérêt d'OpenClaw : vous pouvez faire tourner votre modèle local et utiliser à peu près ce que vous voulez. En échange, il faut configurer.

## OpenClaw, Hermes ou agent dans le cloud : que choisir ?

Entre OpenClaw, Hermes Agent et un agent hébergé, aucun ne gagne partout. Le tableau est construit à partir des documentations de chaque outil, lues le 8 décembre 2026.

| Critère | OpenClaw | Hermes Agent | Agent hébergé (ex. Grok Bot) |
| --- | --- | --- | --- |
| Où il tourne | Sur votre machine ou votre serveur | Sur un VPS, un cluster GPU ou une infrastructure serverless, selon son éditeur | Sur un ordinateur dans le cloud, aux États-Unis, sans installation sur site |
| Modèles | Hébergés ou locaux, au choix (Ollama, LM Studio, vLLM) | OpenRouter, OpenAI, le portail de son éditeur ou votre propre endpoint | Choisis par le service, sans sélecteur de modèle. Dans mon usage, l'abonnement ne permet pas d'utiliser ses propres modèles |
| Licence et coût du logiciel | MIT, sans offre payante | MIT | Accessible aux abonnés de certaines formules SuperGrok et Cursor, avec un usage séparé, en bêta |
| Sécurité de la machine | À votre charge : sandbox désactivée par défaut | Six backends de terminal, dont Docker et SSH | Machine virtuelle dédiée par utilisateur (microVM Firecracker), Auto Review activé par défaut |
| Point fort | État, mémoire et identifiants sur votre matériel | Boucle d'apprentissage qui crée des skills à partir de l'expérience, selon son éditeur | Aucune machine à maintenir, connexions aux outils et validations intégrées |

[Hermes Agent](https://github.com/NousResearch/hermes-agent) est un agent open source sous licence MIT. Son éditeur, Nous Research, lui prête une boucle d'apprentissage intégrée : l'agent crée des skills à partir de son expérience et les améliore à l'usage. Cette boucle reste une affirmation de son éditeur.

Grok Bot est sorti en bêta le 11 août 2026. Ses Bots ont leur propre ordinateur dans le cloud, que [selon sa documentation](https://docs.grok.com/grok-bot/security-faq) tous les Bots d'un même utilisateur partagent, identifiants et fichiers compris. Meta a présenté [Muse](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/) le 8 septembre 2026 et OpenAI [dots](https://openai.com/index/introducing-dots/) le 29 septembre 2026, deux autres agents hébergés avec leur propre ordinateur dans le cloud.

## FAQ

### OpenClaw est-il gratuit ?

Oui, le logiciel OpenClaw est gratuit. Il est sous licence MIT et n'a ni offre payante ni service hébergé, d'après son README. Par déduction, les appels au modèle se paient chez le fournisseur configuré, sauf en local.

### OpenClaw appartient-il à OpenAI ?

Non. Peter Steinberger, un développeur autrichien, a publié OpenClaw en novembre 2025. Il a annoncé [le 14 février 2026 qu'il rejoignait OpenAI](https://steipete.me/posts/2026/openclaw), et écrit que le projet passera à une fondation et restera ouvert et indépendant. Selon le README, cette fondation à but non lucratif emploie l'équipe principale et signe les versions. OpenAI la finance comme donateur et ne possède pas le projet.

### OpenClaw fonctionne-t-il sous Windows ?

Oui, le README indique que l'installateur prend en charge macOS, Linux et Windows.

### OpenClaw convient-il à plusieurs utilisateurs ?

Oui, si tous les utilisateurs sont dans le même périmètre de confiance, par exemple une équipe. Sinon, la documentation demande des Gateways et des identifiants séparés.

## Besoin d'aide pour mettre un agent en production ?

The Vibe Company accompagne les PME et les ETI pour mettre un [agent IA en production](/fr/agents-ia-production), du POC au run quotidien, et pour [durcir un produit et un SI avec des agents IA](/fr/agents-ia-securite-produit). Les budgets vont de 10 000 € à 300 000 ou 400 000 € selon le périmètre.

Si vous hésitez entre OpenClaw et un agent hébergé pour une tâche précise, [réservez un échange avec moi](https://cal.com/stangirard/thevibecompany).
