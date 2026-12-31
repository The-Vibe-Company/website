---
title: "MCP : définition et ce que changent les skills et WebMCP"
seoTitle: "MCP : définition et ce que changent les skills et WebMCP"
seoDescription: "MCP expliqué aux PME : la définition, le fonctionnement d'une requête, le statut des skills et de WebMCP en décembre 2026, et par où commencer."
slug: mcp-definition-skills-webmcp
translationKey: mcp-skills-webmcp
language: fr
summary: "Ce qu'est MCP, ce que change la version 2026-07-28, pourquoi les serveurs MCP livrent leurs skills avec leurs outils, où en est WebMCP, et par où commencer."
publishedAt: 2026-12-02
dateModified: 2026-12-30
complexity: intermediate
topics: AI Infrastructure, AI Agents
author: stan-girard
coverImage: /images/resources/mcp-definition-skills-webmcp/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company ouvre une boîte à outils et un livret, reliés par des fils lumineux à une fenêtre de navigateur"
ogImage: /images/resources/mcp-definition-skills-webmcp/cover-mascotte.webp
---

MCP (Model Context Protocol) est un protocole ouvert qui permet à différentes applications d'IA d'accéder de la même façon à vos outils et à vos données. Les serveurs MCP peuvent livrer les outils avec leur mode d'emploi, sous forme de skills. Avec WebMCP, un site propose des outils aux agents dans le navigateur.

Une liste d'outils dit à un agent ce qu'il peut faire. Elle ne dit rien de la bonne façon de s'y prendre, celle que vos équipes connaissent.

Ce guide reprend la définition, puis les trois changements des derniers mois, avec l'artefact, le statut et ce que cela change pour votre entreprise.

*Mis à jour le 30 décembre 2026.*

## Qu'est-ce que MCP, concrètement ?

