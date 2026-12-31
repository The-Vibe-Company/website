---
title: "Vibe coding : c'est quoi ? Définition, outils et limites"
seoTitle: "Vibe coding : c'est quoi ? Définition, outils et limites"
seoDescription: "Vibe coding, c'est quoi ? La définition, le post de Karpathy de février 2025, ce qu'est un vibe coder, où ça marche, où ça casse et les règles à suivre."
slug: vibe-coding
translationKey: vibe-coding
language: fr
summary: "Ce qu'est le vibe coding, pourquoi il multiplie les bonnes comme les mauvaises pratiques, les zones où il marche et celles où il casse, six règles pour le pratiquer proprement et le cadre à poser en entreprise."
publishedAt: 2026-12-04
dateModified: 2026-12-31
complexity: beginner
topics: Vibe Coding, AI Adoption, Engineering
author: stan-girard
coverImage: /images/resources/vibe-coding/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company tient une jauge devant un ordinateur portable affichant du code, près d'une silhouette grise"
ogImage: /images/resources/vibe-coding/cover-mascotte.webp
---

Le vibe coding consiste à construire un logiciel en le décrivant à une IA qui écrit le code. Andrej Karpathy a introduit le terme en février 2025. C'est un multiplicateur : il amplifie ce que vous savez faire, bien ou mal. Il marche là où le résultat se mesure et casse là où rien ne le mesure.

Deux personnes ouvrent le même outil et n'obtiennent pas le même logiciel. Celle qui ignore l'architecture obtient quelque chose qui fonctionne, puis qui devient ingérable avec le temps.

Ce guide croise la définition de Simon Willison, le guide du Centre canadien pour la cybersécurité du 29 octobre 2026 et ma pratique depuis août 2025.

*Mis à jour le 31 décembre 2026.*

## Vibe coding : c'est quoi exactement ?

Le vibe coding est une façon de programmer où vous décrivez le besoin en langage courant et où un LLM génère le code. Un LLM (grand modèle de langage) est le type d'IA qui produit du texte, donc du code, à partir d'une consigne appelée prompt.

Au sens strict, un vibe coder décrit à l'IA ce qu'il veut obtenir et vérifie que ça marche sans relire le code.

