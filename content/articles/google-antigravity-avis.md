---
title: "Google Antigravity : Gemini 4 Neon et le comeback de Google"
seoTitle: "Google Antigravity : Gemini 4 Neon et le comeback de Google"
seoDescription: "Google Antigravity au 30 novembre 2026 : j'ai testé Gemini 4 Neon sur un vrai chantier. Le comeback de Google en chiffres sourcés, les plans et les limites."
slug: google-antigravity-avis
translationKey: google-antigravity-review
language: fr
summary: "Le comeback de Google vu depuis Google Antigravity au 30 novembre 2026 : mon verdict sur Gemini 4 Neon après un vrai chantier livré en production, les classements et sources de novembre, les plans qui donnent accès à Neon et les limites lues dans la documentation officielle."
publishedAt: 2026-11-30
complexity: intermediate
topics: Google Antigravity, AI Agents, Claude Code, Cursor
author: stan-girard
coverImage: /images/resources/google-antigravity-avis/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company flotte en apesanteur, une manette entre les mains, entourée de petits agents robots"
ogImage: /images/resources/google-antigravity-avis/cover-mascotte.webp
---

Google Antigravity, la plateforme d'agents de code de Google, ouvre Gemini 4 Neon sur Google AI Ultra, Google AI Pro et Gemini Enterprise. Mon verdict : « j'ai trouvé que Neon était incroyable. C'est un modèle extrêmement performant qui arrive très bien sur les longues run tasks. » Au 22 novembre, Gemini 4 tenait le podium de LMArena Text.

Je l'ai mis à l'épreuve sur un vrai chantier : la refonte des 6 pages offres de The Vibe Company, en production le jour même. C'est aussi avec lui que je mène en ce moment « la refonte de Armada, mais également l'amélioration de Quivr ». Côté compute, je l'ai trouvé « hyper généreux en termes de compute Google » : « j'ai pris un abonnement à 200 balles Antigravity, j'arrive pas à l'utiliser […] même alors que j'y suis à fond ». Ce mois-ci, j'ai eu l'impression d'« un comeback de Google assez impressionnant ». J'ai vérifié cette impression, et les autres, dans les classements et les annonces de novembre.

La date compte aussi : la documentation annonce pour aujourd'hui le retrait de plusieurs modèles, dont les Claude 4.6. Et sur la refonte, deux choses ont accroché.

*Mis à jour le 30 novembre 2026. Faits lus ce jour-là dans la documentation officielle d'Antigravity, sur blog.google et dans les classements cités. Prix en dollars, tels que les sources les affichent.*

## Qu'est-ce que Google Antigravity en novembre 2026 ?