MCP est un protocole, c'est-à-dire un ensemble de règles d'échange communes. La [documentation officielle](https://modelcontextprotocol.io/docs/getting-started/intro) le compare à un port USB-C pour les applications d'IA.

La [page d'architecture](https://modelcontextprotocol.io/docs/learn/architecture) distingue trois rôles. L'hôte est l'application d'IA. Le client est le composant de l'hôte qui tient la connexion avec un serveur. Le serveur est le programme qui expose vos capacités : des outils (tools), fonctions que l'application d'IA peut exécuter, des ressources à lire et des prompts, des modèles de consignes réutilisables.

Avec `tools/list`, le client demande au serveur la liste des outils disponibles. Il la transmet au modèle. Imaginons que le modèle choisisse `list_articles`. Le client lance alors cet outil avec `tools/call`. Le serveur l'exécute et renvoie le résultat à l'application d'IA.

En local, un serveur MCP communique généralement avec un seul client via STDIO. À distance, avec Streamable HTTP, il communique en général avec de nombreux clients.

Anthropic a lancé MCP il y a deux ans, rappelle son [billet du 24 novembre 2026](https://claude.com/resources/articles/skills-over-mcp-tasks-and-more). Le standard est aujourd'hui hébergé par l'Agentic AI Foundation.

Un autre guide vous aide à cadrer un premier [agent IA en entreprise](/fr/resources/articles/agent-ia-entreprise). Celui du [serveur MCP en entreprise](/fr/resources/articles/serveur-mcp-entreprise) couvre la sécurité et la checklist avant branchement.

Un MCP est souvent le moyen le plus simple de parler à un système, sans brancher une API. Les API restent parfois plus performantes. Elles permettent aussi d'en faire plus. De mon expérience, dans environ 80 % des cas, un MCP couvre exactement ce dont j'ai besoin.

J'aime beaucoup les serveurs MCP de [Linear](https://linear.app/docs/mcp) et d'[Excalidraw](https://github.com/excalidraw/excalidraw-mcp), l'outil de dessin. J'en construis aussi pour l'un de mes produits. Les MCP de Google m'intéressent aussi. Google a annoncé le 24 novembre 2026 la disponibilité générale de ses serveurs MCP Workspace.

Reste ce qui a changé cette année, à commencer par le protocole lui-même.

## Que change la version 2026-07-28 du protocole ?

La version 2026-07-28 rend le cœur du protocole sans état (stateless) : le serveur ne tient plus de session de protocole entre deux requêtes. Elle est sortie le 28 juillet 2026, selon le [blog officiel de MCP](https://blog.modelcontextprotocol.io/posts/2026-07-28/), et succède à la révision 2025-11-25.

Le [changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog) retire la poignée de main `initialize` et l'en-tête `Mcp-Session-Id`. Chaque requête porte sa version de protocole et les capacités du client. Un nouvel appel, `server/discover`, devient obligatoire côté serveur. Il annonce ses versions, ses capacités et son identité.

La version installe enfin un cadre formel d'extensions. Une extension est un module optionnel, hors du cœur du protocole, que client et serveur doivent tous deux prendre en charge. Tasks quitte le cœur et devient une extension officielle, aux côtés de MCP Apps et d'Enterprise Managed Authorization.

Le 11 novembre 2026, les responsables de MCP ont annoncé [deux versions de la spécification par an](https://blog.modelcontextprotocol.io/posts/mcp-release-cycle/), en général le dernier mardi de mars et de septembre. Ils visent le 30 mars 2027 pour la prochaine version (2027-03-30).

Le 17 décembre 2026, le [SDK Swift 1.0](https://blog.modelcontextprotocol.io/posts/swift-sdk-tier-1/) a rejoint la catégorie Tier 1. Il prend en charge toute la spécification 2026-07-28 et implémente l'extension Skills. Le 18 décembre 2026, Anthropic a généralisé l'accès à Skills over MCP dans Claude et Claude Code.

Ce cadre d'extensions est la porte par laquelle les skills sont entrés.

## Pourquoi les serveurs MCP livrent-ils maintenant des skills ?

Les serveurs MCP livrent des skills parce que la manière d'utiliser un outil compte autant que l'outil. Un skill est un dossier d'instructions qui apprend à un agent une façon de travailler.

Ma réaction, le 2 décembre 2026 : « Il y a une nouvelle version des MCP qui est hyper intéressante. Maintenant les skills viennent avec les MCP, et je trouve ça hyper cool. »

Ma raison tient en une phrase : « Ce qui est cool avec les MCP, c'est que tu peux bundle des règles métier, un peu comment tu veux que les gens utilisent ton MCP. C'est pas un CLI. » Un CLI est un outil en ligne de commande, qui exécute ce qui lui est tapé. Les règles métier voyagent avec l'outil.

[SEP-2640](https://modelcontextprotocol.io/seps/2640-skills-extension), la proposition qui spécifie l'extension, pose le problème de départ : « A server and the skill that teaches an agent to use it are versioned, discovered, and installed separately. » Le serveur d'un côté, son mode d'emploi de l'autre, chacun avec sa version.

La bêta publique de Skills over MCP dans Claude et Claude Code a débuté le 24 novembre 2026. D'après l'[annonce d'Anthropic](https://claude.com/resources/articles/skills-over-mcp-tasks-and-more), la fonctionnalité est disponible de façon générale depuis le 18 décembre 2026. L'extension Skills du protocole MCP reste au stade Beta.

Avec Pro, Max et Ultra, la fonction est activée par défaut. Avec Team et Enterprise, elle est désactivée par défaut. Votre organisation peut l'activer.

Claude ne charge un skill que lorsqu'il en a besoin, ce qui ménage le contexte, la mémoire de travail du modèle. C'est du [context engineering](/fr/resources/articles/context-engineering-agents-ia) appliqué. Les skills se mettent aussi à jour avec le serveur. Vos utilisateurs n'ont rien à installer à part.

L'article sur les [skills Claude](/fr/resources/articles/vos-skills-ia-en-prod-au-doigt-mouille) explique ce qu'est un skill et de quelle façon le tester. Un skill tiers pris dans un registre public se relit avant d'être activé, comme le montre le guide sur [les risques de sécurité d'OpenClaw](/fr/resources/articles/openclaw).

Encore faut-il voir ce qui circule réellement entre le serveur et l'agent.

## À quoi ressemble un skill servi par MCP ?

Un skill servi par MCP est un dossier qui contient un fichier SKILL.md et d'éventuels fichiers d'appui. SKILL.md est un fichier texte qui commence par un en-tête (frontmatter YAML). Cet en-tête donne au moins un nom et une description, selon la spécification Agent Skills. Le serveur expose chaque fichier comme une ressource MCP, par convention sous une adresse `skill://`.

Deux méthodes sont obligatoires : `skills/list` pour lister les skills, `skills/get` pour en récupérer un. Voici une entrée de `skills/list`, tirée de la [page officielle de l'extension](https://modelcontextprotocol.io/extensions/skills/overview) :

```json
{
  "uri": "skill://code-review/SKILL.md",
  "frontmatter": {
    "name": "code-review",
    "description": "Review code using the team's checklist."
  },
  "resources": [
    {
      "uri": "skill://code-review/SKILL.md",
      "digest": "sha256:d2489d6c182e8df9c178563ff9f2eac7998a0c1bb1278c52a7fd5306e4259160",
      "size": 149
    },
    {
      "uri": "skill://code-review/references/checklist.md",
      "digest": "sha256:dbab2de7bf7db9cc95cb6ce681c3690b26184db39f75b958a0287ca6d9e24e20",
      "size": 65
    }
  ]
}
```

`uri` dit où se trouve le skill. `frontmatter` reprend son nom et sa description. `resources` est le manifeste : chaque fichier y figure avec son empreinte SHA-256 et sa taille en octets.

L'empreinte sert de scellé. Lire SKILL.md ne suffit pas à activer un skill. L'hôte vérifie le contenu et applique l'approbation utilisateur requise. Le serveur, lui, déclare l'extension (`io.modelcontextprotocol/skills`) dans sa réponse à `server/discover`.

Côté utilisateur, la [documentation de Claude Code](https://code.claude.com/docs/en/mcp) montre le résultat. Les skills MCP y demandent Claude Code v2.1.331 ou plus récent. Un skill s'appelle `<server>:<skill>`.

```text
/skills
/docs:pdf report.pdf

deny   Skill(mcp__docs__*)
deny   Skill(docs:pdf)
ask    Skill(mcp__docs__*)
allow  Skill(mcp__docs__*)
```

Tapez `/` ou `/skills` pour trouver les skills. La deuxième ligne lance le skill `pdf` du serveur `docs` sur le fichier report.pdf. En mode Manual, une invite propose « Allow this version » pour approuver la version chargée.

Les quatre dernières lignes sont des règles de permission. Rangée dans `deny`, `Skill(mcp__docs__*)` bloque les skills du serveur `docs`. `Skill(docs:pdf)` n'en bloque qu'un seul. Dans `ask`, la règle vous demande votre accord à chaque chargement. Dans `allow`, elle approuve toutes les versions. Pour le reste des réglages, voyez le guide [Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise).

Un piège : le serveur doit prendre en charge la révision 2026-07-28 du protocole, ou une plus récente.

D'autres hôtes suivent. Une [liste communautaire](https://github.com/modelcontextprotocol/ext-skills/blob/main/docs/implementations.md) recense VS Code (GitHub Copilot), où la fonction est active par défaut depuis la version 1.147, avec un consentement par serveur.

SEP-2640 a le statut Final, mais l'extension est au stade Beta. Des changements cassants restent permis à ce stade, selon les [notes du groupe de travail](https://github.com/modelcontextprotocol/modelcontextprotocol/discussions/3502) du 3 novembre 2026. À cette date, le SDK TypeScript livrait l'extension (v2.4.0). Python et C# étaient fusionnés, pas encore publiés.

Jusqu'ici, tout se passe sur un serveur. WebMCP déplace la scène dans le navigateur.

## WebMCP transforme-t-il un site en serveur MCP ?

Presque. WebMCP permet à une page web d'exposer des outils aux agents, depuis le navigateur. La [spécification WebMCP](https://webmachinelearning.github.io/webmcp/) décrit ces pages comme des serveurs MCP qui implémentent leurs outils dans un script côté client plutôt que sur le backend.

J'y vois une très bonne nouvelle : « Maintenant il y a les web MCP : ton site web peut directement exposer un MCP quand il y a un agent qui explore ton site web. Ça, c'est génial. »

Un outil WebMCP est une fonction JavaScript, avec une description en langage naturel et un schéma structuré. L'API vit sous `document.modelContext` : `registerTool()`, `getTools()`, `executeTool()` et `waitForToolsUntil()`. Voici un exemple minimal, écrit pour cet article sur le modèle de la spec :

```js
document.modelContext.registerTool({
  name: "list_articles",
  description: "List the public articles of this site. Read-only.",
  inputSchema: {
    type: "object",
    properties: { locale: { type: "string", enum: ["fr", "en"] } }
  },
  execute: async (input) => {
    /* votre code existant, par exemple un appel fetch vers votre API */
  }
});
```

`name` est l'identifiant de l'outil. `description` dit à l'agent à quoi il sert. `inputSchema` décrit les paramètres attendus. `execute` est la fonction JavaScript appelée.

Côté statut, prudence. Le texte est un « Draft Community Group Report » daté du 1er décembre 2026, publié par le Web Machine Learning Community Group. Ses éditeurs viennent de Microsoft et de Google. Il précise : « It is not a W3C Standard ».

La [documentation de Chrome](https://developer.chrome.com/docs/ai/webmcp) parle d'un « proposed web standard ». Un origin trial est ouvert à partir de Chrome 149 : une période d'essai à laquelle un site s'inscrit pour tester une fonction expérimentale. Pour un test local, activez le drapeau `chrome://flags/#enable-webmcp-testing`.

Trois limites cadrent l'usage. L'API est conçue pour des usages locaux, dans le navigateur, avec un humain dans la boucle. Un client ou un navigateur doit visiter le site pour savoir s'il propose des outils. La politique de permissions `tools` vaut `self` par défaut, ce qui écarte les iframes d'une autre origine.

Le [journal des versions](https://developer.chrome.com/docs/ai/webmcp/updates) note que `navigator.modelContext` est déprécié dans Chrome 150 puis retiré dans Chrome 152, au profit de `document.modelContext`. `waitForToolsUntil()` arrive avec Chrome 160.

Des outils dans la page, donc. Les skills, eux, n'y sont pas encore.

## Un site peut-il déjà donner ses skills aux agents ?

Pas encore par WebMCP. Les skills sont absents de l'API actuelle.

C'est pourtant là que je vois aller le web : « Le fait que ça vienne avec des skills maintenant, tu arrives sur un site et tu dis : voilà comment faire un truc de manière optimisée, et c'est fait direct, via le protocole. »

Pour un site web, cette vision reste une proposition ouverte. L'[issue #161](https://github.com/webmachinelearning/webmcp/issues/161) du dépôt WebMCP, « Proposal: Skills », date du 3 avril 2026. Elle porte les étiquettes enhancement et backlog. Elle esquisse une méthode `registerSkill()` et résume l'enjeu : « Tools can tell agents what a site can do, but Skills tell agents how to do it well. »

Un site réel montre où en est le terrain. Vérifié le 2 décembre 2026, le site de The Vibe Company expose un endpoint MCP public, `https://www.thevibecompany.co/mcp`. Il propose trois outils en lecture seule : list_articles, read_article et get_booking_link. Les instructions du serveur précisent : « Public TVC content only. Tools never create bookings or modify data. »

Ce serveur répond en version de protocole 2025-06-18, antérieure à la 2026-07-28. Les appels `skills/list` et `server/discover` renvoient « Method not found ». Aucun skill n'y est donc servi. Depuis le 30 octobre 2026, le site enregistre aussi ces trois outils dans le navigateur via WebMCP, quand `document.modelContext` (ou l'ancien `navigator.modelContext`) existe.

Ce qui existe aujourd'hui se combine ainsi : un serveur MCP qui sert vos skills, et WebMCP pour les outils de la page.

Tableau mis à jour le 30 décembre 2026.

| Cas | Où tourne le code | Ce que l'agent reçoit | Statut en décembre 2026 | Exemple sourcé |
| --- | --- | --- | --- | --- |
| Serveur MCP (outils seuls) | Sur un serveur, côté backend | Des outils, des ressources, des prompts | Version 2026-07-28 publiée le 28 juillet 2026 | Le site de The Vibe Company : 3 outils en lecture seule, protocole 2025-06-18 |
| Serveur MCP + skills | Sur le même serveur | Les outils, plus des skills (SKILL.md et fichiers d'appui) | SEP-2640 Final, extension au stade Beta, disponibilité générale dans Claude et Claude Code depuis le 18 décembre 2026 | Shopify, setup.shopify.com/mcp : skills admin-graphql et editing-themes (liste communautaire) |
| WebMCP (outils dans la page) | Dans la page, en script côté client | Des outils JavaScript avec description et schéma | Draft Community Group Report, hors standard W3C, origin trial à partir de Chrome 149 | Le site de The Vibe Company enregistre ses 3 outils dans le navigateur |
| WebMCP + skills (proposition #161) | Dans la page | Des outils, plus des consignes (ébauche `registerSkill()`) | Proposition ouverte, absente de l'API | Aucun : issue #161 seulement |

Reste à choisir par quoi commencer.

## Par où commencer dans votre entreprise ?

Commencez par un seul workflow, en lecture seule, et écrivez son skill avant d'ajouter des outils. Six étapes suffisent.

1. Choisissez un à trois workflows que vos équipes répètent.
2. Écrivez un SKILL.md par workflow : un nom, une description, puis vos règles métier.
3. Servez-le depuis votre serveur MCP avec l'extension Skills. Le SDK TypeScript la livrait au 3 novembre (v2.4.0).
4. Testez dans Claude Code avec une règle `ask` : chaque chargement de skill vous demande votre accord.
5. Gardez des outils en lecture seule au départ.
6. Réservez WebMCP à votre site public. Testez-le avec le drapeau Chrome.

Dans ma pratique : « Dans les sandbox, tu peux connecter des MCP, ajouter des variables d'environnement, pré-installer des CLI. » Une sandbox est un environnement isolé où travaille un agent. L'article sur mon [orchestrateur IA](/fr/resources/articles/orchestrateur-ia-agents) détaille cette installation.

Le skill apprend à l'agent la bonne façon de se servir de vos outils. Écrivez le vôtre avant que l'agent n'improvise.

## FAQ

### MCP, c'est quoi en IA ?

MCP (Model Context Protocol) est un standard open source pour connecter les applications d'IA aux systèmes externes. Une application d'IA, l'hôte, se connecte à des serveurs MCP qui exposent des outils, des ressources et des prompts.

### Quelle est la différence entre MCP et une API ?

MCP [standardise les échanges avec les API](https://www.redhat.com/en/topics/ai/what-is-model-context-protocol-mcp) sans les remplacer. Je trouve souvent plus simple de passer par MCP. Passer directement par l'API peut être plus rapide et donner accès à davantage de fonctions.

### Quelle est la différence entre MCP et le RAG ?

Le [RAG](https://cloud.google.com/discover/what-is-model-context-protocol?hl=en) (retrieval-augmented generation) va chercher les informations utiles pour répondre à votre question et s'en sert pour rédiger la réponse. MCP définit des règles communes pour les échanges dans les deux sens entre une application d'IA et vos systèmes. L'application peut ainsi consulter des données et agir via vos outils. Les deux approches se complètent.

### WebMCP est-il un standard W3C ?

Non, WebMCP est un « Draft Community Group Report » du Web Machine Learning Community Group, daté du 1er décembre 2026. Le document écrit lui-même qu'il n'a pas le statut de standard W3C. Chrome le propose en origin trial à partir de la version 149.

### Faut-il passer à la version 2026-07-28 ?

Oui si vous voulez servir des skills à Claude Code, qui exige un serveur compatible avec la révision 2026-07-28 ou une plus récente. Pour le reste, MCP prévoit une fenêtre de dépréciation d'au moins douze mois.

### Les skills servis par MCP sont-ils sûrs ?

Les skills servis par MCP sont encadrés par deux contrôles. Le manifeste liste chaque fichier avec son empreinte SHA-256, et l'hôte vérifie le contenu puis applique l'approbation utilisateur requise avant de charger le skill. Dans Claude Code, des règles `Skill(...)` placées en deny, ask ou allow bloquent, soumettent à accord ou approuvent les skills d'un serveur.

MCP est le standard ouvert qui branche vos applications d'IA sur vos systèmes. Claude et Claude Code proposent désormais Skills over MCP en disponibilité générale. L'extension Skills de MCP reste au stade Beta. WebMCP est à l'essai dans Chrome. Ce guide s'adresse aux CTO, lead devs et responsables produit ou SI. Pour un projet d'[agents IA en production](/fr/agents-ia-production) avec The Vibe Company, comptez de 10 000 € à 300 000 ou 400 000 € selon le périmètre.

Pour décider quoi exposer à vos agents, [réservez un échange avec moi](https://cal.com/stangirard/thevibecompany).
