---
title: "Plugin Claude Code : partager ses skills, et où il s'arrête"
seoTitle: "Plugin Claude Code : partager ses skills, et où il s'arrête"
seoDescription: "Un plugin Claude Code regroupe skills, agents, hooks et serveurs MCP : les commandes pour le créer, le diffuser en équipe, et les endroits où il s'arrête."
slug: claude-code-plugin
translationKey: claude-code-plugin
language: fr
summary: "Ce qu'un plugin Claude Code contient, les commandes de la doc pour le créer et le diffuser à une équipe, puis un tableau des endroits où il arrive et de ceux où il s'arrête. L'avis de Stan Girard sur le partage de skills y figure à côté des faits documentés."
publishedAt: 2026-12-11
complexity: intermediate
topics: Claude Code, Skills, AI Adoption, Engineering
author: stan-girard
coverImage: /images/resources/claude-code-plugin/cover-mascotte.webp
coverAlt: "La mascotte tend une boîte de skills à des développeurs, un robot et une collègue attendent à une autre porte"
ogImage: /images/resources/claude-code-plugin/cover-mascotte.webp
---

Un plugin Claude Code est un dossier de skills, d'agents, de hooks et de serveurs MCP que Claude Code installe d'un bloc. Il transmet une configuration à toute une équipe, mais pas partout. Stan Girard dit des skills créés dans Claude Code qu'ils « sont compatibles qu'avec Claude ». La doc nuance : `SKILL.md` suit un standard ouvert.

Stan Girard (The Vibe Company) formule le besoin ainsi : « Mais quand tu travailles au sein d'une entreprise, t'as besoin de partager facilement les skills […]. » Le plugin y répond, jusqu'à un certain point.

Ce guide suit le plugin du dossier vide au tableau des endroits où il arrive. L'avis de Stan sur le partage de skills y figure à côté des faits des documentations d'Anthropic, d'OpenAI et d'OpenCode.

*Mis à jour le 11 décembre 2026.*

## Que contient un plugin Claude Code ?

Dans le dossier, vous trouvez des composants et, le plus souvent, un manifeste. Ce manifeste est un fichier JSON placé à `.claude-plugin/plugin.json`. Il donne son nom au plugin et peut ajouter une version, une description et d'autres métadonnées.

