---
title: "Claude Code installation : Mac, Windows, Linux et en équipe"
seoTitle: "Claude Code installation : Mac, Windows, Linux et en équipe"
seoDescription: "Installer Claude Code sur Mac, Windows et Linux, puis aligner toute une équipe : commandes officielles, canal stable, fichiers partagés. Test du 3 décembre."
slug: claude-code-installation
translationKey: claude-code-installation
language: fr
summary: "Les commandes officielles par système, la sortie réelle d'une installation du 3 décembre 2026, puis ce qui rend chaque poste d'une équipe identique : canal et version, compte, fichiers du dépôt, réglages managés, machines jetables."
publishedAt: 2026-12-03
complexity: beginner
topics: Claude Code, AI Adoption, Engineering
author: stan-girard
coverImage: /images/resources/claude-code-installation/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company remet des portables identiques, affichant le même terminal, à une rangée de développeurs"
ogImage: /images/resources/claude-code-installation/cover-mascotte.webp
---

L'installation de Claude Code tient en une commande : `curl -fsSL https://claude.ai/install.sh | bash` sur macOS, Linux ou WSL, `irm https://claude.ai/install.ps1 | iex` sous Windows (PowerShell). Vérifiez avec `claude --version`, puis connectez-vous avec un compte payant ou Console. Pour une équipe, fixez le canal de mise à jour, le type de compte et les fichiers du dépôt.

Un test mené le 3 décembre 2026 sur un environnement Linux vierge a pourtant donné deux résultats. La commande par défaut a installé la version 2.1.335, sa variante `stable` la version 2.1.332. Même matin, deux commandes documentées, deux versions.

