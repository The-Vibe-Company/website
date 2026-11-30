---
title: "Google Antigravity : faut-il y passer pour Gemini 4 Neon ?"
seoTitle: "Google Antigravity : faut-il y passer pour Gemini 4 Neon ?"
seoDescription: "Faut-il passer à Google Antigravity ? Ma réponse après un vrai chantier avec Gemini 4 Neon : le plan qui l'ouvre, les limites, les cas où dire non."
slug: google-antigravity-avis
translationKey: google-antigravity-review
language: fr
summary: "Faut-il passer à Google Antigravity ? Oui, pour Gemini 4 Neon. Mon verdict après un vrai chantier livré en production, le plan qui ouvre Neon, les limites écrites dans la documentation officielle et les cas où Claude Code ou Cursor restent le meilleur choix."
publishedAt: 2026-11-30
complexity: intermediate
topics: Google Antigravity, AI Agents, Claude Code, Cursor
author: stan-girard
coverImage: /images/resources/google-antigravity-avis/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company flotte en apesanteur, une manette entre les mains, entourée de petits agents robots"
ogImage: /images/resources/google-antigravity-avis/cover-mascotte.webp
---

Oui, pour Gemini 4 Neon : Google AI Pro l'ouvre, mais je paie Google AI Ultra, le plan au quota le plus élevé. Verdict : « j'ai trouvé que Neon était incroyable. C'est un modèle extrêmement performant qui arrive très bien sur les longues run tasks. » Google Antigravity est la plateforme agentique de Google.

Reste le prix. Je paie « un abonnement à 200 balles Antigravity » : c'est Google AI Ultra. Vous n'avez peut-être pas envie d'aller jusque-là pour juger Google Antigravity. Pour trancher, voici un vrai chantier, livré en production le jour même, puis ce que chaque plan ouvre et les limites écrites dans la documentation.

*Mis à jour le 30 novembre 2026. Faits lus ce jour-là dans la documentation officielle d'Antigravity et sur blog.google. Prix en dollars, tels que les sources les affichent.*

## Gemini 4 Neon : la vraie raison de passer à Antigravity

Ce qui fait pencher la balance, c'est Neon. Dans mon verdict, la phrase qui compte pour une équipe est la seconde : Neon « arrive très bien sur les longues run tasks ». Une longue run task, c'est une tâche que l'agent mène seul, sur la durée.

