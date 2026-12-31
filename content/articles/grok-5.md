---
title: "Grok 5 : bêta restreinte, ce qui est annoncé, ce qui manque"
seoTitle: "Grok 5 : bêta restreinte, ce qui est annoncé, ce qui manque"
seoDescription: "Grok 5 reste en bêta restreinte après l’annonce officielle de SpaceX du 31 décembre 2026. Accès, prix de l’API, score d’Artificial Analysis et date."
slug: grok-5
translationKey: grok-5
language: fr
summary: "SpaceX Super Intelligence a officiellement lancé la bêta de Grok 5. Qui peut l’essayer, combien coûte l’API et ce que mesure Artificial Analysis."
publishedAt: 2026-12-31
dateModified: 2026-12-31
complexity: beginner
topics: AI Models, AI News, xAI
author: stan-girard
coverImage: /images/resources/grok-5/cover.webp
coverAlt: "Capsule métallique derrière une plaque de verre, observée à la loupe"
ogImage: /images/resources/grok-5/cover.webp
---

Grok 5 reste en bêta restreinte. Après le premier message d’Elon Musk dans la nuit du 31 décembre 2026, SpaceX Super Intelligence, anciennement xAI, a officiellement annoncé le lancement le soir même. L’API a désormais un prix, mais aucune date d’ouverture à tous n’est fixée.

*Mis à jour le 31 décembre 2026.*

## Qu’a annoncé Elon Musk sur Grok 5 dans la nuit du 31 décembre ?

