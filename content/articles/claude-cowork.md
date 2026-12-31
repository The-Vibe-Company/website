---
title: "Claude Cowork : déléguer une tâche en entreprise sans dérive"
seoTitle: "Claude Cowork : déléguer une tâche en entreprise sans dérive"
seoDescription: "Claude Cowork en entreprise : préparez les accès, rédigez une consigne précise, validez le plan et relisez le résultat pour éviter qu'une tâche dérive."
slug: claude-cowork
translationKey: claude-cowork
language: fr
summary: "Une seule tâche de bureau, des accès donnés à Claude jusqu'à la relecture du résultat, pour confier du travail à Cowork sans perdre le contrôle."
publishedAt: 2026-12-31
complexity: beginner
topics: AI Agents, Claude, Productivity
author: stan-girard
coverImage: /images/resources/claude-cowork/cover.webp
coverAlt: "Dossier de documents relié par deux étapes de contrôle à une synthèse examinée à la loupe"
ogImage: /images/resources/claude-cowork/cover.webp
---

Pour confier une synthèse à Claude Cowork, donnez-lui accès aux copies des comptes rendus et précisez qui lira le document. Demandez à voir le plan avant toute modification. Sinon, Claude peut commencer aussitôt. Avant tout envoi, faites relire la synthèse à quelqu'un qui a les notes sous les yeux.

*Mis à jour le 31 décembre 2026.*

Supposons que vous prépariez une réunion interne sur les retours clients. Des comptes rendus se contredisent. C'est justement ce qui vous intéresse. Vous aimeriez pouvoir ouvrir les passages en pleine réunion et demander à l'équipe ce qui expliquerait l'écart.

## Quelle tâche confier à Claude Cowork en entreprise ?

Claude Cowork peut mener un travail de bureau en plusieurs étapes sans que vous ayez à ouvrir un terminal. Pour commencer, choisissez un résultat facile à vérifier, comme une synthèse dont chaque constat renvoie au compte rendu d'origine.

Dans le chat, vous pourriez discuter de la façon de regrouper les remarques. Avec [Cowork](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork), confiez aussi à Claude la lecture des notes et la création du document. La session permet ensuite de le prévisualiser et de le télécharger.

Pour [choisir un agent IA pour votre entreprise](/fr/resources/articles/agent-ia-entreprise), imaginez la scène en réunion. Un collègue vous demande d'où vient une remarque. Pouvez-vous retrouver le passage sans rouvrir tous les comptes rendus ? Si la réponse tient au nom du fichier et à quelques lignes de contexte, exigez ces précisions dans la consigne.

Pour [préparer la mise en production de vos agents IA](/fr/agents-ia-production), précisez qui peut diffuser le document. Ici, Claude s'arrête au brouillon. La personne qui le relit décide ensuite de l'envoyer ou de le reprendre.

## Quels accès donner à Claude avant de commencer ?

Réservez un dossier à la réunion. Placez-y les copies utiles, sans données sensibles, et conservez ailleurs une sauvegarde des originaux.