Google a annoncé Gemini 4 Neon le 18 novembre 2026 sur [blog.google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/), et [le changelog d'Antigravity](https://antigravity.google/docs/changelog/) le donne disponible depuis ce même 18 novembre. Aucun jour de retard sur l'annonce.

Le 22 novembre 2026, les trois premières places de [LMArena Text](https://lmarena.ai/leaderboard/text), un classement public de modèles, revenaient à trois modèles Gemini 4, Neon compris.

Un verdict ne suffit pas : il fallait le voir tenir sur un vrai chantier.

## Ce que Neon a donné sur un vrai chantier

Le 28 novembre, j'ai confié à Neon, dans Antigravity, la refonte des 6 pages offres de The Vibe Company, en français et en anglais. Cela fait 12 URL à reprendre d'un seul tenant, et environ 39 minutes de calcul pour l'agent.

Le résultat est arrivé sous la forme de la [PR #412](https://github.com/The-Vibe-Company/website/pull/412). Une PR, c'est la demande de modification du site, relue avant la mise en ligne. Celle-ci donne l'ampleur du travail : 29 fichiers, +3 855 et -3 275 lignes. La CI, les contrôles automatiques lancés sur chaque PR, est passée au vert. Après mon OK écrit, la PR est partie en squash-merge, et le site était en production le jour même. Les 12 URL répondent 200, le code d'une page qui s'affiche normalement.

Deux choses ont accroché.

Le premier accroc date du lancement. À deux reprises, la variante `gemini-4-neon-high` a été refusée avec l'erreur `invalid_request`. Le run est parti sur `gemini-4-neon`. La cause n'est pas établie. Le résultat décrit ici est celui de `gemini-4-neon`, sans le niveau de réflexion `high`.

Le second accroc est arrivé après le merge. Une revue a trouvé 2 pages françaises où le title et le H1 différaient : la page sécurité et la page santé HDS. Le title s'affiche dans l'onglet et dans Google, le H1 en haut de la page. La [PR #413](https://github.com/The-Vibe-Company/website/pull/413) les a corrigées le jour même. La CI verte n'avait pas vu cet écart. La revue l'a trouvé. Voilà pourquoi l'essai que je vous propose plus bas se termine par une relecture du diff, la liste des lignes modifiées.

Reste à voir quel plan ouvre Neon.

## Quel plan Antigravity ouvre Gemini 4 Neon ?

Neon n'est ni dans le plan gratuit ni dans Google AI Plus : il s'ouvre avec Google AI Pro payant, Google AI Ultra ou Gemini Enterprise. [La page des modèles](https://antigravity.google/docs/models/) le dit, et le tableau reprend [la page tarifs](https://antigravity.google/pricing/), lue le 30 novembre 2026.

| Plan | Prix affiché (USD) | Quota | Neon ? |
| --- | --- | --- | --- |
| Gratuit (compte Google personnel) | 0 $/mois | Quota de base, rafraîchi chaque semaine | Non |
| Google AI Pro (payant) | Non affiché sur la page tarifs | Rafraîchi toutes les 5 heures, limites hebdomadaires plus hautes | Oui |
| Google AI Ultra | Non affiché sur la page tarifs | Le plus élevé, rafraîchi toutes les 5 heures, limites hebdomadaires maximales | Oui |
| Business, via Google Cloud | Standard/Plus à partir de 30 USD par siège et par mois, ou pay-as-you-go à 0 $ de siège, facturé à la consommation | Crédits mutualisés par siège (10 $/mois en Standard, 15 $/mois en Plus) ou facturation à la consommation | Oui, avec Gemini Enterprise |

Entre Pro et Ultra, ce qui change est le quota. Les limites hebdomadaires sont plus hautes pour Pro, maximales pour Ultra. La page tarifs ne chiffre rien. Pro ouvre donc Neon avec moins de marge qu'Ultra. Mon abonnement Ultra ne vous dit pas ce que Pro tient sur une longue tâche.

Un essai gratuit de Google AI Pro ne montre pas Neon tel qu'il est. La page tarifs prévient que les essais peuvent recevoir moins de quota et moins de modèles. [La page des plans](https://antigravity.google/docs/plans/) parle d'un quota plus bas que celui du Pro payant.

Pour une équipe qui veut faire du [vibe coding en entreprise](/fr/developpement-application-ia-sur-mesure), le point qui bloque est le compte. Pro et Ultra exigent un compte Google personnel, et [la doc Workspace](https://antigravity.google/docs/workspace/) précise que les plans Google Workspace n'incluent aucun plan Antigravity. Avec vos adresses d'entreprise, il vous reste le plan Business via Google Cloud : à partir de 30 USD par siège et par mois, ou à la consommation en pay-as-you-go.

Avec mon abonnement Ultra, « j'arrive pas à l'utiliser […] même alors que j'y suis à fond » : le volume ne m'a pas freiné, la documentation pose d'autres limites.

## Les limites qui peuvent faire dire non

Trois limites de la documentation peuvent renverser la réponse, même avec Neon.

La première touche au quota lui-même. [La page des plans](https://antigravity.google/docs/plans/) écrit que les limites d'usage sont « subject to modification ». Elle précise que ni le BYOK ni un endpoint à vous ne sont pris en charge pour l'instant. Vous ne pouvez pas brancher votre propre accès aux modèles pour relever ces limites. Le quota qui m'a suffi en novembre n'est pas un engagement de Google.

La deuxième concerne l'automatisation. [La FAQ](https://antigravity.google/docs/faq/) prévoit `agy -p`, la commande du CLI d'Antigravity qui lance une consigne sans interface, pour le scripting direct et la CI. Envelopper `agy` dans un agent ou une application tierce n'est pas pris en charge sur les plans grand public. Si vous avez construit votre propre [harness d'agent](/fr/resources/articles/agent-harness-entreprise), un outil maison qui lance les agents à votre place, ces plans ne sont pas prévus pour l'alimenter.

La troisième vise les comptes d'entreprise. L'agent navigateur intégré ouvre vos pages et vérifie un correctif visuel avant de finir une tâche. [La doc](https://antigravity.google/docs/browser/) le déploie pour les comptes Google personnels et le dit « Not yet available for business or enterprise accounts ». Une équipe passée par Google Cloud ou Gemini Enterprise doit s'en passer pour l'instant.

Si l'une d'elles vous bloque, la question devient : quel autre outil prendre ?

## Antigravity, Claude Code ou Cursor : lequel prendre ?

Claude Code ou Cursor reprennent l'avantage précisément là où ces limites bloquent. Trois situations, chacune avec son outil.

1. **Un outil maison lance vos agents.** Prenez Claude Code. Sa [documentation](https://code.claude.com/docs/en/overview) décrit un Agent SDK pour construire vos propres agents, avec la main sur l'orchestration, les outils et les permissions. J'ai détaillé ailleurs dans quel ordre [déployer Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise).
2. **Votre équipe vit sur Google Workspace, sans projet Google Cloud ni Gemini Enterprise.** Prenez Cursor Teams. [La page tarifs de Cursor](https://cursor.com/pricing) l'affiche à partir de 30 $ par utilisateur et par mois, avec SSO SAML/OIDC, facturation et administration centralisées. Côté Antigravity, il ne vous resterait que des comptes personnels, sans contrôle d'administration pour votre organisation.
3. **Vous voulez choisir vos modèles chez plusieurs éditeurs.** Prenez Cursor. [Sa documentation](https://cursor.com/docs) liste des modèles de plusieurs éditeurs, dont Claude Fable 5.2, GPT-5.6 Sol, Grok 4.7 et Gemini 4 Neon.

Changer d'outil ne vous fait pas perdre vos règles : Antigravity lit un fichier `AGENTS.md`, et Claude Code peut lire un `AGENTS.md` existant.

Si aucune de ces situations n'est la vôtre, faites l'essai. Ouvrez un dépôt en mode worktree, où l'agent travaille dans un worktree Git isolé. Lancez `/plan` sur un vrai ticket : l'agent explore le dépôt sans rien modifier et vous remet un plan à relire. Posez vos règles deny, par exemple `command(sudo)`. Puis relisez le diff. Sur mon chantier, la revue a trouvé ce que la CI verte avait laissé passer. Si l'essai doit devenir un [POC d'agent IA en entreprise](/fr/agents-ia-production), tranchez d'abord la question des comptes.

Pour tout le reste, ma réponse tient : ouvrez Neon avec Google AI Pro au moins, lancez-le sur un vrai ticket, relisez le diff.

## FAQ

### Antigravity est-il gratuit ?

Oui, Google Antigravity a un plan à 0 $ par mois, sans abonnement, d'après [sa page tarifs](https://antigravity.google/pricing/) lue le 30 novembre 2026. Ce plan donne un quota de base rafraîchi chaque semaine. D'après la liste de cette page, Gemini 4 Hydrogen est le seul modèle qui y reste après les retraits datés du 30 novembre 2026. Gemini 4 Neon n'en fait pas partie.

### Antigravity fonctionne-t-il avec un compte Google Workspace ?

Oui, mais un compte Google Workspace ne reçoit qu'un quota de démarrage limité dans Antigravity, car les plans Workspace n'incluent aucun plan Antigravity, d'après [la doc](https://antigravity.google/docs/workspace/). Google AI Pro et Ultra exigent un compte Google personnel. Avec une adresse Workspace, la page tarifs donne trois voies : un compte personnel, le pay-as-you-go sur votre projet Google Cloud, ou Gemini Enterprise.

### Un essai Google AI Pro suffit-il pour juger Neon ?

Non, un essai Google AI Pro ne suffit pas pour juger Gemini 4 Neon. D'après la page tarifs d'Antigravity, Neon demande un plan Google AI Pro payant, ou un essai lié à un appareil premium éligible.

Si vous voulez cadrer cet essai sur l'un de vos dépôts, [prenez rendez-vous](https://cal.com/stangirard/thevibecompany).
