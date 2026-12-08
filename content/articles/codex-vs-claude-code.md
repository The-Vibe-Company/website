---
title: "Codex vs Claude Code : pourquoi mon équipe paie les deux"
seoTitle: "Codex vs Claude Code : pourquoi mon équipe paie les deux"
seoDescription: "Codex vs Claude Code pour une équipe : les prix officiels au 8 décembre 2026, un AGENTS.md lu par les deux agents et trois cas où un seul outil suffit."
slug: codex-vs-claude-code
translationKey: codex-vs-claude-code
language: fr
summary: "Pourquoi mon équipe garde Codex et Claude Code, ce qui les fait travailler sur les mêmes dépôts (un AGENTS.md, deux dossiers de skills), les prix officiels du 8 décembre 2026 et trois situations où un seul outil suffit."
publishedAt: 2026-12-08
complexity: intermediate
topics: Claude Code, AI Agents, Engineering
author: stan-girard
coverImage: /images/resources/codex-vs-claude-code/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company répartit des tickets entre deux terminaux de code posés côte à côte sur un même bureau"
ogImage: /images/resources/codex-vs-claude-code/cover-mascotte.webp
---

Codex vs Claude Code : aucun des deux ne gagne partout. Fin novembre 2026, mon réglage en test confie l'orchestration et le front à Opus 5.5, un modèle d'Anthropic, et le back-end à Sol 6.2, un modèle d'OpenAI. Dans mon équipe, chacun a un abonnement Claude Code et un abonnement Codex, à 200 € par mois chacun.

Le 8 décembre 2026, ChatGPT et Perplexity répondaient l'inverse à la même question : ne payez pas les deux par défaut, commencez par un pilote. Ce conseil est le bon pour certaines équipes. La mienne a fait l'autre choix. Payez les deux si votre équipe répartit déjà ses tâches entre plusieurs agents et tient un `AGENTS.md` commun. Sinon, commencez par l'outil de l'éditeur que vous payez déjà, puis testez l'autre sur une tâche réelle.

Suivent les prix officiels, le montage qui fait travailler deux agents sur un même dépôt, puis trois situations où un seul outil suffit.

*Mis à jour le 8 décembre 2026.*

## Quelle différence entre Codex et Claude Code ?

Codex et Claude Code sont deux agents de code : des logiciels d'IA qui lisent un projet, modifient des fichiers et lancent des commandes à votre place. Codex vient d'OpenAI, et son usage est compris dans une formule ChatGPT. Claude Code vient d'Anthropic, et toutes les formules payantes de Claude l'incluent.

Quelques mots du tableau. Une sandbox est une zone isolée aux accès restreints. `AGENTS.md` est un fichier de consignes lu par l'agent. Un skill est une procédure que l'agent charge quand la tâche le demande.

| Critère | Codex | Claude Code |
| --- | --- | --- |
| Éditeur et accès | OpenAI, usage compris dans la formule ChatGPT | Anthropic, inclus dans toutes les formules Claude payantes |
| Surfaces | Web, CLI, extension IDE, application de bureau, iOS | Terminal, IDE, application de bureau, navigateur |
| Travail dans le cloud | Codex Cloud, un espace de travail par tâche | Sessions cloud, dépôt GitHub cloné dans une machine virtuelle isolée |
| Fichier d'instructions | `AGENTS.md` | `CLAUDE.md`, ou `AGENTS.md` en l'absence de `CLAUDE.md` |
| Skills du dépôt | `.agents/skills` | `.claude/skills` |
| Revue de pull requests | Revue GitHub en disponibilité générale, GitLab en preview | Code Review (Team, Enterprise) ; action GitHub sur toute formule payante |
| Sandbox locale par défaut | Pas d'accès réseau, écriture limitée à l'espace de travail | Désactivée par défaut, activable avec `/sandbox` |
| Entrée de gamme | Free 0 $, Go 8 $, Plus 20 $ par mois | Pro 20 $ par mois, ou 17 $ avec l'abonnement annuel |
| Haut de gamme individuel | Pro à 100, 200 ou 500 $ par mois | Max 100 $, Ultra 200 $ par mois |