Elon Musk (@elonmusk) donne un nom au nouveau modèle, Grok 5, et annonce que les essais ont commencé. Son [message sur X](https://x.com/elonmusk/status/2138440381725319215) date du 31 décembre 2026 à 02:01, heure de Paris.

Voici le texte intégral du post : “The new Grok model is now exceeding all publicly released frontier models on some real-world Tesla/SpaceX engineering benchmarks and keeps getting better. Makes sense to call it Grok 5. We have opened up usage of Grok 5 beta to a select number of users for feedback on what rough edges still need to be addressed.”

La dernière phrase précise ce que Musk attend des utilisateurs qui ont déjà accès à la bêta. Il leur demande de repérer ce qui reste à corriger.

Le premier message de Musk ne précisait ni les critères de sélection ni la marche à suivre pour rejoindre le groupe. Aucune suite ne figurait dans ce fil lors du premier relevé.

### L’annonce officielle du soir

Le 31 décembre à 21:43, heure de Paris, le compte officiel @SpaceXSI a publié [son propre message sur Grok 5](https://x.com/SpaceXSI/status/2138737888007487986). L’entreprise affirme que Grok 5 dépasse tous les autres modèles de pointe sur des benchmarks d’ingénierie réels de SpaceX et Tesla. Elle cite aussi un score de 60 sur Artificial Analysis. D’après ce message, SpaceX entre ainsi dans le trio de tête des entreprises de « Super Intelligence ».

Le même jour, SpaceX a publié [une annonce sur son site](https://x.ai/news/grok-5), « Introducing Grok 5 ». SpaceX cherche des retours. Les volontaires peuvent demander un accès.

## Grok 5 est-il disponible pour le public ou dans l’API ?

Grok 5 n’est pas ouvert à tout le monde. La [documentation des modèles](https://docs.x.ai/docs/models) a changé le 31 décembre 2026. Elle indique maintenant l’identifiant API `grok-5-beta`. Pendant la bêta, l’accès à l’API est limité à des équipes d’entreprise sélectionnées.

Dans l’application, la [page de la bêta fermée](https://grok.com/grok-5-beta) permet de demander un accès. Selon [9to5Mac](https://9to5mac.com/2026/12/31/grok-5-beta-access/), les abonnés Ultra y ont déjà accès. Les autres doivent faire une demande. Il faut se connecter avec son compte Grok.

Supposons que vous souhaitiez confier le tri des demandes de remboursement à l’un de vos [agents IA en production](/fr/agents-ia-production). Pour essayer la bêta, votre développeur utilise cet identifiant dans l’API, l’interface par laquelle votre logiciel interroge le modèle.

Si votre équipe n’a pas accès à la bêta, la documentation conseille toujours Grok 4.7 pour le texte, le raisonnement et le code. C’est ce modèle que [The Defiant](https://thedefiant.io/frontier/ai/musk-says-grok-5-beta-is-open-to-a-select-group-of-users) décrivait comme le modèle phare de l’API après le premier message de Musk. Les [notes de version de l’API](https://docs.x.ai/developers/release-notes) ne mentionnent pas encore Grok 5. Leur dernière entrée date du 14 décembre 2026.

### Combien coûte Grok 5 ?

Pour les requêtes de moins de 256 000 tokens, la [fiche développeur de Grok 5](https://docs.grok.com/developers/models/grok-5-beta) affiche un tarif catalogue de 2 dollars par million de tokens en entrée et de 6 dollars en sortie. Pendant la bêta, SpaceX réduit ces prix de 50 %. Le million coûte ainsi 1 dollar en entrée et 3 dollars en sortie. Un token est un fragment de texte lu ou écrit.

Les longues requêtes coûtent plus. À partir de 256 000 tokens, ces tarifs doublent pour tous les tokens de la requête. La réduction s’applique aussi à ce palier. Le million coûte alors 2 dollars en entrée et 6 dollars en sortie.

## Que vaut l’affirmation de Musk sur les benchmarks Tesla et SpaceX ?

Elon Musk affirme que Grok 5 dépasse tous les modèles de pointe déjà publics sur certains tests d’ingénierie chez Tesla et SpaceX. Ces benchmarks comparent les modèles sur des tâches tirées de cas réels.

Dans ce premier message, Musk emploie « all » pour les modèles et « some » pour les tests. Il ne nomme ni les tests ni les concurrents. Il ne donne aucun score.

Depuis, SpaceX a décrit deux de ces tests. TeslaBench demande au modèle de travailler comme un ingénieur Tesla sur les logiciels embarqués des véhicules et d’Optimus. SpaceX affiche 85,3 % pour Grok 5 Beta en mode max, contre 82,7 % pour Claude Opus 5.6 en mode max. L’autre test, SpaceX GNC Eval, reprend des problèmes de navigation et de contrôle rencontrés par les ingénieurs de fusées réutilisables. Selon SpaceX, Grok 5 y obtient le meilleur score. L’entreprise l’a comparé à d’autres modèles de pointe.

Après le premier message de Musk, [Crypto Briefing](https://cryptobriefing.com/musk-grok-5-beta-select-users/) n’avait pas pu vérifier ces résultats de façon indépendante. Le média estime que ces tests internes pourraient en dire peu sur les performances du modèle dans des tâches plus courantes.

### Quel score Artificial Analysis donne-t-il à Grok 5 ?

Dans [son analyse du 31 décembre 2026](https://artificialanalysis.ai/articles/grok-5), Artificial Analysis attribue à Grok 5 un score de 60 sur son Intelligence Index, en modes high et max. Cet indice combine 9 évaluations. Artificial Analysis utilise sa version 5.1.1. C’est le score qu’annonce SpaceX.

Dans le [classement d’Artificial Analysis consulté le 31 décembre 2026](https://artificialanalysis.ai/leaderboards/models), trois autres modèles obtiennent un score supérieur : Claude Opus 5.6 (max) avec 65, Claude Fable 5.2 (max) avec 62 et GPT-6.3 Astra (max) avec 61. Gemini 4 Neon (xhigh) suit avec 59. Claude Sonnet 5.6 (max) a aussi 59.

Selon Artificial Analysis, Grok 5 gagne 25 points sur cet indice par rapport à Grok 4.7. L’image jointe au post de SpaceX montre aussi des résultats moins favorables au nouveau modèle. Sur HLE-Diamond, une épreuve de raisonnement, Grok 5 obtient 60,2 %, contre 75,9 % pour Claude Opus 5.6.

Pour votre agent, cherchez dans les [benchmarks des modèles IA](/fr/data/benchmarks-modeles-ia) une épreuve de tri de messages clients. Ces scores ne disent pas comment Grok 5 traitera les demandes de vos propres clients.

## Quelles informations sur Grok 5 manquent encore après l’annonce de SpaceX ?

SpaceX publie ses conditions d’accès. Les prix sont aussi connus. La date d’ouverture à tous manque encore.

| Ce qui est annoncé | Ce qui manque |
| --- | --- |
| SpaceX Super Intelligence lance officiellement Grok 5 en bêta le 31 décembre 2026 | Une date de sortie pour tous et de fin de la bêta |
| L’application permet de demander un accès à la bêta fermée | Les critères de sélection et le délai de réponse |
| L’API propose `grok-5-beta` à des équipes d’entreprise sélectionnées | Un accès à l’API pour tous les développeurs |
| L’API coûte 1 dollar en entrée et 3 dollars en sortie par million de tokens pendant la bêta, sous 256 000 tokens | Une entrée sur Grok 5 dans les notes de version de l’API |
| SpaceX affirme dominer ses tests d’ingénierie, dont TeslaBench | Une vérification indépendante de ces tests d’ingénierie |
| Artificial Analysis donne 60 à Grok 5 sur son Intelligence Index | Une fenêtre de contexte identique selon les sources : 576 000 tokens dans la documentation, 500 000 selon Artificial Analysis |

## Quand Grok 5 sortira-t-il pour tout le monde et où vérifier la date ?

SpaceX ne fixe aucune date d’ouverture de Grok 5 au grand public. La [page d’actualités de SpaceX Super Intelligence](https://x.ai/news) présente Grok 5 en tête depuis le 31 décembre 2026. Le modèle précédent était Grok 4.7. SpaceX l’avait annoncé le 21 septembre 2026.

En décembre, Musk avait déjà annoncé un calendrier pour Grok 4.8. Le [18 décembre 2026](https://x.com/elonmusk/status/2133743338071212488), il écrivait : “Grok 1.7T is in RL and releases next week as Grok 4.8.”

Le [24 décembre 2026](https://x.com/elonmusk/status/2136222634945790377), Musk annonçait un changement de modèle pour Grok 4.8 : “We decided to go with the 1.8T looped model for Grok 4.8, as it far outperformed the 1.7T unlooped.” Dans le même post, il précisait : “Will release at least a beta version of it shortly after Christmas.”

Le [29 décembre 2026](https://x.com/elonmusk/status/2137710054447194571), Musk répondait à Polymarket au sujet du prochain modèle Grok : “Just beta testing within SpaceX, Tesla and trusted partners”.

Le 31 décembre 2026, Musk a annoncé la bêta à 02:01, puis SpaceX Super Intelligence l’a lancée officiellement dans la soirée. À 21:59, Musk a répondu à Artificial Analysis : “The 1M context Grok 5 is cooking and will be released in a few days” ([réponse sur X](https://x.com/elonmusk/status/2138741860680306908)). Il parle de la version à un million de tokens. L’annonce de SpaceX indique que ce contexte long coûtera trois fois le prix standard après la bêta.

Vérifiez aussi la date des articles que vous trouvez en cherchant Grok 5. Le matin du 31 décembre, en France, les premiers résultats renvoyaient encore à novembre 2026 et indiquaient que le modèle n’était pas sorti. Depuis, Musk a annoncé la bêta, puis SpaceX l’a confirmée.

Si vous suivez le [calendrier des sorties de modèles IA](/fr/data/sorties-modeles-ia) pour situer Grok aux côtés de [GPT-6.3 Astra](/fr/resources/articles/gpt-6-3-astra), lisez bien à qui s’adresse chaque annonce. Pour Grok, la date d’ouverture au public reste à compléter.

## Que peut préparer une entreprise en attendant ?

Pour préparer un essai de Grok 5, choisissez des messages qui se ressemblent mais appellent des réponses différentes. Gardez ces exemples si vous évaluez aussi les assistants du comparatif [Claude ou ChatGPT en entreprise](/fr/resources/articles/claude-vs-chatgpt-entreprise).

Imaginez deux demandes presque identiques. Un client veut un remboursement. L’autre attend déjà le sien et veut savoir où en est son dossier. Indiquez à l’avance vers quel service l’agent devrait orienter chaque demande.

Si votre tableau reprend les [prix et benchmarks de Claude Opus 5.6](/fr/resources/articles/claude-opus-5-6), inscrivez pour Grok 5 le tarif réduit et le tarif catalogue. Dès que votre équipe aura accès à l’API, vous pourrez vérifier si le modèle distingue une relance d’une nouvelle demande.

Pour savoir quand Grok 5 sera disponible, consultez [l’annonce officielle de SpaceX](https://x.ai/news/grok-5), [la documentation des modèles](https://docs.x.ai/docs/models) et [les notes de version de l’API](https://docs.x.ai/developers/release-notes). Deux d’entre elles décrivent la bêta au 31 décembre 2026. Aucune de ces trois pages n’indique de date d’ouverture à tous.

## FAQ

### Grok 5 est-il sorti ?

Non, Grok 5 reste une bêta. SpaceX Super Intelligence a officiellement annoncé la bêta le 31 décembre 2026 au soir, après le premier message d’Elon Musk dans la nuit. L’accès à l’API reste limité. SpaceX choisit les équipes d’entreprise admises.

### Quelle est la date de sortie de Grok 5 ?

La date de sortie publique reste inconnue. Le 31 décembre 2026, Musk a d’abord annoncé la bêta à 02:01, heure de Paris, et SpaceX a publié son message officiel à 21:43. Musk parle de quelques jours pour la version à un million de tokens, sans préciser si elle sera ouverte à tous.

### Qui peut utiliser la bêta de Grok 5 ?

Elon Musk a d’abord ouvert la bêta à un groupe restreint d’utilisateurs. Vous pouvez désormais demander un accès sur la [page de la bêta fermée](https://grok.com/grok-5-beta). Selon 9to5Mac, les abonnés Ultra y ont accès. Pour l’API, SpaceX réserve Grok 5 à des équipes d’entreprise sélectionnées.

### Grok 5 est-il meilleur que les autres modèles ?

Grok 5 figure parmi les modèles les mieux placés par [Artificial Analysis le 31 décembre 2026](https://artificialanalysis.ai/leaderboards/models), avec un score de 60. Claude Opus 5.6, Claude Fable 5.2 et GPT-6.3 Astra obtiennent des scores supérieurs sur le même indice. Sur ses tests d’ingénierie, SpaceX revendique une avance.

### Quelle est la dernière version publique de Grok ?

Au 31 décembre 2026, la documentation recommande Grok 4.7 aux développeurs qui n’ont pas accès à la bêta de Grok 5. La page d’actualités a présenté Grok 4.7 le 21 septembre 2026, puis Grok 5 le 31 décembre 2026. Grok 5 apparaît dans le catalogue de l’API sous l’identifiant `grok-5-beta`.

[Parler de votre projet d’agent IA avec Stan Girard](https://cal.com/stangirard/thevibecompany)
