# Challenge de la veille du Data Hub (revue Opus, 30 décembre 2026)

## 1. Verdict

La v2 pose les bons principes : un script gratuit d'abord, un agent ensuite, une source officielle pour chaque chiffre. Mais elle ne tient pas sa promesse centrale. **Elle pouvait afficher « OK, 0 alerte, STOP » alors qu'un prix avait changé ou qu'une page n'avait pas été lue.** Le script et le registre ont donc été refaits (v3). La commande quotidienne et les codes de sortie ne changent pas.

| Mesure | v2 | v3 |
|---|---|---|
| Prix qui change vers un montant déjà présent sur la page (tarifs API d'Anthropic) | invisible dans 64 cas sur 84 | vu |
| Page vide, de maintenance ou anti-bot | souvent comptée « ok » | refusée, code de sortie 2 |
| Alertes issues des flux sur 30 jours réels | au moins 261 | 40 |
| Titres écartés par les filtres | perdus | lisibles chaque semaine |
| Coût mensuel estimé, même méthode de calcul | 15,24 $ (Sonnet 5.6) | 11,37 $ (Sonnet 5.6) |

## 2. Méthode

- Script v2 non modifié, exécuté hors ligne sur des pages simulées : un scénario pour chaque défaut supposé.
- Mêmes calculs sur les vraies pages, téléchargées le 30 décembre 2026.
- Rejeu des 30 derniers jours de flux et de journaux de versions, puis des 30 événements de [reviews/coverage.md](reviews/coverage.md). Deux flux ne remontent qu'à une semaine (Claude, GitHub) : leurs pages plus anciennes ont été ajoutées.
- Exécutions réelles de la v3. La machine de test a une adresse IP au Japon : utile pour tester la devise, mais les prix en euros d'OpenAI et de JetBrains n'ont pas pu être relus en direct. Ils viennent des relevés fournis, faits depuis la France.

## 3. Objections

Sauf mention contraire, chaque objection est corrigée dans la v3. Celles qui portent sur le script sont couvertes par un test.

### A. Des prix changent sans que la v2 le voie

| N° | Objection et preuve | Correction |
|---|---|---|
| A1 | **Les prix sont comparés sans leur offre.** Un prix qui passe à un montant déjà écrit ailleurs sur la page ne change pas la liste des montants. Cas invisibles sur les vraies pages : Qwen 50 sur 62, API Anthropic 64 sur 84, claude.com/pricing 49 sur 82, Z.ai 35 sur 61, MiniMax 23 sur 72 | Chaque ligne garde son contexte : `[Pro] > $20` |
| A2 | **Une dérive lente passe inaperçue.** +4 % par jour pendant 12 jours sur OpenRouter : +60 %, aucune alerte | L'écart est mesuré depuis le dernier prix signalé |
| A3 | Le prix du cache lu n'est pas comparé : multiplié par 5, aucune alerte | Entrée, sortie et cache lu sont suivis |
| A4 | Un prix qui passe de A à B, revient à A, puis repasse à B : le dernier changement est muet | L'alerte close est rouverte et comptée |
| A5 | Liste de prix coupée à 200 lignes : Qwen en a 453, Gemini 297. Le changement est vu mais pas montré | Plus de coupe |
| A6 | Les dates sont retirées des lignes de prix : une fin de promotion avancée ou repoussée est muette | Seules les lignes faites d'une date seule sont ignorées |
| A7 | Les retraits annoncés par OpenRouter (`expiration_date`) sont ignorés | Alerte dédiée |

### B. Une lecture ratée ressemble à une journée calme

| N° | Objection et preuve | Correction |
|---|---|---|
| B1 | **Des sources vides sont « ok » dans l'état fourni** : Eurostat (« Temporary service unavailability »), LiveBench sans date, Terminal-Bench et SWE-bench sans résultats, journal de l'API OpenAI réduit à son menu | Un extracteur par format. Des repères (noms d'offres ou de modèles) sont obligatoires sur toute page de texte en HTML |
| B2 | 90 prix remplacés par une page d'erreur avec un seul montant : la base est écrasée, puis tout est « ok » le lendemain | Lecture refusée sous la moitié des lignes habituelles |
| B3 | Une page anti-bot servie en HTTP 200, ou une page tarifaire qui renvoie à l'accueil, est « ok » | Code `BLOCKED`, repères, alerte de redirection dès la première lecture |
| B4 | **Rien à lire vaut « OK, 0 sur 0, STOP »** : état perdu, registre vide, faute de frappe dans `--source` | Code de sortie 1 |
| B5 | Un arrêt entre l'écriture de l'état et celle des alertes perd l'alerte. Un fichier d'alertes abîmé est vidé en silence | Un seul fichier, remplacé d'un bloc. Fichier abîmé : code 1, rien n'est effacé |
| B6 | Après un plantage, le rapport de la veille (« OK, STOP ») reste affiché | Le rapport passe à « EN COURS », puis à « FAILED » |
| B7 | Flux vide, organisation Hugging Face renommée, tendances vides : « ok ». Une lecture partielle de Hugging Face compte comme un succès | Codes `BLIND` et `INCOMPLETE`, sortie 2 |
| B8 | Une option mal écrite sort avec le code 2, qui signifie « partiel » | Code 1 |
| B9 | `--init` relancé absorbe les changements du jour sans rien dire | Refusé si un état existe, sauf pour une source nommée |
| B10 | L'inventaire mensuel n'est affiché que les tout premiers jours du mois, puis oublié | La tâche reste due jusqu'à `--done` |
| B11 | Aucune limite de durée ni de taille | 60 secondes et 15 Mo par réponse, dix minutes de lecture par exécution |
| B12 | Le journal de DeepSeek est lu avec le mauvais encodage : chaque date finit par des caractères parasites | Encodage déclaré par le serveur, sinon UTF-8 |

### C. Trop de fausses alertes

| N° | Objection et preuve | Correction |
|---|---|---|
| C1 | **Les flux déclenchent au moins 261 alertes en 30 jours, 27 jours sur 30.** Dont 112 pour le seul journal de Claude | Tri par catégorie : prix, offre, modèle, classement, étude. 40 alertes sur la même période |
| C2 | Les mots-clés sont cherchés n'importe où : « Scaling frontier safety at Minnesota hospitals » est une alerte prioritaire, car « frontier » contient « tier » | Mots entiers. Les témoignages de clients (« with GPT-6.3 », « using Claude Opus 5 ») vont dans la revue hebdomadaire |
| C3 | Un flux inchangé de 1 000 articles donne 1 000 alertes au 182e jour | Un article présent dans le flux n'est jamais oublié |
| C4 | **Google sert deux versions de sa page américaine au hasard**, aux mêmes prix. La v2 bascule 5 fois en 19 lectures : une fausse alerte prioritaire environ un jour sur quatre | La page est relue jusqu'à trois fois. Les deux versions sont gardées, une seule alerte |
| C5 | Un catalogue OpenRouter tronqué de 400 à 30 modèles donne 370 alertes et écrase l'état | Lecture refusée. Au-delà de 8 alertes par source, une seule est créée |
| C6 | Une baisse de 5 $ à 4 $ est affichée « +20 % » | Signe correct |
| C7 | Le même modèle est compté plusieurs fois : 134 variantes OpenRouter (`:batch`, `:tee`, `:free`), mentions « J'aime » de Hugging Face additionnées deux fois | Une entrée par modèle |
| C8 | La page de Perplexity cite des montants tirés d'articles qui changent chaque jour | Filtre `keep` sur les lignes de prix |

### D. Angles morts de couverture

| N° | Objection et preuve | Correction |
|---|---|---|
| D1 | **51 des 59 titres d'OpenAI sur 30 jours sont jetés sans trace** (170 sur 221 en 90 jours), dont « ChatGPT Plus for veterans and servicemembers », « GPT-6 and Intelligent UI for everyone » et « AI use is accelerating. So is the gap between companies. » | Tri élargi. Tout le reste est lu chaque semaine avec `--digest` |
| D2 | Rejeu des 30 événements de l'automne : la v3 en voyait 28. Manquaient Beam de Reflection AI (16 octobre) et le doublement des quotas de Codex (29 octobre) | Mots ajoutés (« welcome », « open model », « allowance », « API credits »), mesurés sur 90 jours : environ trois alertes de plus par mois. 30 sur 30 |
| D3 | Aucune page de retrait de modèles | 4 ajoutées : OpenAI, Anthropic, Google, Mistral AI |
| D4 | Offres et prix non suivis : Copilot Business et Enterprise, Kiro, API Mistral, notes de version de Z.ai | Ajoutés |
| D5 | Chiffres publiés sans source suivie : AI Factories européennes (4 chiffres), étoiles GitHub (4), HLE-Diamond | Ajoutés |
| D6 | Radar Hugging Face : 30 modèles par éditeur ne suffisent pas. `tencent/Hy4-flash` (628 mentions « J'aime », 43 jours) est déjà au-delà des 50 plus récents. Un modèle signalé dès 50 mentions n'est plus signalé quand il perce | 200 par éditeur. Suivi dans la revue hebdomadaire, puis alerte quand il perce |
| D7 | Études annuelles et changements de prix datés : rien ne les rappelle | 7 échéances, dont le nouveau prix du cache Gemini 4 le 12 janvier 2027 |
| D8 | INSEE suivi à la main | Flux officiel de l'INSEE |
| D9 | Adresses périmées ou redirigées dans le registre : xAI, Grok Build, Codex, Devin (ex-Windsurf), flux de Codex et de GitHub | Adresses finales, et `proof_url` pour la page à citer |
| D10 | **Un flux court perd des titres entre deux lectures, sans le dire.** GitHub n'en expose que 10 : avec une lecture par jour, 30 titres sur 200 sont perdus, sur trois jours chargés | Lecture page par page jusqu'à un titre connu. Sinon, alerte `feed_gap` |

### E. Devises et taxes

| N° | Objection et preuve | Correction |
|---|---|---|
| E1 | **La devise dépend de l'adresse IP, pas de l'adresse de la page.** Depuis le Japon, la v2 enregistre comme « ok » trois sources « France, euros » servies dans une autre devise | Lecture refusée (`GEO`). Pour Google, une adresse sert les euros depuis n'importe quel pays : `gemini.google/fr/subscriptions/?hl=fr` |
| E2 | L'alerte de devise a toujours le même identifiant : une fois close, elle ne revient jamais | Sortie 2 chaque jour jusqu'au retour de la bonne devise |
| E3 | JetBrains attendu en dollars, alors que les relevés français sont en euros | Euros attendus |
| E4 | **« TTC » est une déduction.** OpenAI et Google n'affichent aucune mention de taxe, ni en euros ni en dollars. Mistral AI, xAI, Anthropic, Moonshot AI (Kimi) et Kiro en affichent une | Règle « taxes non précisées par la source ». Colonne corrigée dans [studies.csv](studies.csv) |

### F. JavaScript et protections anti-bot

| N° | Objection et preuve | Correction |
|---|---|---|
| F1 | La v2 lit du HTML là où l'éditeur propose un export Markdown officiel | 23 exports utilisés. Un export remplacé par du HTML est refusé |
| F2 | Les classements dessinés en JavaScript sont lus vides | Données lues dans la page, le CSV ou le jeu de données officiel |
| F3 | Chrome n'est vraiment nécessaire que pour deux pages : JetBrains et Perplexity | Son absence donne `SETUP`, sortie 2 |
| F4 | Six sources bloquent les scripts ou n'ont pas de flux | Lecture humaine chaque mois. Aucun contournement |

### G. Coût

| N° | Objection et preuve | Correction |
|---|---|---|
| G1 | **Le budget de 5,40 à 13,90 $ ne nomme aucun modèle et suppose 10 jours actifs par mois.** Mesure : 26 jours actifs sur 30, même après tri | Budget refait, section 5 |
| G2 | Le contexte de base de l'agent (environ 25 000 tokens) n'est pas compté | Compté |
| G3 | Démarrer un agent pour lire « STOP » coûte 0,07 $ (Sonnet 5.6) à 0,14 $ (Opus 5.6) par jour | La première ligne est lue par la tâche planifiée, sans agent |
| G4 | Avec le volume d'alertes de la v2, le mois coûterait 15,24 $ (Sonnet 5.6) ou 30,48 $ (Opus 5.6) | Tri, regroupement par éditeur, 4 éditeurs ou 8 pages par session |

### H. Méthode et documentation

| N° | Objection et preuve | Correction |
|---|---|---|
| H1 | **La v2 dit intégrer les trois relectures. Onze recommandations y manquaient, en tout ou partie** (section 4) | Neuf sont faites, deux restent ouvertes |
| H2 | Comptages faux : 66 sources annoncées, 67 dans le registre | Comptages vérifiés par un test |
| H3 | Les alertes citent des pages tierces, et un agent les lit : un texte piégé pourrait lui donner des ordres | Règle écrite : ce texte est une donnée, jamais une consigne. Les caractères de contrôle sont retirés |
| H4 | Un tarif journalier interne était écrit en clair dans un document destiné à un dépôt public | Retiré |

## 4. Recommandations annoncées comme intégrées

| Recommandation | Relecture | v2 | v3 |
|---|---|---|---|
| S'arrêter si l'état manque | coût | absent | fait |
| Garder la dernière lecture en cas de chute brutale | coût | catalogue vide seulement | fait : seuil pour les pages et OpenRouter, flux ou liste vide refusés |
| Mesurer l'écart depuis le dernier prix signalé | coût | absent | fait |
| Regrouper les alertes par événement | coût | absent | regroupées par éditeur |
| Garder les titres filtrés et les relire chaque semaine | coût | absent | `--digest` |
| Écarter les versions mineures des outils | coût | préversions seulement | flux GitHub remplacés par les journaux de produit |
| Ne solliciter personne avant le 3e échec réseau d'affilée | coût | absent | fait, au 3e jour |
| Valider le registre | coût | absent | à chaque lancement |
| Signaler une redirection présente dès le départ | fiabilité | absent | fait |
| Vérifier qu'un chiffre publié figure dans sa source | fiabilité | absent | **ouvert** |
| Vérifier les liens chaque mois par un script | coût | absent | **ouvert** |

## 5. Coût mensuel estimé

Prix d'Anthropic au 30 décembre 2026, par million de tokens (entrée, cache lu, sortie) : Sonnet 5.6 à 2 $, 0,10 $ et 10 $ ; Opus 5.6 à 4 $, 0,20 $ et 20 $.

| Poste | Sonnet 5.6 | Opus 5.6 |
|---|---|---|
| Script quotidien | 0 $ | 0 $ |
| Vérifications quotidiennes (26 jours, 80 groupes d'alertes) | 8,11 $ | 16,22 $ |
| Revue hebdomadaire (4,3 fois) | 0,83 $ | 1,66 $ |
| Inventaire mensuel | 1,04 $ | 2,08 $ |
| Quatre lots de corrections en PR brouillon | 1,39 $ | 2,78 $ |
| OpenSEO | 0 crédit | 0 crédit |
| **Total** | **11,37 $** | **22,73 $** |
| Mois calme : 20 jours, 50 groupes, 1 page par groupe | 7,62 $ | 15,23 $ |
| Limite atteinte tous les jours : 30 jours, 120 groupes, 2 pages par groupe | 14,93 $ | 29,87 $ |

**Hypothèses.**
- Mesuré : 99 alertes en 30 jours, soit 70 groupes (un éditeur, un jour) sur 26 jours. Dix groupes sont ajoutés pour les pages de prix et les classements, dont l'historique n'est pas public.
- Mesuré : une page de prix pèse 5 400 tokens en moyenne. Calcul fait avec 6 000, et deux pages par groupe.
- Supposé : 25 000 tokens de contexte de base ; 4 appels et 1 000 tokens écrits par session, plus 4 appels et 1 700 tokens écrits par groupe.
- Chaque texte lu entre une fois en cache (1,25 fois le prix d'entrée), puis est relu au prix du cache.
- Hors budget : machine, relecture humaine, prévisualisations du site.

**Lecture.** La cible de 15 $ tient avec Sonnet 5.6, même si la limite de session est atteinte tous les jours : c'est elle qui fixe le plafond. Elle ne tient pas avec Opus 5.6, même avec deux sessions par semaine au lieu d'une par jour (22,29 $). Ces montants sont à remplacer par la facture réelle après deux semaines.

## 6. Ce qui reste ouvert

**À trancher par Stan**
1. Le modèle de l'agent. Sonnet 5.6 est recommandé.
2. La mention des taxes sur les prix en euros d'OpenAI et de Google.

**Avant la première exécution**
3. Machine avec une adresse IP française et Google Chrome. Depuis un autre pays, quatre sources restent en échec : trois d'OpenAI et JetBrains.
4. L'état de la v2 n'est pas repris : lancer `--init` une fois, puis faire l'inventaire complet.
5. Une tâche planifiée arrêtée ne peut pas prévenir qu'elle est arrêtée. Il faut une surveillance externe de la date de `latest.md`.

**Limites connues**
6. Un quota ou une offre sans prix n'est vu que par les journaux de versions, les actualités et l'inventaire mensuel.
7. Le contrôle de devise vérifie que la devise attendue est présente, pas qu'elle est seule : Grok Build affiche aussi des roupies, la page de l'API Mistral aussi des euros.
8. Quand deux versions d'une page sont servies en parallèle, la première alerte donne les deux prix. Celle qui reste n'est confirmée qu'à la onzième lecture, soit onze jours, ou onze semaines pour une page hebdomadaire.
9. Une page refondue à moins de la moitié de ses lignes reste en échec jusqu'à `--init --source ID`, après vérification humaine.
10. Le prix des longs contextes sur OpenRouter n'est pas comparé. Il l'est sur les pages officielles.
11. Six sources restent manuelles, dont la liste SecNumCloud de l'ANSSI, Gartner et l'OCDE.
12. Le rejeu des 30 événements s'appuie en partie sur l'état actuel d'OpenRouter, de Hugging Face et des pages de prix, faute d'historique public.

**À faire ensuite**
13. Un script qui vérifie que chaque chiffre publié figure dans sa source. Un premier essai retrouve 215 chiffres sur 287, mais presque tous les autres sont de fausses alertes (chiffres calculés, formats, pages en JavaScript). Il n'est donc pas livré.
14. Un script mensuel de contrôle des liens. Au 30 décembre 2026 : 109 adresses citées, aucune morte, 6 refusent les scripts.
15. Les tests Python ne sont pas lancés par la CI du dépôt.
16. Correctifs de données : ils sont dans une autre PR (#483). Les fichiers proposés avec la v2 ne sont pas à reprendre tels quels : ils écrivent « TTC », et `sourceUrl` au lieu de `url`.

## 7. Contrôles de la v3

- 138 tests hors ligne. Toute connexion réelle fait échouer le test.
- 103 défauts remis un par un dans le script ou le registre, dont ceux de la v2 : les tests échouent à chaque fois.
- Première relecture indépendante de la v3 : 18 défauts, dont 2 graves (titres de flux perdus entre deux lectures, journal de versions réduit à sa première ligne). Tous corrigés, ce que la seconde relecture confirme.
- Seconde relecture : 7 défauts, aucun grave. Tous corrigés, avec un test chacun. Ces sept corrections n'ont pas eu de troisième relecture.
- Exécution réelle depuis le Japon : 68 sources lues sur 72, code de sortie 2. Les quatre échecs sont ceux du point 3.
- Deuxième exécution, le même jour : aucune nouvelle alerte. Lors d'un essai précédent, une seule : la seconde version de la page Google (C4).
- Durée : 10 à 15 secondes, une trentaine quand la machine est occupée.

## 8. Pièces jointes et retraits

[gap-audit.md](gap-audit.md) et les trois relectures ([coût](reviews/cost-ops.md), [couverture](reviews/coverage.md), [fiabilité](reviews/reliability.md)) décrivent la v1 et la v2. Elles sont conservées comme historique, avec ces seules retouches :
- fournisseur d'accès, chemins internes, nom d'un agent interne et citations d'une demande interne retirés, car le dépôt est public ;
- quelques tournures adaptées aux règles de rédaction du site ;
- une mention « TTC » remplacée par « taxes non précisées par la source ».

[studies.csv](studies.csv) et [rejected.md](rejected.md) sont à jour pour la v3 : colonne des taxes alignée sur ce que les sources écrivent, et solutions retenues pour chaque source bloquée.

Les correctifs de données proposés, les états d'exécution et les copies de pages ne sont pas versionnés.
