---
title: "Software factory IA : d'abord des tests en quelques minutes"
seoTitle: "Software factory IA : d'abord des tests en quelques minutes"
seoDescription: "Une software factory IA commence par des tests qui tournent en minutes. Sur ma machine, des tests d'intégration de nuit sont passés de 4h27 à 4 min 30."
slug: software-factory-ia-tests-rapides
translationKey: ai-software-factory-fast-tests
language: fr
summary: "Avant de multiplier les agents, rendez vos tests rapides sur la machine. Ce que des agents ont changé dans une CI de nuit, puis le cas d'une app mobile."
publishedAt: 2026-11-18
dateModified: 2026-12-24
complexity: intermediate
topics: Software Factory, AI Agents, Testing, Claude Code
author: stan-girard
coverImage: /images/resources/software-factory-ia-tests-rapides/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company tient un chronomètre près de cinq petits agents sous cloche, un vieux sablier relégué au fond"
ogImage: /images/resources/software-factory-ia-tests-rapides/cover-mascotte.webp
---

Une software factory IA, ou software factory agentique, est une chaîne de développement où des agents de code prennent des tickets, codent en parallèle et livrent, sous contrôle humain. Son prérequis : des tests rapides, lancés en local, sur la machine où l'agent travaille. Sans réponse en quelques minutes, les agents attendent.

*Mis à jour le 24 décembre 2026.*

Dès qu'il est question de software factory IA, tout le monde voit la même image : une flotte d'agents qui livrent pendant que l'équipe dort. Les pages qui définissent le terme parlent d'agents de code, de la place des humains et des contrôles à imposer aux agents. Alors vous commencez par compter les agents.

Mauvais point de départ. La première étape n'est pas le nombre d'agents, c'est la vitesse de vos tests. Des agents qui attendent le lendemain matin pour savoir s'ils ont cassé quelque chose ne servent à rien.

Je le dis aussi nettement à cause de ce que j'ai vu chez un client. Leur CI, la chaîne qui lance les tests automatiquement, tournait la nuit. Les tests d'intégration mettaient plus de quatre heures. Vous écrivez du code dans la journée, vous apprenez le lendemain s'il tient debout.

J'ai lancé des agents dessus pour essayer d'optimiser tout ça. Sur ma machine, ces tests d'intégration sont passés de 4h27 à 4 min 30. Relisez les unités. Des heures d'un côté, des minutes de l'autre.

Ce chiffre est mesuré sur ma machine. Je n'affirme rien ici sur la CI de nuit du client.

## Qu'ont changé les agents pour passer de 4h27 à 4 min 30 ?

Ils ont réduit des bases de données que personne n'avait envie de regarder, jusqu'à les faire tourner en local. Ensuite ils ont supprimé des démarrages inutiles de l'application et parallélisé les tests.

Au départ, il y a une CI qui n'était pas optimisée. Les tests d'intégration tournaient contre des bases de données hébergées. Il y en avait huit. L'application sert beaucoup de clients différents, alors chaque base représentait un parcours différent, un état différent de l'application. Chacune pesait entre 100 et 150 Go.

Pour lancer les tests sur un poste, il fallait d'abord y faire tenir ces bases. Elles tournaient sur Oracle, et l'édition gratuite d'Oracle, [Oracle Database Free](https://www.oracle.com/database/free/), tourne dans un conteneur Docker en local, avec une limite de 12 Go de données. Tout le problème était de passer sous cette limite.

Ces bases étaient trop grosses, donc personne ne les ouvrait. J'ai posé une seule question aux agents : comment réduire leur taille jusqu'à pouvoir les faire tourner en local ?

Ça a marché. La raison est toute bête : la majorité des données n'étaient pas nécessaires aux tests. Une base de 150 Go est parfois tombée à 4 Go. À ce poids, elle tourne sur Oracle en local.

D'autres optimisations ont suivi. Dans certains tests d'intégration, l'application démarrait 70 fois alors qu'une dizaine de fois suffisait. Puis est venue la parallélisation. Oracle permet de créer des copies à partir de la base existante, et ces copies se lancent très rapidement.