Côté composants, la [présentation des plugins](https://code.claude.com/docs/en/plugins/overview) cite notamment ceux-ci.

- **Skills** : des instructions `SKILL.md` que Claude charge quand elles sont pertinentes. Vous pouvez aussi les lancer comme une commande.
- **Agents** : des définitions de sous-agents auxquels Claude peut déléguer.
- **Hooks** : des commandes que Claude Code exécute à des moments de son cycle de vie, par exemple après chaque modification.
- **Serveurs MCP** : des serveurs d'outils auxquels Claude Code se connecte tant que le plugin est activé. Si le sigle est nouveau pour vous, lisez d'abord la [définition du MCP](/fr/resources/articles/mcp-definition-skills-webmcp).

Chaque type de composant a un emplacement fixe. Voici l'arborescence d'un plugin nommé `my-first-plugin`, reconstituée d'après la doc.

```text
my-first-plugin/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   └── hello/
│       └── SKILL.md
├── agents/
├── hooks/
│   └── hooks.json
└── .mcp.json
```

Attention au piège. Seul `plugin.json` va dans `.claude-plugin/`. Les composants rangés là ne se chargent pas.

Reste à savoir si ce dossier vaut mieux qu'un skill posé seul.

## Plugin ou skill seul : lequel choisir ?

Un skill seul suffit tant qu'il ne sert qu'à vous. Skills, sous-agents, hooks et serveurs MCP fonctionnent tous sans plugin, écrit la doc. Un skill enregistré dans `~/.claude/skills/` est disponible dans tous les projets de votre machine.

Stan fait le même constat : « Quand tu travailles tout seul, c'est facile. Tu peux facilement créer tes skills, les mettre dans un repo. »

Le plugin, lui, sert à empaqueter plusieurs skills, sous-agents, hooks ou serveurs MCP en une seule unité, d'après la doc. Vous en créez un pour partager votre configuration. Celui qui l'installe la récupère en une commande, avec les mises à jour de sa marketplace, le catalogue où il est listé.

Ce confort a un coût. Une fois activé, un plugin fait partie de chaque session, y compris de celles où vous ne vous en servez pas. Le nom et la description de chaque skill ou agent que Claude peut invoquer seul restent dans le contexte à chaque tour. Ces tokens comptent dans votre usage, même quand rien du plugin ne s'exécute. Le texte complet ne se charge qu'à l'usage.

Le choix fait, la création tient en quelques commandes.

## Quelles commandes pour créer son premier plugin ?

Le [guide de création](https://code.claude.com/docs/en/plugins/create) d'Anthropic part d'un dossier vide et avance en cinq étapes.

Première étape, le dossier.

```bash
mkdir -p my-first-plugin/.claude-plugin
```

Deuxième étape, le manifeste. Enregistrez-le sous `my-first-plugin/.claude-plugin/plugin.json`.

```json
{
  "name": "my-first-plugin",
  "description": "A greeting plugin to learn the basics",
  "version": "1.0.0",
  "author": {
    "name": "Your Name"
  }
}
```

`name` est obligatoire. Il identifie le plugin et devient le préfixe de chaque skill et de chaque agent fournis. N'y mettez pas d'espace. `version` est facultatif : le renseigner maintient les utilisateurs sur cette version jusqu'à ce que vous la changiez.

Troisième étape, un skill. Créez son dossier, puis le fichier `my-first-plugin/skills/hello/SKILL.md`.

```bash
mkdir -p my-first-plugin/skills/hello
```

```markdown
---
name: hello
description: Greet the user with a friendly message
disable-model-invocation: true
---

Greet the user warmly and ask how you can help them today.
```

La ligne `disable-model-invocation: true` signifie que Claude ne lance pas le skill de lui-même. La commande du skill combine le nom du plugin et le sien : `/my-first-plugin:hello`.

Quatrième étape, la validation.

```bash
claude plugin validate ./my-first-plugin
```

Mesurée le 11 décembre 2026 sur Claude Code 2.1.341, la commande liste `skills: my-first-plugin:hello`. Elle signale aussi que l'annuaire de soumission des plugins refuserait ce dossier sans `README.md` ni `LICENSE`, puis termine par `✔ Validation passed`. Ces contrôles d'annuaire ne changent pas le résultat.

Cinquième étape, le lancement.

```bash
claude --plugin-dir ./my-first-plugin
```

L'option `--plugin-dir` charge le plugin pour une session, sans l'installer. Lancez-y le skill avec `/my-first-plugin:hello`. Après une modification sur le disque, `/reload-plugins` l'applique à la session en cours.

Pour un plugin plus gros, Anthropic fournit le plugin `plugin-dev`. Une fois installé, tapez `/plugin-dev:create-plugin`, suivi d'une description du plugin voulu.

`claude plugin eval` sert de dernier contrôle. Il fait tourner vos cas de test avec et sans le plugin, puis note l'écart. Même logique que pour [tester un skill avant de le mettre en prod](/fr/resources/articles/vos-skills-ia-en-prod-au-doigt-mouille).

`claude plugin details` donne l'inventaire d'un plugin et une estimation en tokens. Mesuré le 11 décembre 2026 sur Claude Code 2.1.341, avec `claude --plugin-dir ./my-first-plugin plugin details my-first-plugin`, le plugin de test affiche un skill, aucun agent ni hook, et environ 15 tokens toujours actifs ajoutés à chaque session. La commande précise que ces comptes sont des estimations.

À ce stade, le plugin n'existe que sur votre machine.

## Par où passe la distribution à toute une équipe ?

La doc donne trois voies : envoyer le dossier ou un `.zip` à quelques personnes, lister le plugin dans votre propre marketplace, ou le soumettre à l'annuaire d'Anthropic. Avec la deuxième, vos coéquipiers ajoutent la marketplace une fois, installent le plugin par son nom et reçoivent vos mises à jour.

Une marketplace est un dépôt ou un dossier qui contient un fichier `.claude-plugin/marketplace.json`. Anthropic parle d'un catalogue et écarte l'idée d'une boutique hébergée. Voici l'exemple de la [doc de publication](https://code.claude.com/docs/en/plugins/publish), pour un plugin nommé `deploy-helper`.

```json
{
  "name": "your-marketplace",
  "owner": { "name": "Your Name" },
  "plugins": [
    { "name": "deploy-helper", "source": "./" }
  ]
}
```

Dès que le fichier est dans le dépôt, le plugin est publié. Aucun formulaire de soumission. Lancez `claude plugin validate .` dans le dépôt avant de pousser.

Qui peut cloner le dépôt peut installer depuis lui. Dépôt privé, marketplace privée.

Côté utilisateur, deux commandes suffisent. La première ne se lance qu'une fois.

```bash
claude plugin marketplace add your-org/your-marketplace
claude plugin install deploy-helper@your-marketplace
```

Depuis une session, une ligne fait les deux : `/plugin install deploy-helper --marketplace your-org/your-marketplace`. Elle demande Claude Code v2.1.275 ou plus récent.

Les mises à jour ne partent pas toutes seules. La mise à jour automatique est désactivée par défaut pour votre marketplace. Chaque utilisateur lance alors `claude plugin update deploy-helper@your-marketplace`.

Autre voie, le dépôt de code partagé. Au scope projet, l'un des périmètres d'installation proposés par Claude Code, le plugin est activé pour tous ceux qui travaillent dans le dépôt, par le fichier `.claude/settings.json` committé. Activé ne veut pas dire téléchargé. Chaque collaborateur lance encore `claude plugin install <name>@<marketplace> --scope project`, une fois par clone. Prévoyez ce fichier de réglages au moment d'[installer Claude Code sur chaque poste](/fr/resources/articles/claude-code-installation).

Pour un parc entier, un administrateur règle deux clés ensemble dans les réglages managés. `extraKnownMarketplaces` enregistre la marketplace sur chaque machine. `enabledPlugins` nomme les plugins à installer et à activer. Ces réglages arrivent par trois mécanismes, selon la [doc destinée aux organisations](https://code.claude.com/docs/en/plugins/org) : les réglages gérés côté serveur, une politique MDM ou un fichier `managed-settings.json`.

Par ces mêmes réglages, une organisation peut autoriser ou bloquer des marketplaces. Le guide pour [déployer Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise) détaille les réglages managés. Quelqu'un doit encore décider qui valide un skill avant son départ. C'est le sujet de la [gouvernance des skills](/fr/resources/articles/gouvernance-skills-claude-code).

Toute l'équipe paraît servie. Le trajet a pourtant des trous.

## Jusqu'où va un plugin Claude Code en entreprise ?

Un plugin Claude Code arrive sur les surfaces de Claude, à des conditions qui changent de l'une à l'autre. Stan voit deux limites au partage de skills créés dans Claude Code. C'est son avis de praticien, avec ce que disent les docs en face.

La première porte sur l'outil. Selon Stan : « Claude Code, c'est très bien pour créer des skills et les mettre, mais par contre la problématique, c'est qu'ils sont compatibles qu'avec Claude. » Il ajoute : « Si au sein d'une entreprise tu utilises que Claude, pas de souci. Mais sinon, il faut faire attention. »

Côté documentation, le même format de plugin s'installe aussi sur claude.ai et [dans Cowork](/fr/resources/articles/claude-cowork), où un autre jeu de composants se charge. La [table de compatibilité](https://claude.com/docs/plugins/platform-support) d'Anthropic donne le détail. Les skills se chargent dans le chat, dans Cowork et dans Claude Code. Les agents et les hooks sont ignorés dans le chat, sauf dans une conversation avec l'expérience Claude unifiée. Même sort pour un serveur MCP local, ignoré dans le chat. Des exécutables dans un dossier `bin/` de premier niveau, et le chat comme Cowork refusent le plugin entier.

Selon la même page, un plugin peut sembler complet à un endroit et partiel à un autre.

Hors de Claude, les skills de Claude Code suivent le standard ouvert Agent Skills (agentskills.io), qui fonctionne avec plusieurs outils d'IA d'après la [doc des skills](https://code.claude.com/docs/en/skills). Claude Code y ajoute ses propres fonctions. OpenCode cherche des skills dans `~/.claude/skills` et `.claude/skills`, selon [sa doc](https://opencode.ai/docs/skills/). La [doc de Codex](https://developers.openai.com/codex/skills) liste des dossiers `.agents/skills`.

Pour l'emballage, OpenAI explique [comment soumettre un plugin Claude Code](https://developers.openai.com/plugins/guides/submit-claude-plugin) : son portail convertit `.claude-plugin/plugin.json` en `.codex-plugin/plugin.json`, et les skills sont conservés avec leur `SKILL.md`, références à Claude à reformuler. Pour une soumission de skills seuls, commandes et agents sont à convertir en skills, et les hooks à retirer avant une soumission publique. Pour aller chez OpenAI, un plugin demande donc une conversion, alors qu'un `SKILL.md` se lit dans plusieurs outils.

La seconde limite porte sur la personne. Pour Stan : « Ça marche très bien quand t'es un développeur derrière l'écran. » Il précise : « C'est un système qui va marcher bien que pour un développeur ou quelqu'un qui est derrière son écran, qui contrôle. » Et quand l'équipe s'élargit : « Mais quand t'as besoin d'avoir un truc où t'as pas qu'un développeur […] ou un agent […], c'est un peu plus compliqué. »

Chacun a des gestes à faire, et la doc les décrit. Un déploiement d'entreprise implique le propriétaire de la marketplace, un administrateur et chaque utilisateur de Claude Code, selon la [page sur l'hébergement d'une marketplace](https://code.claude.com/docs/en/plugins/host-marketplace). Dans une marketplace git privée ajoutée depuis Claude Code, chaque personne a besoin d'un accès en lecture au dépôt, avec des identifiants déjà enregistrés sur sa machine. La même page décrit trois voies sans identifiants git : les réglages d'organisation de claude.ai, sur un forfait Team ou Enterprise, un répertoire de plugins pré-rempli, et des sources sans compte git, comme une archive zip, un dépôt public ou un dossier partagé. Sans administrateur, chacun lance lui-même les commandes d'ajout et d'installation.

Reste l'agent sans écran. Dans `claude -p` et les autres exécutions non interactives, `/plugin` ne s'exécute pas. Les plugins déjà installés se chargent, et l'Agent SDK les charge par son option plugin. Les réglages gérés de l'administrateur s'appliquent au démarrage, avec une installation en arrière-plan : le plugin peut manquer au premier tour, sauf si `CLAUDE_CODE_SYNC_PLUGIN_INSTALL=1` fait attendre l'installation. Un conteneur ou une CI qui ne peut pas cloner utilise un répertoire pré-rempli, désigné par `CLAUDE_CODE_PLUGIN_SEED_DIR`. Tout dépend donc de qui a configuré quoi, d'après la [doc destinée aux organisations](https://code.claude.com/docs/en/plugins/org).

| Destination | Le plugin arrive-t-il ? | Ce que dit la doc |
| --- | --- | --- |
| Poste du développeur, pour vous seul | Oui | Activé dans chaque projet de cet ordinateur |
| Dépôt partagé, pour tous ses collaborateurs | Oui, après une installation par personne | L'entrée committée active le plugin sans le télécharger |
| Session cloud, dont claude.ai/code | Pas depuis vos réglages locaux | Passez par votre compte claude.ai ou les réglages gérés côté serveur |
| `claude -p` et CI | Oui : déjà installé, ou installé par les réglages gérés | Installation en arrière-plan : le plugin peut manquer au premier tour |
| Chat claude.ai et Cowork | En partie | Skills chargés. Agents et hooks ignorés dans le chat |
| OpenCode | Skills oui, plugin non documenté | Lit `.claude/skills` |
| Codex | Skills conservés, plugin converti | Dossier `.agents/skills`, portail OpenAI |

Tableau construit à partir des documentations d'Anthropic, d'OpenCode et d'OpenAI lues le 11 décembre 2026.

Cherchez dans ce tableau la ligne de chaque personne et de chaque agent de votre équipe.

## Que change Skillpack pour transmettre des skills ?

Skillpack, un projet de The Vibe Company présenté dans son [portfolio](/fr/portfolio/skillpack), touche aux deux limites. Côté outil, une commande installe une version exacte d'un skill dans Claude Code, Codex et OpenCode. Côté personne, les agents se connectent par Agent Auth, par des jetons d'accès personnels ou par le serveur MCP de Skillpack, avec les droits du membre qui a donné son accord.

C'est un projet maison, à lire comme tel. Stan le présente ainsi : « Alors nous, on a créé un projet qui s'appelle Skillpack, qui permet d'améliorer la transmission. »

D'après [son site](https://skillpack.app/), Skillpack est un hub de skills open source (licence MIT) et auto-hébergeable, pour Claude Code, Codex et OpenCode. Il sert de registre de skills privé et versionné pour une équipe. Les paquets `SKILL.md` se partagent dans l'organisation, et la commande installe une version exacte.

```bash
skillpack install code-review --tools claude-code,codex,opencode
```

Un fichier de verrouillage enregistre la version et le sha256. L'unité de Skillpack est le paquet `SKILL.md`. Celle d'un plugin est le dossier complet, agents, hooks et serveurs MCP compris. Skillpack est gratuit, à héberger soi-même ou à utiliser sur skillpack.app.

## FAQ

### Quelle commande installe un plugin sur Claude Code ?

Dans une session Claude Code, tapez `/plugin install commit-commands@claude-plugins-official`. Cette forme installe au scope utilisateur, c'est-à-dire pour vous dans chaque projet de cette machine, sans étape de confirmation, et demande Claude Code v2.1.339 ou plus récent. Depuis le shell, lancez `claude plugin marketplace add your-org/your-marketplace` une fois, puis `claude plugin install deploy-helper@your-marketplace`.

### Où trouver des plugins Claude Code ?

Les plugins Claude Code se trouvent dans des marketplaces, des catalogues de plugins. Claude Code ajoute la marketplace officielle d'Anthropic au premier démarrage d'une session interactive dans le terminal, sauf si une politique managée la bloque. Parcourez-la dans l'onglet Discover de `/plugin` ou sur [Claude Marketplace](https://claude.com/marketplace/plugins).

### Un plugin Claude Code peut-il être dangereux ?

Oui. Quel que soit le niveau de sa marketplace, un plugin Claude Code que vous installez peut exécuter du code avec vos privilèges utilisateur. La doc classe les marketplaces en trois niveaux (officiel, communautaire, tiers), et celle que publie un collègue ou votre organisation est tierce.

### Un plugin se charge-t-il dans une session cloud ?

Pas depuis votre ordinateur. Une session cloud, y compris claude.ai/code dans le navigateur, ne charge pas les plugins de vos réglages locaux. Ajoutez le plugin à votre compte claude.ai sur claude.ai/customize/plugins, puis démarrez une nouvelle session.

### Faut-il une marketplace pour partager un plugin ?

Non. Un plugin se partage aussi en envoyant son dossier ou un `.zip`, sans rien publier, et `claude --plugin-dir` le charge pour une session sans l'installer. La marketplace apporte l'installation par nom et la réception de vos mises à jour.

## Besoin d'aide pour outiller vos équipes Claude Code ?

Oui, si vos skills doivent atteindre des personnes ou des agents que le tableau laisse à mi-chemin. The Vibe Company accompagne des PME et des ETI pour faire passer leurs agents IA du POC à la production. Cette offre d'[agents IA en production](/fr/agents-ia-production) comprend des skills versionnés, suivis comme du code et reliés à vos outils. Venez avec la liste de vos destinations.

[Réservez un échange avec Stan Girard](https://cal.com/stangirard/thevibecompany)