Google présente Antigravity comme son « agentic development platform » : un même agent de code, accessible depuis quatre surfaces. [La page d'accueil](https://antigravity.google/) et [la documentation](https://antigravity.google/docs/overview/) les décrivent ainsi :

- **Antigravity App** : l'application desktop (macOS, Windows, Linux, Googlebook) où vous gérez plusieurs agents locaux en parallèle.
- **Antigravity CLI** (`agy`) : la surface terminal, pour lancer des agents et suivre des sous-agents en arrière-plan.
- **Les extensions IDE** : VS Code, JetBrains, Visual Studio, Zed, Xcode et Eclipse, plus Android Studio en preview. Il existe aussi un IDE Antigravity autonome.
- **Antigravity SDK** : des scripts Python pour prototyper vos propres agents sur le [harness d'agent](/fr/resources/articles/agent-harness-entreprise) d'Antigravity.

Toutes tournent sur le même harness, avec des sous-agents asynchrones, des tâches planifiées et des boucles de vérification. Le plan gratuit donne accès aux quatre.

Google dit viser autant le développeur d'un gros codebase d'entreprise que l'amateur de vibe coding. Le [vibe coding en entreprise](/fr/developpement-application-ia-sur-mesure) pose d'autres questions, à commencer par les comptes et la facture. Tout dépend du plan.

## Gemini 4 Neon dans Antigravity : quels plans y donnent accès ?

Gemini 4 Neon, annoncé le 18 novembre 2026 sur [blog.google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/), est disponible sur Google AI Ultra, Google AI Pro (plan payant, ou essai avec un appareil premium éligible) et Gemini Enterprise. Il n'est pas disponible sur les plans Free et Google AI Plus. Le plan gratuit tourne sur Gemini 4 Hydrogen.

**Neon plafonne à 512K dans Antigravity.** La doc donne une fenêtre de contexte allant jusqu'à 512K tokens, quand le billet de blog.google annonce 1 million de tokens pour le modèle. Neon a quatre niveaux de réflexion. Dans le CLI, ils s'écrivent `low`, `medium`, `high` et `xhigh`, par exemple `--model gemini-4-neon-xhigh`. L'option Orchestrator associe deux modèles : un planner planifie et relit, un executor plus rapide se charge des éditions, des builds et des tests.

Le tableau reprend [la page tarifs](https://antigravity.google/pricing/) et [la page des modèles](https://antigravity.google/docs/models/) au 30 novembre 2026.

| Plan | Prix affiché (USD) | Quota | Modèles clés |
| --- | --- | --- | --- |
| Gratuit (compte Google personnel) | 0 $/mois | Quota de base, rafraîchi chaque semaine | Gemini 4 Hydrogen |
| Google AI Pro (payant) | Non affiché sur la page tarifs d'Antigravity | Rafraîchi toutes les 5 heures, limites hebdomadaires plus hautes | Gemini 4 Neon, Gemini 4 Carbon, Gemini 4 Hydrogen, Orchestrator, Claude Sonnet 5.5 et Claude Opus 5.5 (hors période d'essai) |
| Google AI Ultra | Non affiché sur la page tarifs d'Antigravity | Le plus élevé, rafraîchi toutes les 5 heures | Les mêmes, avec un accès complet aux modèles partenaires |
| Business, via Google Cloud | Standard/Plus à partir de 30 USD par siège et par mois, ou pay-as-you-go à 0 $ de siège, facturé à la consommation | Crédits mutualisés par siège (10 $/mois en Standard, 15 $/mois en Plus) ou facturation à la consommation | Gemini 4 Neon, Carbon, Hydrogen ; Orchestrator limité à Carbon et Hydrogen ; Claude 5.5 après opt-in de l'administrateur, facturé au token |

**Des modèles partent aujourd'hui.** La doc marque Gemini 4 Argon, Gemini 3.8 Flash, GPT-OSS-120b et les Claude 4.6 d'une note de retrait au 30 novembre 2026 (« Will be removed », dit la page). Les pages lues ce matin les listent encore. D'après la page tarifs, il reste ensuite un seul modèle au plan gratuit : Gemini 4 Hydrogen.

**Votre compte Google Workspace ne suffit pas.** [La doc est explicite](https://antigravity.google/docs/workspace/) : les plans Google Workspace n'incluent ni plan Antigravity, ni limites plus hautes, ni crédits IA. Une adresse sur votre domaine reçoit un quota de démarrage limité, et Pro comme Ultra exigent un compte Google personnel. Il vous reste trois options :

1. **Un compte Google personnel.** C'est le plus rapide, mais votre organisation n'a aucun contrôle d'administration dessus.
2. **Un projet Google Cloud en pay-as-you-go.** Vous payez au token, sans quota inclus.
3. **Gemini Enterprise.** C'est le plus long : un administrateur achète les licences, active les « AI developer tools » et attribue les sièges.

### Quel compte pour votre équipe ?

| Compte | Contrôle d'administration | Facturation | Navigateur intégré | Sandbox par défaut |
|---|---|---|---|---|
| Compte Google personnel | Aucun pour votre organisation | Plan gratuit, ou Pro et Ultra, qui exigent ce compte | En cours de déploiement dans l'App | Activée dans l'App, désactivée dans le CLI (`--sandbox`) |
| Projet Google Cloud en pay-as-you-go | Non précisé par la doc | Au token, sans quota inclus | Pas encore : Chrome local, version 144 ou plus | Aucun preset ne l'active |
| Gemini Enterprise | Un administrateur achète les licences, active les « AI developer tools » et attribue les sièges | Licences par siège (Standard/Plus) ou édition pay-as-you-go | Pas encore : Chrome local, version 144 ou plus | Aucun preset ne l'active |

## Le retour de Google : que disent les chiffres de novembre 2026 ?

Mes impressions de novembre, face aux sources :

| Mon impression | Verdict des sources | Preuve datée |
|---|---|---|
| Google a fait un comeback | Confirmé sur LMArena, nuancé sur Artificial Analysis | Podium Gemini 4 sur LMArena Text au 22 novembre ; Neon à 62, derrière Claude Fable 5.2 (65), sur l'index d'Artificial Analysis lu le 30 novembre |
| OpenAI encaisse | À moitié | GPT-6.2 Astra n° 2 de l'index d'Artificial Analysis à sa sortie le 17 novembre, sans progrès sur le Coding Agent Index |
| Anthropic est un peu derrière | À moitié | Claude Opus 5.5 5e de LMArena Text au 22 novembre ; Claude Fable 5.2 en tête de l'index d'Artificial Analysis lu le 30 novembre |
| Les labos chinois décrochent à cause de la lutte contre la distillation | Retard mesuré, cause non établie | Retard moyen de sept mois depuis 2023 selon Epoch AI (analyse du 2 janvier 2026) ; aucune source ne le relie à la distillation |

**Google : en tête sur LMArena, 2e ex aequo sur l'index général d'Artificial Analysis.** Au 22 novembre 2026, les trois premiers modèles de [LMArena Text](https://lmarena.ai/leaderboard/text) sont des Gemini 4 : Carbon (1 527), Argon (1 520) et Neon (1 512, à égalité avec Muse Wonder). Le 18 novembre, Google annonçait Neon « #1 overall » du Coding Agent Index d'Artificial Analysis (58,6), d'après [son billet](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/). Sur l'[index général d'Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), lu le 30 novembre, Neon obtient 62, au niveau de GPT-6.2 Astra et derrière Claude Fable 5.2 (65). Côté usage, la part de Gemini dans les visites des sites d'assistants IA recule depuis avril, selon [Similarweb](https://www.linkedin.com/posts/similarweb_gen-ai-website-traffic-share-update-october-activity-7525850035700342785-gGYh) : 26,7 % en avril, 24,2 % en octobre 2026. Elle reste au-dessus des 15,9 % de novembre 2025.

**Chez GitHub, filiale de Microsoft depuis 2018 ([billet de Microsoft](https://blogs.microsoft.com/blog/2018/10/26/microsoft-completes-github-acquisition/)), Gemini 4 entre dans Copilot.** GitHub a rendu [Gemini 4 Carbon disponible dans Copilot](https://github.blog/changelog/2026-11-10-gemini-4-carbon-in-github-copilot/) le 10 novembre, puis [Gemini 4 Neon](https://github.blog/changelog/2026-11-18-gemini-4-neon-in-github-copilot/) le 18 novembre : VS Code, Visual Studio, Copilot CLI, l'agent de code de Copilot, JetBrains et Xcode, au tarif public de Google. Côté Microsoft 365 Copilot, OpenAI a annoncé le 9 juillet 2026 que GPT-5.6 en devenait le [modèle préféré](https://openai.com/index/gpt-5-6-preferred-model-microsoft-365-copilot/).

**OpenAI : à moitié.** GPT-6.2 Astra s'est classé n° 2 de l'index d'Artificial Analysis à sa sortie, le 17 novembre, mais sans progrès sur son Coding Agent Index, d'après [l'analyse du jour même](https://artificialanalysis.ai/articles/openai-has-the-2-model-in-the-intelligence-index-with-the-release-of-gpt-6-2-astra-and-gpt-6-2-sol). ChatGPT garde 55,7 % des visites en octobre, selon Similarweb.

**Anthropic : derrière sur LMArena, devant sur Artificial Analysis.** Au 22 novembre, le meilleur Claude de LMArena Text, Opus 5.5, est 5e (1 507), derrière les trois Gemini 4. Sur l'index d'Artificial Analysis, lu le 30 novembre, Claude Fable 5.2 mène avec 65.

**Les labos chinois : retard mesuré, cause non établie.** [Epoch AI](https://epoch.ai/data-insights/us-vs-china-eci) mesurait, dans une analyse publiée le 2 janvier 2026, un retard moyen de sept mois depuis 2023 (de 4 à 14 mois). Anthropic combat la distillation. En février, l'entreprise a décrit des campagnes de DeepSeek, Moonshot et MiniMax ([rapport](https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks)). En octobre, elle a annoncé des défenses qui réduiraient de 90 à 99 % les données récoltées ([billet](https://www.anthropic.com/news/distillation-defenses)). Aucune de ces sources ne relie le retard chinois à ces défenses. L'explication chiffrée vient du calcul : d'après [Epoch AI](https://epoch.ai/latest/introducing-the-ai-chip-imports-explorer), les États-Unis ont reçu 72 % de la puissance de calcul IA arrivée entre 2022 et juin 2026, la Chine environ 10 %, sa propre production comprise.

## Ce que Neon a donné sur un vrai chantier

Une PR de 29 fichiers, en production le jour même. Puis une PR de correction.

Le 28 novembre 2026, j'ai demandé la refonte des 6 pages offres de The Vibe Company, en français et en anglais, soit 12 URL : la [PR #412](https://github.com/The-Vibe-Company/website/pull/412) du dépôt du site. L'agent Antigravity a écrit le texte et le code avec le modèle `gemini-4-neon`. Il tournait dans une sandbox Armada, l'outil de The Vibe Company qui lance des agents de code dans des sandboxes. Je le présente dans l'article sur l'[orchestrateur IA](/fr/resources/articles/orchestrateur-ia-agents).

La consigne préparée pour ce chantier, rédigée en anglais et envoyée telle quelle à la première tentative, posait la mission en une phrase : « Redesign the 6 OFFER landing pages of thevibecompany.co (FR + EN, 12 URLs) into outstanding landing pages: beautiful, persuasive and SEO-optimised. » Lancé à 11 h 44, heure de Paris, le run a tenu en 3 tours, pour 2 335 secondes de calcul, soit environ 39 minutes. Le compteur d'Armada, partiel, affiche 625 480 tokens en entrée, 155 157 en sortie et 21 202 429 en cache. Armada n'a pas calculé de coût.

Le diff : 29 fichiers, +3 855 et -3 275 lignes. La CI est passée au vert sur le build, la validation de contenu, les guardrails et la performance. Après mon OK écrit, la PR est partie en squash-merge à 12 h 50, heure de Paris. Le déploiement de production était prêt à 12 h 51. Les 12 URL répondent 200, portent un seul H1 et figurent dans le sitemap.

Les deux accrocs, maintenant.

**Le niveau de réflexion.** Avec la variante `gemini-4-neon-high`, la requête a échoué dans deux sandboxes Armada, avec l'erreur `invalid_request`. Le run est parti sur `gemini-4-neon`. La cause n'est pas établie. La doc du CLI liste pourtant `high` parmi les niveaux de réflexion.

**Le title et le H1.** Après le merge, une revue a trouvé 2 pages françaises où le title et le H1 différaient : la page sécurité et la page santé HDS. La [PR #413](https://github.com/The-Vibe-Company/website/pull/413), mergée le même jour, les a corrigées. Elle a aussi retiré le grand texte de hero placé au-dessus du H1, pour que le H1 devienne le titre principal.

La CI verte et les 200 n'avaient pas vu cet écart. La revue, si.

Côté recherche, je trouve Antigravity « incroyable pour […] faire de la recherche avec le mode auto-research, notre skill Captain dans Skillpack ». Captain est un skill maison.

## Installer Antigravity et lancer une première tâche : ce qui compte vraiment

L'installation se résume à un téléchargement ou à une commande. Deux choix comptent : le compte utilisé pour vous connecter, et le dossier ouvert à l'agent. Les étapes viennent du [guide de démarrage](https://antigravity.google/docs/getting-started/).

1. **Installez une surface.** L'App se télécharge sur antigravity.google/download. Pour le CLI, sous macOS ou Linux : `curl -fsSL https://antigravity.google/cli/install.sh | bash`. Vérifiez avec `agy --version`.
2. **Connectez-vous avec le bon compte.** Un compte Google personnel couvre les plans gratuit, Pro et Ultra. « Use Business Account » ouvre le chemin Gemini Enterprise, ou le pay-as-you-go sur votre projet Google Cloud.
3. **Créez un projet.** Dans l'App : New Project, puis Add Folder pour choisir vos dépôts Git locaux, puis Create. Ensuite, « Local mode » fait travailler l'agent dans vos dossiers, et « New worktree mode » l'isole dans un worktree Git.
4. **Lancez la tâche.** Dans le CLI, tapez `agy` à la racine du dépôt, puis votre consigne. `Shift` + `Tab` bascule entre les modes `auto`, `plan`, `default` et `accept-edits`. `/diff` ouvre le visualiseur de diff.

Si vous venez d'un autre outil, le passage est prévu. À la première connexion avec un compte personnel, l'App propose d'importer vos serveurs MCP, skills et rules depuis Claude Code, Codex, Cursor et Gemini CLI.

## Limites : ce qui casse ou freine une équipe

Les freins documentés tiennent aux quotas, aux comptes et aux réglages par défaut.

**Des quotas sans chiffres.** [La page des plans](https://antigravity.google/docs/plans/) ne donne aucun nombre de requêtes. Les limites dépendent de la capacité disponible et du travail fourni par l'agent : une tâche complexe consomme plus de quota. Google précise qu'elles peuvent changer. Les essais gratuits de Google AI Pro reçoivent moins de quota et moins de modèles.

**Des comptes personnels sans gouvernance.** Avec Pro ou Ultra, chaque développeur utilise un compte personnel que votre organisation ne peut pas administrer. Autre limite : l'IDE autonome n'accepte pas les comptes business.

**Une sandbox à vérifier.** Dans l'App, sur un compte personnel, la sandbox du terminal est activée par défaut : elle bloque des fichiers sensibles comme `~/.ssh` et `.env`. Dans le CLI, elle est désactivée par défaut. Vous l'activez avec `--sandbox`. Les comptes business et entreprise gardent les anciens réglages, où aucun preset n'active la sandbox. Le preset Turbo, lui, donne à l'agent l'accès en lecture et en écriture à toute la machine. Posez donc des règles deny dès le premier jour, par exemple `command(rm -rf)` et `command(sudo)`.

**Des rules ignorées sans alerte.** Un fichier de `.agents/rules/` sans frontmatter, ou avec un `trigger` inconnu, est écarté en silence.

**L'automatisation depuis un autre outil.** [La FAQ](https://antigravity.google/docs/faq/) réserve le mode headless `agy -p` au scripting direct et à la CI. Envelopper `agy` dans un agent ou une application tierce n'est pas pris en charge sur les plans grand public.

## Antigravity, Claude Code ou Cursor : lequel pour votre équipe ?

Claude Code l'emporte si vos agents sont lancés par un outil maison ou par un agent tiers. Cursor l'emporte si vous voulez un plan d'équipe avec SSO et des modèles de plusieurs éditeurs. Antigravity se défend pour tester Gemini 4 Neon à partir d'un plan Google AI Pro, ou Gemini 4 Hydrogen à 0 $.

**Claude Code** ([documentation](https://code.claude.com/docs/en/overview), lue le 30 novembre 2026). C'est un outil de code agentique qui lit votre codebase, édite les fichiers et lance des commandes, dans le terminal, l'IDE, une app desktop et le navigateur. Il se compose avec d'autres outils : `claude -p` se lance dans un pipe ou en CI, avec GitHub Actions ou GitLab CI/CD pour la revue de code. Son Agent SDK sert à construire vos propres agents, avec la main sur l'orchestration, les outils et les permissions. J'ai détaillé ailleurs dans quel ordre [déployer Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise).

**Cursor** ([documentation](https://cursor.com/docs) et [tarifs](https://cursor.com/pricing), lus le 30 novembre 2026). Sa doc liste des modèles de plusieurs éditeurs, dont Claude Fable 5.2, GPT-5.6 Sol, Grok 4.7 et Gemini 4 Neon. Le plan Teams démarre à 30 $ par utilisateur et par mois, avec SSO SAML/OIDC, facturation et administration centralisées. L'usage des modèles tiers n'est pas inclus dans ce prix : il s'achète à part.

Trois situations où l'autre outil est le meilleur choix :

1. **Vos agents sont lancés par un outil maison ou par un agent tiers.** Prenez Claude Code. Sur les plans grand public d'Antigravity, `agy -p` sert au scripting direct et à la CI, mais envelopper `agy` dans un agent ou une application tierce n'est pas pris en charge.
2. **Votre équipe vit sur Google Workspace, sans projet Google Cloud ni Gemini Enterprise.** Prenez Cursor Teams. Côté Antigravity, il ne vous resterait que des comptes personnels, sans contrôle d'administration.
3. **Vous voulez choisir vos modèles chez plusieurs éditeurs.** Prenez Cursor. Dans Antigravity, les modèles Claude 5.5 demandent un plan payant, et GPT-OSS-120b porte la mention de retrait au 30 novembre 2026.

Un détail limite le coût d'un essai. Antigravity lit un fichier `AGENTS.md`, et Claude Code peut lire un `AGENTS.md` existant à la place d'un `CLAUDE.md`. Vos règles de dépôt servent donc aux deux.

Pour décider, ouvrez un dépôt en mode worktree avec un compte de test. Lancez `/plan` sur un vrai ticket, posez vos règles deny, puis relisez le diff. Si l'essai doit devenir un [POC d'agent IA en entreprise](/fr/agents-ia-production), tranchez d'abord la question des comptes : personnel, projet Google Cloud ou Gemini Enterprise.

## FAQ

### Gemini 4 Neon est-il disponible dans Google Antigravity ?

Oui, sur Google AI Ultra, Google AI Pro (plan payant, ou essai avec un appareil premium éligible) et Gemini Enterprise, d'après [la page des modèles](https://antigravity.google/docs/models/). Les plans Free et Google AI Plus ne l'incluent pas. Dans Antigravity, sa fenêtre de contexte va jusqu'à 512K tokens.

### Antigravity est-il gratuit ?

Oui, Google Antigravity a un plan à 0 $/mois, sans abonnement, d'après [sa page tarifs](https://antigravity.google/pricing/) lue le 30 novembre 2026. Il donne un quota de base rafraîchi chaque semaine et le modèle Gemini 4 Hydrogen, sans Gemini 4 Neon.

### Antigravity fonctionne-t-il avec un compte Google Workspace ?

Oui, mais un compte Google Workspace ne reçoit qu'un quota de démarrage limité dans Antigravity, car les plans Workspace n'incluent aucun plan Antigravity. Pour aller plus loin, [la doc](https://antigravity.google/docs/workspace/) donne trois options : un compte Google personnel, un projet Google Cloud en pay-as-you-go, ou Gemini Enterprise.

### Quels modèles Claude sont disponibles dans Antigravity ?

Claude Sonnet 5.5 et Claude Opus 5.5 sont disponibles sur Google AI Pro payant (hors période d'essai) et sur Google AI Ultra. Dans Gemini Enterprise, ils demandent un opt-in de l'administrateur et se paient au token. Claude Sonnet 4.6 et Opus 4.6 portent la mention de retrait au 30 novembre 2026.

### Antigravity remplace-t-il VS Code ?

Non, ce n'est pas nécessaire : une extension Google Antigravity existe pour VS Code 1.90 ou plus, avec l'agent dans un panneau latéral et des diffs inline. L'IDE Antigravity autonome, lui, ne prend pas en charge les comptes business.

### Antigravity gère-t-il les skills ?

Oui. Déposez un dossier avec un fichier `SKILL.md` dans `.agents/skills`, l'emplacement par défaut. À chaque tour, l'agent voit le nom et la description des skills et lit celui qui correspond à la tâche.

Si vous voulez cadrer cet essai sur l'un de vos dépôts, [prenez rendez-vous](https://cal.com/stangirard/thevibecompany).