Ce travail de fouille, personne ne voulait s'y coller. Les agents l'ont fait. Le résultat tient en peu de mots : une boucle agentique très rapide, sur la machine. L'agent écrit, lance les tests, lit ce qui casse, corrige et recommence. Sans attendre personne.

## Pourquoi un agent a-t-il besoin de tests rapides en local ?

Parce qu'il lui faut la réponse tout de suite pour décider quoi faire ensuite. Un humain peut attendre demain matin, un agent non.

Une CI de nuit n'a rien d'absurde quand ce sont des humains qui codent. Ils vérifient le lendemain, regardent ce qui s'est passé, et reprennent. Le rythme de la chaîne colle à peu près à celui de la personne.

Un agent ne rentre pas chez lui le soir. Il termine sa modification et il attend le verdict. Si la réponse arrive demain, il s'arrête, ou il continue sans savoir.

Et il y a le volume. Là où un humain peut faire un ticket, un agent peut en faire quatre ou cinq, et vous pouvez avoir dix agents en permanence. À ce débit, vous êtes obligé d'avoir des tests rapides. Sinon les boucles de feedback deviennent très, très lentes, et tout ce que vos agents produisent s'entasse devant la même suite de tests. Le goulot, c'est elle.

Imaginez le lendemain matin d'une CI de nuit avec une équipe d'agents. Le travail de toute une journée arrive d'un bloc. Il faut commencer par retrouver quelle modification a fait tomber quel test.

Je parle de tous les tests. Les tests d'intégration, les tests end-to-end (ceux qui traversent l'application de bout en bout) et les autres : il faut les faire passer le plus rapidement possible. Sur la machine, là où l'agent travaille. Il faut aussi pouvoir en ajouter facilement.

Même raisonnement qu'avec [les skills Claude Code envoyés en prod au doigt mouillé](/fr/resources/articles/vos-skills-ia-en-prod-au-doigt-mouille) : il faut mesurer avant de diffuser. Pour un agent qui code, la mesure s'appelle une suite de tests, et elle ne lui sert que si elle répond pendant qu'il travaille. Cette règle vaut aussi pour [le vibe coding et ses limites](/fr/resources/articles/vibe-coding), et pour tous [les agents IA en production](/fr/agents-ia-production).

## Que se passe-t-il quand les agents testent eux-mêmes leur code ?

Chaque agent valide son travail avant de vous le rendre, et le goulot se déplace de la CI vers votre poste. Je l'ai vu sur [l'application mobile de Monka](/fr/case-studies/monka).

Là-bas, tout a été préparé pour se lancer en local : l'application entière, le backend, la configuration, et des environnements de test déjà pré-remplis. Tout ce dont un agent a besoin pour vérifier son travail se trouve déjà sur le poste.

Restait à tester pour de vrai, dans un simulateur. Des serveurs MCP s'en chargeaient, notamment [XcodeBuildMCP](https://github.com/getsentry/MobileBuildMCP) (devenu MobileBuildMCP, maintenu sous l'organisation getsentry sur GitHub), un serveur MCP qui donne aux agents des outils pour travailler sur des projets iOS et macOS. Ils pilotaient les simulateurs de façon identique et reproductible. Chaque agent testait directement dans l'app la fonctionnalité qu'il venait d'implémenter.

C'était la clé pour tester efficacement. Avec cinq agents qui tournent, chacun peut valider lui-même son travail avant de vous le rendre.

Vous avez une objection en tête, et c'est la bonne : le poste ne tiendra pas. Cinq simulateurs Xcode lancés en même temps, ça consomme à fond les ressources. Les tests end-to-end tirent dessus au même moment.

Il y a aussi un problème moins noble. Tous ces lancements de tests en local génèrent des artefacts, et tous les trois jours il fallait supprimer environ 100 Go de données. C'était pénible.

L'objection est juste. Elle montre où se trouve le plafond du poste, donc ce qu'il faut construire ensuite.

## Quelles sont les étapes d'une software factory IA, et quand ajouter des sandboxes ?