Les prix sont en dollars américains, relevés le 8 décembre 2026 sur [la page de prix de Codex](https://learn.chatgpt.com/docs/pricing) et sur [celle de Claude](https://claude.com/pricing). Ils sont hors taxes côté Claude ; la page de Codex ne précise pas les taxes. Les cartes Free et Go de Codex ne citent que l'application de bureau. Le détail des formules Claude, sièges d'équipe compris, est dans l'article sur le [prix de Claude Code](/fr/resources/articles/claude-code-prix).

Les prix se ressemblent et ne départagent rien. Les fichiers, eux, diffèrent : instructions, skills et sandbox n'ont ni les mêmes noms ni les mêmes réglages par défaut. Tant que personne ne les aligne, deux agents dans un même dépôt suivent deux jeux de règles.

Première question : qui fait quoi.

## Quel modèle pour quelle tâche dans mon équipe ?

Je répartis par modèle, pas par outil : ce réglage ne dit pas quel outil lance quel modèle.

Mon dernier partage publié date du 28 mai 2026. Il comparait Claude Opus 4.7 et Codex avec GPT-5.5. Opus servait à clarifier une intention ou à [éprouver un plan](/fr/resources/articles/claude-code-mode-plan), Codex à exécuter une tâche longue sur plusieurs fichiers. Je concluais, en substance : pas de religion du modèle, du routage. L'article s'appuyait sur DeepSWE, un benchmark de modèles en environnement standardisé, qui ne mettait pas Codex CLI face à Claude Code.

Ma répartition la plus récente date de fin novembre 2026, par modèle et par rôle, et je travaille vraiment comme ça tous les jours.

L'orchestrateur, l'agent qui découpe le travail et lance des sous-agents, tourne sur Opus 5.5. Les sous-agents du front, c'est-à-dire des écrans, sont aussi sur Opus 5.5, à mon avis très bon pour le front. Ceux du back-end sont sur Sol 6.2, un modèle d'OpenAI, à mon avis meilleur pour le back-end. Toutes les 10 pull requests, un sous-agent sur Fable, un autre modèle d'Anthropic, juge la direction, pour ne pas trop dépenser sur Opus. Statut publié fin novembre : en test depuis environ deux semaines, résultat pas encore connu. L'article sur mon [orchestrateur IA](/fr/resources/articles/orchestrateur-ia-agents) détaille ce réglage.

Une limite vaut pour les deux outils. Opus est mon choix pour le front, et le front demeure le point faible des agents de code. D'après mon expérience, les nouveaux composants et les nouvelles pages se passent mal la plupart du temps. Le back-end et les itérations de performance se passent très bien, parce que le modèle peut mesurer son résultat.

Cette répartition va avec deux abonnements par personne. Reste à justifier la facture.

## Pourquoi payer deux abonnements à 200 € par mois ?

Ma réponse est la vitesse. Chaque personne de l'équipe a un abonnement Claude Code et un abonnement Codex, à 200 € par mois et par abonnement, plus Antigravity, un troisième agent de code. Mon équipe prend l'offre haut de gamme à chaque fois. Ma phrase exacte : « ça permet d'avancer très très vite ».

Chez The Vibe Company, une vingtaine à une trentaine d'agents tournent presque 24 heures sur 24, avec deux outils maison, Armada et OpenBoard. Mon guide du [vibe coding](/fr/resources/articles/vibe-coding) donne ce chiffre.

Armada, outil open source sous licence MIT, en donne une preuve publique. Sa CLI lance un agent de code dans une sandbox, choisi à chaque lancement avec l'option `--agent claude|codex|opencode|antigravity` : une tâche peut partir chez Claude Code, la suivante chez Codex.

Chez Anthropic, Claude et Claude Code puisent dans une même enveloppe d'usage. Chez OpenAI, ChatGPT Work et Codex partagent prix, crédits et limites d'usage. Déduction tirée des deux pages : deux abonnements, deux enveloppes distinctes.

Pour une équipe qui découvre les agents, le pilote sur un seul outil conseillé par ChatGPT et Perplexity reste un bon départ. Si vous gardez les deux, la question devient pratique : deux agents, un dépôt.

## Un seul dépôt peut-il servir aux deux agents ?

Oui, si vous alignez deux choses : le fichier d'instructions et les skills.

**Le fichier d'instructions.** `AGENTS.md` donne à l'agent les conventions du projet, par exemple la commande à lancer avant d'ouvrir une pull request. D'après [la documentation de Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md), Codex lit les fichiers `AGENTS.md` avant tout travail, de la racine du projet jusqu'au dossier courant.

Claude Code a son propre fichier, `CLAUDE.md`. Il lit aussi `AGENTS.md` directement, à partir de la version 2.1.277, précise [sa documentation](https://code.claude.com/docs/en/memory). Une condition s'applique : aucun `CLAUDE.md` ni `CLAUDE.local.md` dans le dossier de travail ou au-dessus.

Le piège est là. Si votre dépôt contient les deux fichiers, Claude Code ne lit par défaut que `CLAUDE.md`. Codex, lui, lit `AGENTS.md`. Vos deux agents suivent alors deux règlements, et personne ne l'a décidé.

La doc de Claude Code donne la parade. Gardez `AGENTS.md` comme fichier unique et importez-le depuis `CLAUDE.md`, avec les consignes propres à Claude sous la ligne d'import :

```markdown
@AGENTS.md

## Claude Code

Use plan mode for changes under `src/billing/`.
```

Autre voie : le réglage « Project instructions », sur la valeur `claude-md-and-agents-md`. Claude Code lit alors les deux fichiers ensemble. Un écart subsiste. Claude Code ne lit pas `AGENTS.override.md`, que Codex cherche avant `AGENTS.md` dans chaque dossier.

**Les skills.** Chaque skill tient dans un dossier, autour d'un fichier `SKILL.md`. Codex et Claude Code suivent le même standard ouvert, Agent Skills. Les dossiers diffèrent. Codex parcourt `.agents/skills`, selon [la doc de Codex sur les skills](https://learn.chatgpt.com/docs/build-skills). Pour Claude Code, un skill de projet se range dans `.claude/skills/<skill-name>/SKILL.md`, selon [celle de Claude Code](https://code.claude.com/docs/en/skills).

Les deux docs acceptent qu'un dossier de skill soit un lien symbolique. En principe, vous pouvez écrire un skill une fois et l'exposer aux deux agents. C'est une déduction tirée des deux docs : testez-la sur votre dépôt.

Deux dossiers, ce sont deux endroits où un skill peut dériver. L'article sur la [gouvernance des skills](/fr/resources/articles/gouvernance-skills-claude-code) dit qui écrit, qui valide et qui retire. La sandbox demande le même alignement, car ses réglages par défaut diffèrent (voir le tableau). Le guide pour [déployer Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise) détaille les permissions, les réglages managés et le pilote.

## Qui est le meilleur entre Codex et Claude Code ?

Aucun des deux dans l'absolu. La réponse dépend de la tâche et de votre code.

Le test qui compte se fait sur vos dépôts. Prenez une tâche réelle. Donnez-la aux deux agents avec le même `AGENTS.md`. Comparez ce qui est prêt à être fusionné.

Ce test peut aussi conclure qu'un seul outil vous suffit.

## Quand un seul outil suffit-il ?

Dans trois situations, un seul abonnement suffit.

1. **Votre entreprise paie déjà ChatGPT Business.** Cette formule donne accès à ChatGPT et à Codex. Elle coûte 20 $ par utilisateur et par mois, facturée à l'année à partir de 2 utilisateurs, ou 25 $ au mois. Commencez par Codex, que vos développeurs ont déjà.
2. **Votre entreprise est déjà sur Claude Team ou Enterprise.** Le siège Team Standard coûte 20 $ par mois à l'année, ou 25 $ au mois, et il comprend Claude Code. Démarrez avec Claude Code, que vos développeurs ont déjà.
3. **Vous voulez une revue automatique des pull requests avec un abonnement individuel.** Chez Codex, la revue GitHub est en disponibilité générale, et la carte Plus à 20 $ cite la revue de code automatique. Chez Claude, Code Review sans workflow à écrire demande Team ou Enterprise ; sur Pro, Max ou Ultra, la revue passe par le workflow de l'action GitHub de Claude Code. Pour ce besoin, l'un ou l'autre suffit seul.

Si votre question porte sur l'assistant de chat pour tous les salariés, le comparatif [Claude ou ChatGPT pour toute l'entreprise](/fr/resources/articles/claude-vs-chatgpt-entreprise) y répond.

## FAQ

### Codex est-il inclus dans ChatGPT ?

Oui. D'après la page de prix de Codex, ChatGPT Work et Codex partagent prix, crédits et limites d'usage, et la formule ChatGPT comprend une enveloppe d'usage.

### Quel est l'équivalent de Claude Code chez OpenAI ?

Codex. Comme Claude Code, Codex s'utilise depuis le terminal, dans un IDE et dans le cloud. La CLI de Codex est open source, dans le dépôt openai/codex.

### Codex et Claude Code lisent-ils le même fichier d'instructions ?

Oui, sous condition. Codex lit `AGENTS.md`. Claude Code aussi, dès la version 2.1.277, si le dépôt n'a ni `CLAUDE.md` ni `CLAUDE.local.md` ; sinon, une ligne `@AGENTS.md` dans `CLAUDE.md` l'importe.

### Combien coûtent Codex et Claude Code par mois ?

Relevé le 8 décembre 2026, en dollars américains : de 0 à 500 $ par mois chez Codex, de 20 $ (17 $ à l'année) à 200 $ chez Claude Code, selon la formule détaillée dans le tableau. Les prix de Claude s'entendent hors taxes ; la page de Codex reste muette sur ce point.

### Claude Code est-il inclus dans l'abonnement Claude Pro ?

Oui. La page de prix d'Anthropic indique que Claude Code est inclus dans toutes les formules payantes, Pro compris, et pas dans l'offre gratuite.

## Faut-il vraiment payer les deux ?

Cela dépend de votre équipe et d'un test sur vos dépôts. The Vibe Company, [agence IA à Paris](/fr/agence-ia-paris), aide les PME et les ETI à choisir leurs premiers cas et forme leurs équipes sur leurs propres sujets. Les budgets de projet vont de 10 000 € à 300 000 ou 400 000 € selon le périmètre.

Si vous hésitez entre Codex, Claude Code ou les deux pour votre équipe, [réservez un échange avec moi](https://cal.com/stangirard/thevibecompany).