Claude peut modifier les fichiers locaux qu'il lit, voire les supprimer définitivement. Les [consignes de sécurité d'Anthropic](https://support.claude.com/en/articles/13364135-use-claude-cowork-safely) distinguent l'accès direct aux fichiers et la prise en main de l'ordinateur. Dans une session cloud, le premier se limite aux dossiers connectés. La prise en main peut aller au-delà. Pour la synthèse, évitez de l'autoriser.

Le guide d'installation explique [ce que permet Claude Desktop sur votre ordinateur](/fr/resources/articles/claude-desktop). Sous Windows ou macOS, laissez l'application ouverte et connectée tant que Claude a besoin des copies locales. Vérifiez où se déroule la session. Si la session se déroule dans le cloud, Anthropic traite sur ses serveurs les fichiers que Claude ouvre, y compris les copies locales.

Le dossier contient les bonnes notes. Reste à décider si vos conversations précédentes doivent aussi entrer en jeu. Dans le cloud, Cowork partage sa mémoire avec le chat, dans les deux sens.

Pour cette synthèse, vous pouvez désactiver Memory dans le menu + avant le premier message. Après, le choix est définitif pour cette tâche.

Passez aussi en revue, dans ce menu, les connecteurs, qui relient Claude à vos applications. Écartez celui de la messagerie. Si votre équipe envisage d'ajouter des extensions, elle peut s'appuyer sur [la définition du Model Context Protocol (MCP)](/fr/resources/articles/mcp-definition-skills-webmcp) pour en discuter avec les développeurs.

## Que doit contenir la consigne pour la réunion ?

Donnez à Claude le nom du document à créer, son destinataire et la liste des fichiers à lire. Réservez une phrase aux contradictions, pour que l'équipe puisse en débattre.

Stan Girard insiste sur le soin à apporter aux consignes des agents en général.

« Aujourd'hui, si tu veux donner des tâches aux agents, il faut prendre le temps. C'est bien beau d'écrire 50 000 tickets, mais si tu n'expliques pas exactement ce que tu as envie… »

Sélectionnez Cowork dans la zone de saisie, si ce choix apparaît. Les options Chat et Cowork ont disparu ? Vous pouvez alors lancer la tâche dans n'importe quelle conversation.

**Exemple de consigne à adapter**

> Prépare une synthèse des retours clients pour l'équipe qui participera à la réunion interne. Lis uniquement les copies des comptes rendus dans le dossier Retours. Laisse les fichiers sources intacts.
>
> Présente ton plan avant toute création ou modification de fichier. Attends mon accord.
>
> Après validation, crée le document Synthèse dans le dossier Retours. Regroupe les remarques par thème. Pour chaque constat, indique le nom du fichier et le passage qui le justifie. Si des comptes rendus se contredisent, présente les avis séparément avec leurs sources. Laisse la question ouverte pour la réunion.
>
> N'envoie rien à personne. Une personne relira le document avant toute diffusion.

D'après [Claude Academy](https://academy.claude.com/fr/tutorials/delegating-your-first-task-in-claude-cowork), si vous demandez le plan au préalable, Claude attend votre accord pour agir. Lisez les verbes du plan. Chercher à départager les avis en fouillant la messagerie dépasserait la demande. Faites retirer cette étape et vérifiez que le plan prévoit de citer les passages en désaccord avant de le valider.

## Quelles autorisations choisir pendant la tâche ?

Choisissez Manual pour décider vous-même des suites à donner aux demandes d'autorisation. Vous pouvez changer de mode en cours de tâche dans la zone de saisie.

Le tableau reprend les [modes décrits par Anthropic](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork). Si vous utilisez la nouvelle interface, la zone de saisie propose Manual et Auto.

| Mode | Traitement des actions | Point de vigilance |
| --- | --- | --- |
| Manual | Claude attend votre réponse aux demandes d'autorisation. | Choisissez Allow pour accepter ou Deny pour refuser. |
| Auto | Un contrôle automatique peut laisser passer une action risquée. | Les outils de connecteurs réglés sur Always allow échappent au contrôle, sauf si le connecteur les signale comme destructeurs. |
| Skip | Claude agit sans pause ni contrôle automatique. | Les outils de connecteurs réglés sur Always ask restent soumis à votre accord. |

Si la messagerie doit rester connectée, ouvrez l'onglet Permissions du connecteur. Repérez l'outil d'envoi et choisissez Always ask si l'option apparaît. Anthropic la déploie progressivement. Sur Team et Enterprise, les réglages de l'organisation priment.

Ce choix concerne l'outil d'envoi. Claude pourrait encore lire les mêmes informations par un autre outil. Quand vous fixez [les règles d'autorisation des agents IA](/fr/resources/articles/agents-ia-formation-autorite), distinguez bien le droit de consulter les échanges du droit d'écrire en votre nom.

## À quels signes repérer une dérive et que vérifier à la fin ?

Repérez dans le suivi de la tâche les fichiers ou les sites que vous n'avez pas indiqués à Claude. Au moindre doute, arrêtez la tâche.

Stan Girard évoquait ce risque à propos des agents chargés de travaux de longue haleine. « Quand tu fais des longues tâches, des fois il drifte un petit peu. »

Pour cette synthèse, une recherche en ligne devrait vous alerter. Les réponses attendues viennent des comptes rendus. Vous pouvez aussi réorienter Claude en cours de route si les notes laissent un doute. Demandez-lui de le signaler pour la réunion.

À la relecture, ouvrez la synthèse à côté du dossier Retours. Choisissez un constat. Relisez le passage cité avec les phrases qui l'entourent. Une demande formulée sous condition a-t-elle gardé sa condition ? Si elle a disparu, rétablissez-la.

Repartez ensuite des notes. Prenez une réserve qui vous semble importante et cherchez où elle figure dans le brouillon. C'est une façon de repérer une omission qui passerait inaperçue si vous suiviez uniquement les références du texte. Corrigez le document avant de le diffuser.

## Quand programmer la synthèse ou l'étendre à d'autres équipes ?

Programmez la rédaction si les comptes rendus viennent d'un dossier bien identifié, sans données sensibles, et si quelqu'un peut vérifier chaque version. Gardez la main sur l'envoi.

Tapez `/schedule` dans la tâche ou ouvrez Scheduled dans la barre latérale. Ordinateur éteint, la tâche peut démarrer dans le cloud. Pour lire le dossier Retours sur votre poste, Claude aura quand même besoin de l'application ouverte et connectée.

Avant d'élargir l'accès, vérifiez les [réglages Team et Enterprise](https://support.claude.com/en/articles/13455879-use-claude-cowork-on-team-and-enterprise-plans). L'exécution dans le cloud a son propre interrupteur, Run Cowork in the cloud. Team l'active par défaut. Enterprise le désactive par défaut et permet de réserver Cowork à certaines équipes grâce aux groupes et aux rôles personnalisés.

Par défaut, les membres de ces organisations approuvent pour chaque tâche les outils des connecteurs qui peuvent écrire des données. Les tâches programmées font exception. Une autorisation permanente déjà enregistrée peut encore servir lors d'une exécution programmée.

Si vous devez aussi [sécuriser Claude Code pour vos développeurs en entreprise](/fr/resources/articles/deployer-claude-code-entreprise), examinez à part les droits dont ces derniers ont besoin. Pour préparer la réunion, l'accès aux copies suffit.

Avant la prochaine réunion, désignez la personne qui retrouvera dans les notes les avis divergents. Faute de relecteur, suspendez la tâche.

## FAQ

### C'est quoi Cowork dans Claude ?

Claude Cowork permet de confier à Claude un travail de bureau en plusieurs étapes sans utiliser de terminal. Décrivez le résultat voulu. Claude établit un plan et peut créer différents fichiers. Parmi les [documents possibles](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork) figurent des synthèses, des présentations PowerPoint et des classeurs Excel avec des formules.

### Combien coûte Claude Cowork ?

Claude Cowork fait partie des abonnements payants. Au 31 décembre 2026, [Anthropic](https://claude.com/pricing) affiche pour Pro 20 $ par mois en facturation mensuelle ou 17 $ par mois avec 200 $ payés d'avance pour l'année. Max revient à 100 $ par mois et Ultra à 200 $. Ces prix excluent les taxes applicables. Pour les développeurs, voir [le détail des prix de Claude Code](/fr/resources/articles/claude-code-prix).

### Claude Cowork est-il gratuit ?

Non, Claude Cowork nécessite un forfait Pro, Max, Ultra, Team ou Enterprise. Avec la [formule Free](https://claude.com/pricing), vous ne pouvez ni déléguer ni programmer de tâches. Sur Team et Enterprise, le propriétaire de l'organisation peut désactiver Cowork même si votre entreprise paie l'abonnement.

### Quelle est la différence entre Claude et Cowork ?

Dans le chat classique, vous guidez Claude au fil des échanges. Avec Claude Cowork, vous lui confiez une tâche dont il exécute les étapes. La [nouvelle interface](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork) réunit ces usages sur Pro, Max et Ultra. Sur Team et Enterprise, ce regroupement dépend du réglage Chat and Cowork unified.

### Claude Cowork fonctionne-t-il sous Windows ?

Oui, tous les forfaits payants donnent accès à Claude Cowork sous Windows via [Claude Desktop](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork). Gardez l'application ouverte et connectée pour travailler sur vos fichiers locaux. Si vous fermez votre ordinateur, une session cloud peut se poursuivre, mais Claude perd l'accès aux fichiers du poste.

[Échanger avec Stan Girard sur votre première tâche à déléguer](https://cal.com/stangirard/thevibecompany)