Il y en a trois : des tests en minutes sur le poste, des agents qui valident eux-mêmes leur travail, puis des sandboxes pilotées par un orchestrateur. Les sandboxes arrivent en dernier, quand votre software factory sait déjà se tester vite.

| Étape | Ce qui est en place | Ce que j'ai vu sur le terrain |
| --- | --- | --- |
| 1. Des tests en minutes sur le poste | Toute la suite se lance en local, intégration et end-to-end compris | Des tests d'intégration passés de 4h27 à 4 min 30 sur ma machine |
| 2. Des agents qui valident eux-mêmes | L'application, le backend, la configuration et des environnements pré-remplis tournent en local, des serveurs MCP pilotent les simulateurs | Chez Monka, cinq agents testent chacun leur fonctionnalité dans l'app, et il faut supprimer environ 100 Go d'artefacts tous les trois jours |
| 3. Des sandboxes éphémères et un orchestrateur | Un orchestrateur lance cinq ou six agents sur les tickets et merge si les tests passent | L'orchestrateur ne va pas plus vite que la suite de tests |

![Trois étapes d'une software factory IA : des tests en minutes sur le poste, des agents qui valident eux-mêmes, puis des sandboxes éphémères pilotées par un orchestrateur](/images/resources/software-factory-ia-tests-rapides/etapes-480.png "D'abord des tests rapides, ensuite des agents en parallèle, enfin des sandboxes.")

La suite logique du poste saturé, ce sont des environnements éphémères, ou des sandboxes. Après des séances de ménage de disque à répétition, un environnement qui disparaît une fois le travail fini, je vois très bien l'intérêt.

Surtout, ça permet de démultiplier. Un [orchestrateur IA](/fr/resources/articles/orchestrateur-ia-agents) lance cinq ou six agents sur les tickets et, à la fin, il merge si tout est bon. C'est le sujet de l'article sur [le harnais d'agents en entreprise](/fr/resources/articles/agent-harness-entreprise), qui couvre les boucles, les sandboxes et les skills. Pour le pilotage au quotidien d'une équipe d'agents, j'ai décrit [ma méthode d'agentic engineering](/fr/resources/articles/agentic-engineering-equipe-agents).

Seulement, l'ordre compte. « Si tout est bon », ça veut dire si les tests passent. Ce sont eux qui donnent le feu vert au merge. Installez des sandboxes devant une suite qui dure des heures et vous aurez multiplié l'attente.

Alors avant de compter vos agents, sortez un chronomètre. Lancez votre suite de tests complète sur un poste, intégration et end-to-end compris. Notez le temps. S'il se compte en heures, vous tenez votre premier chantier.

La flotte d'agents peut attendre un peu. Pour l'instant, c'est elle qui attend votre CI.

## FAQ

### Qu'est-ce qu'une software factory IA ?

C'est une chaîne de développement où des agents de code prennent des tickets, codent en parallèle et livrent. Les définitions courantes insistent sur les agents, la place des humains et les contrôles. J'y ajoute un prérequis : une suite de tests qui répond en minutes, sur la machine.

### Pourquoi une CI de nuit bloque-t-elle les agents ?

Un agent a besoin d'un feedback rapide pour décider quoi faire ensuite. Avec une CI de nuit, il s'arrête ou il continue sans savoir. Le lendemain, le travail de toute une journée arrive d'un bloc, et il faut retrouver quelle modification a fait tomber quel test.

### Un seul poste suffit-il pour faire tourner plusieurs agents ?

Jusqu'à un certain point. Chez Monka, cinq agents validaient chacun leur travail en local. Cinq simulateurs Xcode en même temps consomment à fond les ressources, et il fallait supprimer environ 100 Go d'artefacts tous les trois jours. C'est là que les sandboxes prennent le relais.

### Faut-il installer des sandboxes dès le départ ?

Non. Les sandboxes permettent à un orchestrateur de lancer cinq ou six agents et de merger si les tests passent. Devant une suite qui dure des heures, elles multiplient l'attente. Rendez d'abord vos tests rapides.

[Prenez rendez-vous](https://cal.com/stangirard/thevibecompany) si vous voulez que je regarde le temps de votre suite de tests avec vous.