Ce guide donne les commandes par système et la sortie réelle de ce test. Il détaille ensuite ce qui rend chaque poste identique : le canal de mise à jour (la file de versions qu'un poste reçoit), le compte, les fichiers du dépôt et les réglages managés, ceux que l'organisation impose.

Pour utiliser Claude sans terminal, consultez le guide sur [Claude Desktop et son installation sur PC](/fr/resources/articles/claude-desktop).

*Mis à jour le 3 décembre 2026.*

## Claude Code installation : quelle commande selon le système ?

L'installeur natif est la méthode recommandée par la [documentation d'installation](https://code.claude.com/docs/en/setup). Ouvrez un terminal, la fenêtre où se tapent les commandes, et lancez la ligne de votre système. La première vaut pour macOS, Linux et WSL (le sous-système Linux de Windows), la deuxième pour PowerShell, la troisième pour CMD.

```bash
curl -fsSL https://claude.ai/install.sh | bash

irm https://claude.ai/install.ps1 | iex

curl -fsSL https://claude.ai/install.cmd -o install.cmd && install.cmd && del install.cmd
```

Chaque ligne télécharge un script d'installation et l'exécute. Aucune progression ne s'affiche pendant le téléchargement. C'est normal.

Contrôlez d'abord le poste le plus ancien du parc. Il faut au minimum macOS 13.0, Windows 10 1809, Ubuntu 20.04 ou Debian 10, avec 4 Go de RAM.

D'autres méthodes existent. Le tableau les compare sur un point : qui met le poste à jour.

| Système | Commande | Mise à jour automatique | À savoir |
| --- | --- | --- | --- |
| macOS | Script natif `install.sh` | Oui, en arrière-plan | macOS 13.0 ou plus |
| Linux | Script natif `install.sh` | Oui, en arrière-plan | Sur Alpine, lancez d'abord `apk add bash curl` |
| Windows natif | Script natif `install.ps1` ou `install.cmd` | Oui, en arrière-plan | Sans droits administrateur. Git for Windows recommandé |
| WSL 2 | Script natif `install.sh`, dans le terminal WSL | Comme Linux | Sandboxing (exécution isolée des commandes) pris en charge, absent sous Windows natif |
| Homebrew | `brew install --cask claude-code` | Non par défaut : `brew upgrade claude-code` | Ce cask suit le canal stable, `claude-code@latest` le canal latest |
| WinGet | `winget install Anthropic.ClaudeCode` | Non par défaut : `winget upgrade Anthropic.ClaudeCode` | Mise à jour à planifier |
| npm | `npm install -g @anthropic-ai/claude-code@latest` | Oui, si l'installation n'a pas demandé `sudo` | Node.js 22 ou plus. Jamais `sudo npm install -g` |

Tableau construit à partir de la documentation d'installation. Elle couvre aussi apt, dnf et apk.

La première décision d'équipe se lit dans la troisième colonne. Un poste en installeur natif se met à jour seul. Un poste en Homebrew attend un `brew upgrade`. Choisissez une seule méthode.

La commande passée, il reste à contrôler ce qu'elle a réellement installé.

## Que vérifier juste après l'installation ?

Trois contrôles suffisent : le PATH (la liste des dossiers où le terminal cherche les programmes), la version et le diagnostic `claude doctor`. Lors du test du 3 décembre (dossier personnel vide, PATH minimal, un environnement séparé pour chaque commande), l'installation a pris 4,3 secondes (4,336 s mesurées par `time`). Voici un extrait de la sortie réelle.

```text
✔ Claude Code successfully installed!

  Version: 2.1.335

  Location: ~/.local/bin/claude


  Next: Run claude to get started

⚠ Setup notes:
  ● Native installation exists but ~/.local/bin is not in your PATH. Run:

    echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc && source ~/.bashrc
```

L'installation a réussi. Un avertissement suit. L'installeur a placé `claude` dans `~/.local/bin`, un dossier absent du PATH de cette machine neuve. D'après le [guide de dépannage](https://code.claude.com/docs/en/troubleshoot-install), il affiche le correctif mais ne modifie pas le PATH lui-même.

Dans la ligne proposée, `echo` enregistre le réglage pour chaque nouveau terminal et `source` l'applique à la fenêtre ouverte. Sans elle, le terminal ne trouve pas `claude`. Sur des postes neufs, intégrez-la à votre script de préparation.

Le test a ensuite affiché `2.1.335 (Claude Code)` pour `claude --version`. Dernier contrôle : `claude doctor`, un diagnostic en lecture seule de l'installation et des réglages, qui n'ouvre aucune session. Extrait :

```text
Config install method: native
Search: OK (bundled)
Auto-updates: enabled
Auto-update channel: latest
Last update attempt: none recorded
```

Plus bas, le rapport affichait `No installation issues found.` Notez la ligne `Auto-update channel`. Avec la version, c'est elle qu'il faut comparer d'un poste à l'autre.

Le même rapport indiquait `Not signed in to claude.ai`. Il manquait encore un compte.

## Quel compte faut-il pour se connecter ?

Claude Code demande un compte Pro, Max, Ultra, Team, Enterprise ou Console. L'offre gratuite de claude.ai n'y donne pas accès. Pour vous connecter, lancez `claude` et suivez le navigateur.

Pour une équipe, la [documentation d'authentification](https://code.claude.com/docs/en/authentication) recommande Claude for Teams ou Enterprise dans la plupart des cas. Teams, en libre-service, vise les petites équipes. Enterprise ajoute la capture de domaine, les permissions par rôle et l'API de conformité. Les autres voies : la Claude Console, facturée à l'API, une passerelle auto-hébergée (Claude apps gateway), ou Amazon Bedrock, Google Cloud's Agent Platform et Microsoft Foundry.

Le type de compte change ce que reçoit chaque poste. Une clé API de la Console appartient à une organisation Console, distincte de votre organisation claude.ai. Les réglages définis dans l'administration claude.ai n'atteignent donc pas une session ouverte avec cette clé.

Autre piège : une `ANTHROPIC_API_KEY` oubliée. Si le développeur l'approuve, Claude Code utilise cette clé à la place de l'abonnement. `/status` montre la méthode active.

Retenez un seul type de compte. Côté budget, le [prix de Claude Code pour une équipe](/fr/resources/articles/claude-code-prix) fait l'objet d'un guide à part.

Même commande, même compte : deux postes peuvent encore diverger par leur version.

## Pourquoi deux postes n'ont-ils pas la même version ?

Deux postes divergent parce que chaque installation suit un canal de mise à jour, choisi par la commande d'installation. La doc en décrit deux. `latest`, le canal par défaut, reçoit les nouveautés dès leur sortie. `stable` sert une version vieille d'une semaine environ, en général, et saute celles qui ont une régression majeure.

Le test du 3 décembre le montre. La commande par défaut venait d'installer la 2.1.335. Sur un second environnement vide, `curl -fsSL https://claude.ai/install.sh | bash -s stable` a installé la 2.1.332. Au passage, l'installeur a écrit un fichier `~/.claude/settings.json` avec la clé `autoUpdatesChannel` réglée sur `"stable"`.

D'après la doc, le canal choisi à l'installation devient le canal par défaut des mises à jour automatiques. Chaque poste continue donc sur sa file.

Pour aligner un poste déjà installé, la doc donne deux clés à placer dans `~/.claude/settings.json`, le fichier de réglages de votre dossier personnel. Exemple au format documenté, pour le poste du test en 2.1.335 :

```json
{
  "autoUpdatesChannel": "stable",
  "minimumVersion": "2.1.335"
}
```

`autoUpdatesChannel` bascule le poste sur le canal stable. Seul, ce réglage ferait redescendre une installation native vers la version stable, même plus ancienne. `minimumVersion` l'en empêche. Le poste reste en 2.1.335 jusqu'à ce que le canal stable serve une version plus récente.

À la place de `stable`, l'installeur accepte un numéro de version. Et si vous distribuez Claude Code par vos propres canaux, `DISABLE_UPDATES` bloque toutes les mises à jour, manuelles comprises.

Placé dans les réglages managés, `minimumVersion` impose un plancher que les réglages utilisateur et projet ne remplacent pas. `requiredMinimumVersion` et `requiredMaximumVersion` vont plus loin : Claude Code refuse de démarrer hors de la plage.

Le canal stable a un coût. Un modèle tout juste lancé peut exiger une version plus récente que celle qu'il sert.

La version alignée, reste ce que Claude Code sait de votre projet. Cela se règle dans le dépôt.

## Quels fichiers partager dans le dépôt ?

Trois fichiers versionnés avec le code donnent le même comportement à tous ceux qui clonent le dépôt.

- **`.claude/settings.json`** : les réglages partagés du projet. Une fois le fichier committé, chaque personne qui clone le dépôt reçoit les mêmes permissions, hooks et réglages de plugins, selon la [doc des réglages](https://code.claude.com/docs/en/settings). Un hook est une commande shell exécutée à un moment fixe. Les exceptions personnelles vont dans `.claude/settings.local.json`.
- **`.mcp.json`**, à la racine du projet : la liste des serveurs MCP partagés. Le [protocole MCP](/fr/resources/articles/mcp-definition-skills-webmcp) (Model Context Protocol) relie Claude Code à des outils externes, par exemple un outil de tickets ou une base de données. D'après le [guide MCP officiel](https://code.claude.com/docs/en/mcp-quickstart), chaque coéquipier qui clone le dépôt voit une demande d'approbation du serveur.
- **`CLAUDE.md`**, à la racine ou dans `.claude/` : un fichier texte d'instructions que Claude lit au début de chaque session. La [doc mémoire](https://code.claude.com/docs/en/memory) conseille d'y écrire les commandes de build et de test et les conventions, en visant moins de 200 lignes.

Un détail explique qu'un fichier committé n'agisse pas partout. Les règles `permissions.allow` et la plupart des valeurs `env` attendent que chaque développeur accorde sa confiance au dossier. Les règles `deny` et `ask` s'appliquent tout de suite.

Si vous partagez aussi des skills, des procédures chargées à la demande, prévoyez une [gouvernance des skills Claude Code](/fr/resources/articles/gouvernance-skills-claude-code). Avant la première session d'un nouvel arrivant, lisez ce que vaut le [mode plan de Claude Code](/fr/resources/articles/claude-code-mode-plan).

Ces fichiers se modifient par un simple commit. Ce qui ne doit pas bouger relève de l'administrateur.

## Que doit verrouiller l'administrateur ?

L'administrateur verrouille ce qu'un développeur ne doit pas pouvoir changer, par les réglages managés (managed settings). L'organisation les déploie sur chaque poste. Claude Code les applique au-dessus de tous les autres niveaux, à quelques exceptions de sécurité près.

Ils arrivent par deux chemins, décrits dans la [doc des réglages managés](https://code.claude.com/docs/en/managed-settings).

- **Sur le poste**, par un MDM (l'outil qui gère le parc) ou par un fichier `managed-settings.json` posé dans un dossier système : `/Library/Application Support/ClaudeCode/` sur macOS, `/etc/claude-code/` sur Linux et WSL, `C:\Program Files\ClaudeCode\` sous Windows.
- **Par le serveur**, avec les [réglages gérés côté serveur](https://code.claude.com/docs/en/server-managed-settings), saisis dans la console claude.ai pour les offres Claude for Teams et Enterprise. Le client les récupère au démarrage, puis toutes les heures.

Pour l'installation, trois familles de clés méritent d'y figurer.

1. **La version** : `minimumVersion`, ou `requiredMinimumVersion` pour bloquer au démarrage un binaire trop ancien.
2. **Le compte** : `forceLoginMethod` et `forceLoginOrgUUID` exigent que la connexion claude.ai appartienne à votre organisation.
3. **Le réseau** : le proxy (`HTTPS_PROXY`) et la CA d'entreprise (`NODE_EXTRA_CA_CERTS`). La [doc réseau](https://code.claude.com/docs/en/network-config) donne la liste des domaines à autoriser, dont `downloads.claude.ai` pour l'installeur natif et ses mises à jour.

Le guide pour [déployer Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise) traite les permissions et le pilote.

Un poste se configure une fois. Une machine jetable repart de zéro à chaque lancement.

## Et pour des machines jetables, conteneurs ou sandboxes ?

Sur une machine jetable, l'environnement se prépare une fois, dans un fichier versionné. Un dev container (conteneur de développement) définit un environnement identique et isolé que chaque ingénieur de l'équipe peut lancer. Vous y ajoutez Claude Code par une « Feature », déclarée dans `.devcontainer/devcontainer.json` :

```json
{
  "image": "mcr.microsoft.com/devcontainers/base:ubuntu",
  "features": {
    "ghcr.io/anthropics/devcontainer-features/claude-code:1.0": {}
  }
}
```

Un point surprend dans la [doc des dev containers](https://code.claude.com/docs/en/devcontainer). L'étiquette `:1.0` fige le script d'installation de la Feature. La version de Claude Code, elle, reste la dernière publiée, et se met à jour seule dans le conteneur. Pour des builds reproductibles, la doc conseille d'installer une version précise depuis le Dockerfile, avec `npm install -g @anthropic-ai/claude-code@X.Y.Z` et `DISABLE_AUTOUPDATER` réglé sur `1`.

Dans ma pratique : j'applique la même idée avec Armada, mon [orchestrateur IA](/fr/resources/articles/orchestrateur-ia-agents), qui lance des agents dans des sandboxes, des machines isolées et jetables. « Dans les sandbox, tu peux connecter des MCP, ajouter des variables d'environnement, pré-installer des CLI. » L'environnement, outils en ligne de commande compris, se prépare une fois, et chaque agent démarre à l'identique.

Restent les erreurs qui arrêtent l'installation avant tout cela, surtout derrière un réseau d'entreprise.

## Quelles erreurs bloquent une installation en entreprise ?

Quatre messages reviennent sur les postes d'entreprise et les petites machines, chacun avec son correctif dans le [guide de dépannage](https://code.claude.com/docs/en/troubleshoot-install).

1. **`syntax error near unexpected token '<'`** : l'adresse d'installation a renvoyé une page web au lieu du script. Réessayez après quelques minutes, puis contrôlez le proxy.
2. **`TLS connect error`** : un proxy inspecte le TLS. Sur macOS et Linux, pointez `CURL_CA_BUNDLE` et `NODE_EXTRA_CA_CERTS` vers le fichier PEM de la CA racine du proxy.
3. **`PSSecurityException`** : sous Windows, PowerShell bloque les lanceurs `.ps1` créés par npm. L'installeur PowerShell n'est pas concerné.
4. **`Killed`** sous Linux : la mémoire a manqué. L'installation demande environ 512 Mo de mémoire libre.

Pour `PSSecurityException`, le message habituel ressemble à ceci :

```text
npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system. For more information, see about_Execution_Policies at https:/go.microsoft.com/fwlink/?LinkID=135170.
...
    + CategoryInfo          : SecurityError: (:) [], PSSecurityException
```

Testez la commande sur un poste du parc, derrière le proxy, avant de l'envoyer à toute l'équipe. Refaites ensuite le contrôle du début. Sur deux postes, `claude --version` et la ligne `Auto-update channel` doivent afficher la même chose.

## FAQ

### Claude Code est-il gratuit ?

Non. L'offre gratuite de claude.ai ne donne pas accès à Claude Code. Il faut un compte Pro, Max, Ultra, Team, Enterprise ou Console, ou un fournisseur cloud comme Amazon Bedrock.

### Faut-il Node.js pour installer Claude Code ?

Non avec l'installeur natif : Node.js ne figure pas dans la configuration requise de Claude Code. L'installation par npm, elle, demande Node.js 22 ou plus.

### Claude Code marche-t-il sous Windows sans WSL ?

Oui. Claude Code s'installe nativement depuis PowerShell ou CMD, sans droits administrateur. Le sandboxing, lui, demande WSL 2.

### Quelle commande met à jour Claude Code ?

`claude update` applique la mise à jour tout de suite. Une installation native de Claude Code se met aussi à jour seule, en arrière-plan.

Installer Claude Code prend une commande, et 4,3 secondes lors du test du 3 décembre 2026. Rendre tous les postes identiques demande de fixer le canal, le compte, les fichiers du dépôt et les réglages managés. Sur un déploiement, The Vibe Company configure les réglages managés et les permissions, écrit les fichiers `CLAUDE.md` avec vos équipes et les forme pendant le pilote, dans le cadre de son offre d'[agents IA en production](/fr/agents-ia-production).

Pour installer Claude Code à l'identique sur tous vos postes, [réservez un échange avec moi](https://cal.com/stangirard/thevibecompany).