Dans la boucle que décrit [Google Cloud](https://cloud.google.com/discover/what-is-vibe-coding?hl=fr), vous expliquez ce que vous voulez avec vos mots. L'IA écrit le code. Vous l'exécutez, vous signalez à l'IA ce qui ne va pas et vous testez chaque correction jusqu'à obtenir le résultat voulu. Pour moi, cette boucle ne marche que si le résultat se mesure.

Prenez un tableau de bord. Quand vous filtrez les tâches par personne, un test peut vérifier que les tâches affichées sont bien celles de la personne choisie.

Le terme vient d'Andrej Karpathy, cofondateur d'OpenAI et ancien responsable IA chez Tesla. Simon Willison [cite son message d'origine en entier](https://simonwillison.net/2025/Mar/19/vibe-coding/). Karpathy y décrit une façon de coder où il faut « forget that the code even exists », autrement dit oublier jusqu'à l'existence du code. Il accepte tout ce que l'outil propose. Il ne lit plus les diffs, ces écarts entre deux versions du code. Son bilan, en substance : pas trop mal pour des projets jetables du week-end. D'après [Wikipédia](https://fr.wikipedia.org/wiki/Vibe_coding), le dictionnaire Merriam-Webster a répertorié le mot dès le mois suivant.

Le 19 mars 2025, le chercheur en IA Simon Willison trace une limite. Pour lui, le vibe coding désigne le fait de construire un logiciel avec un LLM sans relire le code qu'il écrit. Dès que vous avez relu ce code, que vous l'avez testé à fond et que vous savez l'expliquer à quelqu'un d'autre, il parle de développement logiciel. Wikipédia formule le critère autrement : l'utilisateur accepte le code sans le comprendre pleinement.

Deux pratiques partagent un seul outil. Willison voyait déjà le mot s'appliquer à tout code écrit avec l'aide d'une IA. Ce guide garde ce sens large et sépare les deux pratiques par deux questions : qui relit, et qui mesure ?

## Pourquoi le vibe coding multiplie-t-il aussi les erreurs ?

L'outil amplifie la personne qui le tient, sans corriger ce qu'elle ignore : le vibe coding multiplie donc aussi ses erreurs. Ma façon de le dire : « le vibe coding, c'est un multiplicateur ». Mauvais, vous multipliez ce que vous faites mal. Bon, ce que vous faites bien. Beaucoup pensent que tout le monde atteint le même niveau avec lui. D'après mon expérience, la qualité produite varie beaucoup d'une personne à l'autre.

Depuis août 2025, je construis presque tous mes logiciels ainsi. J'avais commencé dès la sortie de Claude Code, quand la qualité produite n'était pas bonne.

La sécurité montre bien cet effet. Dans [une étude de l'éditeur Veracode](https://www.veracode.com/blog/spring-2026-genai-code-security/), mise à jour au printemps 2026, 45 % des tâches de génération introduisent une faille de sécurité connue. Seules 55 % aboutissent à un code sûr. Le périmètre compte. Le test porte sur 80 tâches de code dans 4 langages. Chaque fonction peut s'écrire de façon sûre ou non, et le prompt ne donne aucune consigne de sécurité. La syntaxe correcte dépasse 95 %. Le code tourne. Rien ne dit qu'il est sûr.

Le Centre canadien pour la cybersécurité, un organisme gouvernemental, élargit la liste dans [son guide du 29 octobre 2026](https://www.cyber.gc.ca/en/guidance/managing-security-risks-vibe-coding-itsm60043). D'après lui, une IA peut produire un code fragile ou gonflé. Elle peut livrer une application incapable de monter en charge. Elle peut aussi y laisser des failles ou des fuites de données.

Le ressenti trompe aussi. En 2025, [un essai contrôlé randomisé de METR](https://arxiv.org/abs/2507.09089) a suivi 16 développeurs open source expérimentés sur 246 tâches, avec les outils du début 2025. Après l'étude, ils estimaient que l'IA avait réduit leur temps de travail de 20 %. La mesure disait l'inverse : 19 % de temps en plus. METR a publié [une mise à jour le 24 février 2026](https://metr.org/blog/2026-02-24-uplift-update/). L'organisme y juge probable que les développeurs soient davantage accélérés début 2026. Ses nouvelles données, précise-t-il, n'en apportent qu'une preuve très faible. Ce chiffre est donc daté. Reste l'écart entre le ressenti et la mesure : une raison de mesurer.

## Où le vibe coding fonctionne-t-il, et où casse-t-il ?

D'après mon expérience, le vibe coding fonctionne très bien quand le modèle peut mesurer lui-même son résultat, et il casse sur le front, où le résultat se mesure mal. Le backend est la partie serveur d'une application : les données et les API. Le front, ce sont les écrans.

Le tableau résume cette expérience, la mienne et celle de mon équipe. Ce constat vaut pour mes projets, pas forcément pour les vôtres.

| Zone | Verdict | Pourquoi |
| --- | --- | --- |
| Backend | Fonctionne très bien | Le résultat se mesure, et le modèle peut le mesurer lui-même |
| Recherche et itérations de performance | Fonctionne très bien | Le résultat se mesure aussi |
| Parcours utilisateur testés par le modèle | Fonctionne bien | Le modèle teste lui-même les parcours utilisateur |
| Nouveaux composants et nouvelles pages du front | « catastrophique la majorité du temps » | Le résultat est difficile à mesurer et le goût n'y est pas encore |
| Mobile | Difficile au départ | Au départ, pas de serveurs MCP pour les simulateurs : validation humaine |

Un parcours utilisateur est la suite d'écrans et d'actions qu'une personne enchaîne pour accomplir une tâche. [MCP (Model Context Protocol)](/fr/resources/articles/mcp-definition-skills-webmcp) est un standard qui relie une IA à des outils, ici un simulateur de téléphone.

Sur mobile, mon équipe validait à la main au départ, faute de serveurs MCP pour les simulateurs : lancer plusieurs agents en parallèle était très difficile. Une fois ces serveurs sortis, le travail est devenu beaucoup plus simple. Cela a demandé du temps.

Un exemple, le mien : chez The Vibe Company, 20 à 30 agents environ tournent presque 24 heures sur 24. Mon équipe s'appuie sur deux outils maison, Armada et [OpenBoard](https://github.com/The-Vibe-Company/openboard), un tableau de messages et une file de tâches pour humains et agents. Chaque personne de l'équipe a un abonnement Claude Code Max et un abonnement Codex, chacun à 200 euros par mois, plus Antigravity. L'équipe va très vite ainsi, et j'ai décrit [ma méthode pour piloter une équipe d'agents](/fr/resources/articles/agentic-engineering-equipe-agents) étape par étape.

Dans ma pratique : pour le front, mon équipe a construit [All Eyes On Me](https://github.com/The-Vibe-Company/all-eyes-on-me), un projet public sur GitHub, présenté sur la page [AEOM](/fr/portfolio/aeom). Il cherche à améliorer ce que les LLM produisent sur les écrans. Il est en phase pré-alpha. Le sujet reste très difficile.

Pour les nouvelles pages, l'ordre du travail compte. Posez correctement l'interface initiale, et la suite se passe simplement et proprement.

## Quelles règles pour faire du vibe coding correctement ?

Les six règles qui suivent remettent de la mesure et de la relecture là où l'outil n'en impose pas. Chacune cite sa source : le guide canadien, Simon Willison ou ma pratique.

1. **Écrivez le besoin avant le premier prompt.** Le Centre canadien demande de définir objectifs et exigences avant de commencer. Quand la tâche demande de la planification, il conseille une série de prompts : chaque étape donne une occasion de tester et de valider. Sur mes projets, ce temps va dans le ticket, comme l'explique [mon retour sur le mode plan de Claude Code](/fr/resources/articles/claude-code-mode-plan).
2. **Posez l'interface de base et l'architecture avant les pages.** Sans architecture, vous obtenez quelque chose qui fonctionne et qui devient ingérable. D'après mon expérience, mieux vaut soigner d'abord l'interface initiale, les pages de compte par exemple. Les pages suivantes s'appuient dessus.
3. **Donnez au modèle un moyen de mesurer.** Dans ma pratique, le vibe coding marche quand le modèle teste lui-même son résultat, parcours utilisateur compris. Commencez par [des tests rapides sur la machine](/fr/resources/articles/software-factory-ia-tests-rapides) : un agent qui attend le lendemain pour savoir ce qu'il a cassé ne sert à rien.
4. **Réglez la relecture sur le risque.** Le texte canadien place les risques sur un spectre : plus le risque monte, plus il demande de revue, de tests et de validations. Pour les opérations importantes, coupez l'acceptation automatique. Appliquez aussi la règle d'or de Willison : ne rien committer que vous ne sauriez expliquer à quelqu'un d'autre. Et ne comptez pas sur le modèle pour se relire seul. En substance, écrit le Centre, l'auto-relecture d'un seul modèle est un contrôle faible.
5. **Isolez les agents.** Un agent est un logiciel d'IA qui agit dans son environnement pour atteindre un objectif. Le guide canadien recommande une sandbox, une zone contrôlée où le code tourne avec un accès restreint aux systèmes et aux données. Il recommande aussi de tester dans un environnement isolé avant de déployer. Mon équipe utilise [Armada](/fr/portfolio/armada), qui donne à chaque tâche de code sa propre machine.
6. **Mettez des tests de sécurité dans la CI.** La CI est la chaîne qui lance les tests automatiquement. Avant le déploiement, le Centre canadien demande des tests SAST et DAST, c'est-à-dire une analyse du code au repos, puis de l'application en marche. Il signale aussi les paquets inventés par l'IA, que des attaquants enregistrent pour y loger du code malveillant. Sa parade : interdire aux agents d'installer des paquets seuls et épingler les versions. Un exemple concret : [deux workflows d'agent de sécurité testés en CI/CD](/fr/resources/articles/agent-securite-ci).

Exemple de trame pour la règle 1, à adapter à votre projet. Le guide du Centre canadien pour la cybersécurité donne cet exemple illustratif de consigne, cité mot pour mot dans la trame :

```text
Objectif : Create a task dashboard for my team that shows completed and upcoming tasks. Include a graphic weekly timeline and filters for each team member and their projects.
```

Les autres lignes de la trame (hors périmètre, données, exigences, vérification) restent à préciser pour votre projet : cet exemple du guide ne les donne pas.

## Le vibe coding est-il utilisable en entreprise ?

Oui, à une condition. Le niveau de contrôle doit suivre le risque du code produit. C'est la position du Centre canadien pour la cybersécurité. Un prototype ou un outil interne sans données sensibles porte moins de risque qu'un outil qui gère l'authentification, des secrets ou des données personnelles.

Le guide fixe deux limites nettes. Évitez le vibe coding en présence d'informations sensibles. Évitez-le aussi quand une faille aurait des conséquences graves.

Reste la question de la relecture. Une personne peu expérimentée peut ne pas voir un défaut complexe dans du code généré. Un programmeur ou un relecteur qualifié doit donc vérifier, corriger et approuver ce code avant le déploiement. Prenons un exemple. Un chef de produit peut prototyper un outil interne sans données sensibles. Le composant qui gère l'authentification revient à quelqu'un qui sait le relire.

Côté gouvernance, le même texte demande des règles écrites et des utilisateurs formés, permissions comprises. Il demande aussi de ne saisir aucune information sensible dans un service d'IA non approuvé. Pour un outil comme Claude Code, le guide pour [déployer Claude Code en entreprise, des réglages managés au pilote](/fr/resources/articles/deployer-claude-code-entreprise) détaille ces réglages.

## FAQ

### Qui a inventé le terme vibe coding ?

Andrej Karpathy, cofondateur d'OpenAI et ancien responsable IA chez Tesla, a introduit le terme vibe coding dans un post publié sur X le 2 février 2025. Le dictionnaire Merriam-Webster l'a répertorié le mois suivant comme un nom « argotique et tendance ».

### Faut-il savoir coder pour faire du vibe coding ?

Non pour un prototype. D'après le Centre canadien pour la cybersécurité, le vibe coding permet à des personnes peu expérimentées en programmation de construire des projets. Le même guide précise qu'un code sûr, fiable et prêt pour la production exige encore une expertise technique.

### Quelle différence entre vibe coding et programmation assistée par IA ?

La relecture. Pour Simon Willison, le vibe coding consiste à construire un logiciel avec un LLM sans relire le code produit. Un code relu, testé à fond et que vous savez expliquer relève du développement logiciel, même si un LLM l'a écrit.

### Quels outils pour faire du vibe coding ?

Vous avez le choix entre trois familles d'outils. Un agent en ligne de commande modifie les fichiers du projet et lance des commandes. Dans l'éditeur, un assistant complète votre code. Un générateur en ligne crée toute l'application dans votre navigateur. Dans mon équipe, chacun utilise Claude Code Max, Codex et Antigravity.

### Le vibe coding est-il dangereux pour la sécurité ?

Le vibe coding est risqué quand personne ne relit ni ne teste le code. Dans l'étude de l'éditeur Veracode (80 tâches, 4 langages, prompts sans consigne de sécurité), 45 % des tâches introduisent une faille connue. Le Centre canadien pour la cybersécurité recommande des tests de sécurité SAST et DAST avant le déploiement.

### Une entreprise peut-elle se passer de développeur grâce au vibe coding ?

Pas sans programmeur compétent, d'après le Centre canadien pour la cybersécurité. Son guide du 29 octobre 2026 indique que les outils d'IA seuls ne peuvent pas maintenir une base de code fonctionnelle. Des programmeurs compétents doivent assurer une supervision continue.

## À qui confier une application quand le risque monte ?

En entreprise, le vibe coding tient quand quelqu'un mesure le résultat et relit ce qui porte un risque. The Vibe Company [conçoit et développe des applications IA sur mesure](/fr/developpement-application-ia-sur-mesure) pour les PME et les ETI. La livraison se fait par cycles courts avec de vraies revues de code. Les budgets vont de 10 000 € à 300 000 ou 400 000 € selon le périmètre.

Si vous hésitez sur ce que vous pouvez confier au vibe coding dans votre projet, [réservez un échange avec moi](https://cal.com/stangirard/thevibecompany).
