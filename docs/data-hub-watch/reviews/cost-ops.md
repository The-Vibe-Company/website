# Revue coût et exploitabilité de la veille Data Hub

> Document historique. Les règles en vigueur sont dans [METHODOLOGY.md](../METHODOLOGY.md) ; les retouches faites avant publication sont listées dans [REVIEW-opus.md](../REVIEW-opus.md), section 8.

30 décembre 2026. Angle unique : coût et facilité d'exécution par un agent pressé.

**Verdict.** Faire tourner un script déterministe avant l'agent est le bon choix, et la collecte elle-même est gratuite et rapide (9 à 20 secondes). En l'état, le protocole n'est pourtant pas exécutable sans ambiguïté dès le 1er janvier 2027. Le compteur d'alertes confond panne et journée calme, une relance efface les alertes non traitées, et les fréquences hebdomadaires et mensuelles du registre ne sont pas exécutées par le script. À corriger avant la première exécution planifiée.

Méthode : lecture de METHODOLOGY.md, du registre, du script, de `state/` et du rapport du 30/12. Quatre exécutions réseau complètes sur des copies isolées, plus des simulations hors ligne. Cette revue n'a pas modifié les fichiers d'origine. Pendant la revue, le `state/` et le rapport d'origine ont été réécrits par une autre exécution (17h39, heure de Paris), ce qui illustre l'absence de verrou.

## 1. Problèmes classés par gravité

### P0-1. Une panne totale ressemble à une journée sans nouveauté

- Lors d'un premier essai, une erreur locale de mon environnement de test a fait échouer toutes les requêtes. Le script a rendu le code **0**, écrit **0 alerte matérielle**, et OpenRouter, les 13 appels Hugging Face, les 7 flux et les 18 pages étaient en échec. Hugging Face affichait quand même `Status: ok`.
- Selon la section 3, si le script sort 0 alerte matérielle, l'agent journalise un run propre et s'arrête. Il déclarerait donc une journée propre alors que rien n'a été vérifié.
- Aucun retry, aucun backoff, pas de lecture de `Retry-After`. Le timeout est de 15 s par requête.
- Simulation : un HTTP 403 sur `openai_api_pricing` compte comme changement matériel et **écrase le dernier bon instantané** (96 lignes de prix passent à 0). À l'exécution suivante, le même 403 donne 0 alerte. Au retour en 200, une deuxième alerte matérielle apparaît. Les exceptions réseau, elles, conservent l'état précédent : deux types d'erreur ont deux comportements.
- Simulation : OpenRouter renvoyant `{"data": []}` avec un statut 200 efface les 491 modèles de l'état, avec 0 alerte. Les suppressions OpenRouter ne sont ni comptées ni affichées dans le Markdown.

**Proposition.** Statut global `OK`, `PARTIAL` ou `FAILED`, avec codes de sortie distincts. L'agent vérifie la couverture avant le nombre d'alertes. Conserver le dernier instantané valide sur toute erreur, tout statut différent de 200, tout 200 sans texte exploitable et toute chute brutale du nombre d'éléments. Réessayer une fois pendant le run après quelques secondes pour timeout, 429 et 5xx, en respectant `Retry-After` plafonné ; reporter le reste au lendemain. Ne pas réessayer immédiatement un 403. Alerter l'agent seulement à la première erreur d'une source et au 3e échec consécutif, puis grouper dans le bilan hebdomadaire. Agréger les erreurs par cause.

### P0-2. Les alertes sont perdues dès la relance du script

- L'état est enregistré avant même l'écriture du rapport, sans écriture atomique. Le rapport est nommé `YYYY-MM-DD`, en UTC, et écrase le précédent.
- Test réel : la première exécution a détecté 1 alerte (Google AI Subscriptions). La relance immédiate du script a écrit 0 alerte et remplacé le rapport. Si l'agent s'arrête entre la collecte et la vérification, l'alerte disparaît.
- Pas de verrou, pas d'options CLI (`--dry-run`, `--dataset`, `--source`, `--due`). Impossible de ne rejouer qu'une source défaillante.
- Démarrage sans état : 22 alertes matérielles Hugging Face, alors que RSS, OpenRouter et les pages initialisent silencieusement leur base. Le remplacement éventuel du box peut donc déclencher une vague de faux changements.

**Proposition.** File d'alertes persistante avec identifiant stable `hash(source, entité, avant, après)` et statut `pending`, `verified`, `rejected`, `proposed`, `merged`. Le script génère le rapport à partir de toutes les alertes encore ouvertes. L'agent acquitte chaque alerte à la fin. Un appel identique le même jour réutilise le résultat, sauf `--force`. Verrou par `flock`, écriture dans un fichier temporaire puis `os.replace`, sauvegarde quotidienne de l'état. Commande explicite `--init` qui pose une base sans alerter. Dates et noms de fichiers en Europe/Paris.

### P0-3. Une grande partie du calendrier annoncé n'est pas automatisée

- Registre : 44 entrées (4 API, 7 RSS, 33 pages). Le quotidien couvre 29 entrées. Les 11 contrôles hebdomadaires et les 4 mensuels ne sont jamais lancés par `daily_watch.py`, qui ne lit que `frequency: daily` pour les flux et les pages.
- Incohérence du registre : `anssi_secnumcloud` est classé sous le commentaire « Monthly Institutional / Sovereign / B2B Sources », avec `frequency: weekly`. Anthropic Ultra Help est hebdomadaire, alors que les autres pages de sous-paliers sont quotidiennes.
- Aucun script nommé pour le contrôle mensuel des liens ni pour la cohérence croisée hebdomadaire (« Run a scripted check »). Le `validate.py` cité en section 9 existe par jeu de données dans la plupart des dossiers locaux, sans commande unique.
- L'agent peut donc passer un lundi à refaire manuellement des lectures, ou les oublier.

**Proposition.** Un seul point d'entrée qui sélectionne ce qui est dû selon `last_success_at`, et un rapport qui indique lui-même les tâches du jour (quotidien, lundi, premier jour ouvré). Chaque source porte un extracteur adapté : prix, liste de modèles, classement, date de publication d'une étude. Les pages de benchmarks et d'études ne doivent pas être comparées uniquement sur des lignes de prix.

### P1-1. Les règles d'alerte produisent du bruit et ratent certains événements

- **RSS : chaque nouvel élément est une alerte matérielle.** Les 10 entrées Codex disponibles sont toutes des versions alpha (27 et 28 décembre). Du 17 au 29 décembre, les flux conservaient au moins 48 éléments datés, dont 9 le dimanche 27 décembre (8 alpha Codex). Ce chiffre est un minimum, car les flux GitHub ne gardent que 10 entrées. Un rejeu hors ligne cumulant plusieurs jours du 21 au 29 décembre a produit **30 alertes RSS**. Le budget suppose pourtant des journées calmes fréquentes et 1 à 3 alertes les jours actifs. Aucune semaine complète n'a été mesurée.
- Un ajout de flux après l'initialisation publie jusqu'à 15 anciens éléments comme nouveaux, car l'initialisation RSS est globale.
- La rétention RSS garde les 200 identifiants les plus grands par ordre alphabétique, pas les 200 plus récents : des éléments peuvent revenir et recréer des alertes.
- **OpenRouter : tout nouveau modèle et tout changement de prix >= 1 % alertent**, sur 491 modèles et 67 fournisseurs dans le catalogue téléchargé. Chaque champ, entrée et sortie, compte séparément. L'état étant mis à jour à chaque run, une dérive par petites étapes de moins de 1 % n'est jamais signalée.
- **Hugging Face : les sorties des organisations suivies ne comptent pas dans `material_alert_count` et n'apparaissent pas dans le Markdown.** Deux variantes NVIDIA figuraient comme nouvelles dans le JSON de mon test. Comme `hf_seen.json` n'enregistre que les breakouts, ces variantes restent marquées nouvelles. Le seuil d'alerte (500 likes, ou 200 de tendance, ou 50 000 téléchargements) diffère aussi du critère d'entrée (1 000 likes ou top 15), ce qui est acceptable si la seconde étape est une simple liste de surveillance.
- **Pages : le diff n'est que dans le JSON.** Le Markdown dit seulement quelle page a changé. L'agent pressé doit ouvrir le JSON ou la page entière. L'alerte Google observée concernait Genie 6 devenu Genie 7 dans une phrase contenant « Ultra », sans changement de prix. Une minute plus tard, la même page est revenue à Genie 6 et a créé une nouvelle alerte : c'est un contenu instable entre deux réponses.
- La documentation dit qu'une redirection vers un autre domaine est matérielle. Le code ne compte que les changements de `final_url`, mais réaffiche les 8 redirections connues chaque jour et la section 3 impose d'enquêter sur tout 301/308 vers un autre domaine. Un agent littéral rouvre 8 sites et leurs pages d'aide chaque matin.
- Google Gemini API renvoie du texte extrait vide et Kimi n'a aucune ligne de prix, en HTTP 200. Ces pages ne déclencheront pas de changement de prix, alors qu'elles sont comptées comme vérifiées. Il faut les classer une fois pour toutes plutôt que les laisser à l'agent.

**Proposition.** Voir les seuils et le rapport compact en section 3. Ajouter `accepted_final_url` et `reviewed_at` aux redirections vérifiées, puis pointer le registre vers l'URL finale. 11 des 39 appels suivent des redirections, soit 14 sauts : les URL finales réduiraient la collecte de 53 à 39 requêtes, soit 26 %.

### P1-2. Le budget en dollars n'est pas mesuré et omet les postes coûteux

- Aucun modèle, tarif par token, ni mesure réelle ne justifie les montants de la section 7.
- Le coût de lecture de base existe chaque matin : méthodologie 4 170 tokens + rapport Markdown 1 243 = **5 413 tokens**. Si l'agent ouvre aussi le script et le registre pour lever les doutes, le total atteint 13 419 tokens, hors contexte système et prompts de la routine.
- Sont absents : le travail de l'agent pour produire la PR brouillon, les builds et les previews FR/EN, la rédaction bilingue, les rendus navigateur, les lundis de retour de week-end et les jours où plus de 3 alertes arrivent.
- Avec 22 jours ouvrés, 4 ou 5 semaines et les bornes du tableau, le total va d'environ **6,30 $ à 24,70 $ par mois**, contre 8 à 18 $ annoncés, toujours hors livraison.
- La documentation estime environ 1 000 requêtes par mois. Mesure : 53 requêtes HTTP par jour, soit 1 166 pour 22 jours, déjà au-dessus de 1 000 sans les contrôles hebdomadaires et mensuels. Ces requêtes restent gratuites.
- Aucun plafond ni comportement en cas de dépassement.

**Proposition.** Plafonds opérationnels en actions, plus faciles à appliquer qu'un montant : 1 seul agent les jours normaux, 0 sous-agent, 0 crédit OpenSEO, 2 lectures par événement au maximum avant report (extrait différentiel puis source primaire, avec les pages de sous-paliers connues), 5 groupes d'événements traités par jour, le reste en file. Chiffrer ensuite le coût réel pendant 5 jours ouvrés (tokens d'entrée, de sortie, nombre d'appels) et fixer un budget mensuel. Si plafond atteint, conserver la file et avertir Stan une seule fois dans le bilan.

### P1-3. La livraison peut coûter plus cher que la veille

- La section 8 route toute modification vers une PR brouillon avec previews. Elle ne dit pas s'il faut une PR par alerte, par jour ou par semaine, ni quoi faire si la PR de la veille attend encore l'accord de Stan.
- Les patchs sont nommés `<slug>.patch.json`, sans date ni identifiant : un nouveau patch du même jeu peut écraser un patch en attente. Leurs `targetFiles` pointent vers des chemins absolus du box, alors que la source publiée est `content/data/<slug>/{fr,en}.json` dans le repo.

**Proposition.** Une seule branche et une seule PR brouillon cumulative ouverte, mise à jour au maximum une fois par jour si un changement majeur l'exige, sinon deux fois par semaine. Patchs datés, relatifs au repo, avec condition sur l'ancienne valeur. Ne jamais merger sans l'accord écrit de Stan.

### P1-4. Emplacements et sources de vérité ambigus

- `studies.csv` et `rejected.md` sont cités sans chemin. Il en existe des versions dans `methodology/`, à la racine du dossier de travail et dans chaque dossier `pages/<slug>/`.
- La section 1 désigne les copies du box comme source des données. Elle ne mentionne pas `content/data/`.
- Le tableau de la section 1 attribue une cadence à chaque jeu, le registre une autre à chaque source. Aucune règle ne dit laquelle gagne.

**Proposition.** Le repo est la source de vérité pour la méthodologie, le registre et les données publiées. Voir l'arborescence en section 5.

### P2. Autres écarts

- La documentation demande de consigner le code de sortie, l'heure de Paris et le statut de vérification. Le script écrit l'heure UTC et ne contient ni code de sortie ni statut de vérification. L'agent et le script écrivent dans le même fichier Markdown.
- « log a clean run » : le script l'a déjà écrit, l'agent peut le réécrire inutilement.
- Aucune procédure de rattrapage après un run manqué. Le lundi, le même run absorbe le week-end, mais rien ne le budgète.
- La tâche de revue indique un refresh mensuel le 1er ; la méthodologie dit le premier jour ouvré. Le 1er janvier 2027 est un vendredi férié. Aucun traitement des jours fériés n'est défini.
- Le script télécharge environ 12 Mo décompressés par exécution. Aucun ETag ni If-Modified-Since n'est envoyé, alors que 25 réponses portaient l'un de ces en-têtes. Le coût LLM est nul, donc c'est une optimisation secondaire.
- État : 113 436 octets aujourd'hui. Pas de politique de rétention des rapports. Le volume reste faible à court terme, mais le commit quotidien d'un état changeant polluerait l'historique Git.

## 2. Ce que ferait un agent pressé chaque matin

```text
[ ] 1. Lire METHODOLOGY.md                                  4 170 tokens
       FLOU : aucune checklist courte en tête, aucune indication des sections à ignorer.
[ ] 2. Décider quelles cadences s'appliquent aujourd'hui
       FLOU : jour ouvré ou férié ? 1er du mois ou premier jour ouvré ?
       Que faire si le run d'hier a manqué ? Lundi = quotidien + hebdomadaire, dans quel ordre ?
[ ] 3. Lancer python3 scripts/daily_watch.py
       FLOU : si un run a déjà eu lieu aujourd'hui, le relancer efface les alertes.
       Rien sur une absence de fichier, de dépendance ou d'état.
[ ] 4. Lire la sortie ou reports/YYYY-MM-DD.md
       FLOU : Markdown ou JSON ? Le script affiche le Markdown ; relire le fichier le duplique.
       Le code de sortie vaut toujours 0.
[ ] 5a. Si 0 alerte matérielle : journaliser un run propre et STOP
       FLOU : le script a déjà écrit le rapport. Que faire des erreurs ?
       Les 8 redirections répétées et les sorties HF d'organisations suivies sont-elles à traiter ?
[ ] 5b. Si >= 1 alerte : ouvrir chaque URL primaire alertée
       FLOU : pas de priorité, pas de regroupement, pas de plafond.
       OpenRouter et Hugging Face sont des sources de découverte : le rapport ne fournit pas
       l'URL primaire correspondante, ni la liste des fournisseurs « suivis ».
       Qu'est-ce qu'une page « JS-heavy » ? Quand utiliser webFetch ?
       Le diff des pages n'est pas dans le Markdown.
[ ] 6. Développer les sous-paliers et enquêter sur les redirections
       FLOU : faut-il refaire l'enquête pour les redirections déjà connues ?
       Les pages complémentaires (ex. openai_pro_tiers_help) sont seulement dans des notes libres.
[ ] 7. Vérifier la cohérence entre jeux
       FLOU : définition de « major », « frontier », « economical ».
       Quels fichiers ouvrir ? Les 18 fichiers FR/EN totalisent environ 268 500 tokens.
[ ] 8. Écrire patchs FR/EN, studies.csv, rejected.md, rapport du jour
       FLOU : quel fichier studies.csv ? Écraser ou compléter le rapport et le patch ?
       À partir de quelle erreur marquer NEEDS_BROWSER, et après combien de tentatives ?
[ ] 9. Préparer la correction pour une PR brouillon
       FLOU : immédiatement ou groupé ? Si une PR est déjà ouverte ?
[ ] 10. Lundi ou début de mois : passe supplémentaire
       FLOU : aucune commande, aucun seuil chiffré pour « top-10 shifts »,
       aucun moyen précisé pour les pages navigateur.
```

### Checklist proposée à placer en première page (`RUNBOOK.md`, moins de 600 tokens)

```text
1. Lancer bun run data:watch. Lire uniquement la sortie courte.
2. Si statut FAILED : ne rien conclure, noter l'incident, arrêter.
3. Si statut OK et 0 alerte ouverte et 0 tâche planifiée : arrêter sans réécrire de fichier.
4. Pour chaque groupe, par priorité :
   lire l'extrait avant/après inclus dans le rapport ;
   ouvrir l'URL primaire indiquée (et les URL liées listées dans le registre) ;
   appliquer le critère d'inclusion du jeu de données, joint au groupe.
5. Acquitter : proposé, rejeté (avec raison), reporté ou bloqué.
6. Après 5 groupes ou 10 lectures web : garder le reste pour le prochain run.
7. Ajouter les patchs à la PR brouillon cumulative selon le calendrier de livraison.
8. Traiter les tâches hebdomadaires ou mensuelles uniquement si le rapport les liste.
```

## 3. Mesures et réduction des lectures

### Exécution

| Exécution | Durée totale | Requêtes | Alertes | Code de sortie |
|---|---:|---:|---:|---:|
| État existant, instrumenté | 8,84 s | 39 appels, 53 requêtes HTTP | 1 | 0 |
| Relance immédiate, script sans instrumentation | 8,88 s | non comptées | 0 | 0 |
| État vide, instrumenté | 10,96 s | 39 appels, 53 requêtes HTTP | 22 | 0 |
| État existant, comptage au niveau adaptateur et sauvegarde des réponses | 19,63 s | 39 appels, 53 requêtes HTTP | 1 | 0 |

- 39 appels logiques = 1 OpenRouter + 13 Hugging Face + 7 RSS + 18 pages HTML. La méthodologie annonce environ 38. S'y ajoutent 14 redirections.
- CPU : environ 1 s. Pic mémoire : environ 57 Mo. L'essentiel est de l'attente réseau séquentielle. Dans le run de 19,63 s, les pages HTML prennent 17,47 s.
- Volume téléchargé : **12,0 Mo** décompressés (OpenRouter 1,0 Mo, RSS 1,42 Mo, HTML 9,55 Mo). Le flux OpenAI contient 1 492 entrées pour 15 utilisées. Une recompression gzip locale de ces contenus donne environ 1,8 Mo ; ce n'est pas une mesure du trafic réel, faute d'en-tête de taille sur la plupart des réponses.
- Projection mensuelle : 22 × 53 = 1 166 requêtes, plus environ 32 pour 4 lundis (8 pages hebdomadaires), 3 pages mensuelles et un contrôle des liens uniques. Les 9 fichiers `studies.csv` contiennent 371 lignes et **116 URL uniques**, contre environ 250 contrôles annoncés.

### Taille des lectures

Tokens comptés avec tiktoken `o200k_base`. Ce sont des mesures exactes pour ce tokenizer, indicatives pour le modèle réellement utilisé par l'agent.

| Document | Taille | Tokens |
|---|---:|---:|
| METHODOLOGY.md | 15 872 octets, 176 lignes | 4 170 |
| sources/registry.yaml | 13 449 octets | 3 849 |
| scripts/daily_watch.py | 21 806 octets | 5 400 |
| Rapport Markdown du 30/12, 0 alerte | 3 594 octets | **1 243** |
| Rapport JSON du 30/12, version réécrite à 17h39 | 10 671 octets | 3 452 |
| Rapport Markdown, 1 alerte Google | 3 740 octets | 1 280 |
| Rapport JSON, même run | 11 614 octets | 3 663 |
| Rejeu RSS hors ligne, 30 alertes, Markdown / JSON | 5 028 / 23 771 octets | 1 630 / 7 414 |
| Panne totale, Markdown | 8 260 octets | 1 967 |
| Texte visible des 18 pages tarifaires | 9,55 Mo de HTML | 69 465 (médiane 2 331 par page) |
| Lignes de prix extraites de ces 18 pages | | 5 766 (médiane 224) |
| 9 fichiers studies.csv | 113 269 octets | 33 391 |
| 18 fichiers de données FR et EN | 979 844 octets | 268 502 |

Dans le rapport initial, 707 tokens sont des modèles Hugging Face déjà vus et 306 tokens des redirections déjà connues, soit **81 %** du rapport. Le rapport de rejeu RSS affiche 30 alertes mais seulement 12 lignes, sans mention du reste : le seuil d'affichage masque des éléments au lieu de les différer.

### Rapport compact proposé

Jour calme, **34 tokens mesurés, soit 97 % de moins** :

```text
2026-12-30 17:37 Paris | OK | 30/30 sources réussies | 0 alerte | 0 tâche en attente | STOP
```

Jour avec une alerte, **101 tokens mesurés** :

```text
2026-12-30 17:40 Paris | CHANGEMENTS | 30/30 sources réussies | 1 alerte
[a81f2c] P2 Google | prix-modeles-ia | https://gemini.google/subscriptions/
  - Project Genie 6 is available in more than 140 countries. Only available with a Google AI Ultra plan.
  + Project Genie 7 is available in more than 140 countries. Only available with a Google AI Ultra plan.
```

Le décompte de l'exemple est indicatif ; le vrai compteur doit compter les entrées dues. Le collecteur peut écrire le détail complet en JSON local, que l'agent n'ouvre pas par défaut.

Règles :
- Jour calme : une ligne, maximum 80 tokens. Jour normal : maximum 600 à 800 tokens. Au-delà, afficher les groupes prioritaires et une ligne « +N groupes en attente ».
- Un groupe par événement (fournisseur + modèle ou offre), réunissant RSS, OpenRouter, Hugging Face et pages officielles, avec la liste de tous les jeux de données impactés. Une seule vérification primaire pour plusieurs jeux.
- Chaque groupe contient : id, priorité, jeux concernés, URL primaire, URL de sous-paliers déjà connues, avant/après limité à 3 ou 4 lignes, et rappel du critère d'inclusion.
- Afficher seulement le nouveau et le non acquitté. Aucun élément SEEN, aucune redirection validée, aucune section vide.
- Le script écrit dans un chemin fixe `latest.md`, qui est aussi sa seule sortie standard.

### Seuils proposés

À calibrer sur deux semaines, en gardant tous les événements filtrés dans le journal local pour contrôler les faux négatifs.

| Signal | Aujourd'hui | Proposition |
|---|---|---|
| Prix officiel d'un fournisseur suivi ou nouveau palier | Diff de lignes contenant des mots de prix | Toujours alerte, quelle que soit l'ampleur. Extraire le prix par offre et devise. |
| Texte autour du prix | Alerte si la ligne contient « Ultra », « Max », etc. | Réduire le diff à la partie modifiée. Classer en digest hebdomadaire si le montant, la devise, le nom de l'offre et le quota sont inchangés, avec une relecture hebdomadaire. Mémoriser les variantes A/B déjà rejetées. |
| OpenRouter, fournisseur suivi | >= 1 % | Alerte >= 5 % par rapport à la **dernière valeur publiée**, ou tout passage vers ou depuis 0. Sous 5 %, digest hebdomadaire. |
| OpenRouter, fournisseur non suivi | Alerte | Aucun travail quotidien. Candidat seulement s'il rejoint un autre signal (Hugging Face, annonce officielle). |
| RSS GitHub | Chaque entrée | Ignorer alpha, beta, preview, nightly, SDK et versions correctives. Garder les versions stables majeures et les annonces tarifaires. Le reste dans le digest hebdomadaire. |
| RSS actualités | Chaque entrée | Alerte si titre ou résumé contient lancement de modèle, nom d'un modèle suivi, pricing, plan, subscription, deprecation, license. Sinon digest. |
| Hugging Face | Trois conditions OU, tous types | Grouper les variantes d'un même modèle. Alerte immédiate si nouveau franchissement du critère de publication (1 000 likes) ou organisation suivie. Les autres types (audio, image) restent suivis seulement si le jeu les accepte. Alerter à nouveau uniquement au franchissement d'un palier supérieur. |
| Redirection | Réaffichée chaque jour | Alerte uniquement si la destination est nouvelle. |
| Erreur réseau | Affichée, non comptée | Statut PARTIAL. Alerter au 3e échec consécutif ou si plus de 20 % des sources échouent. |

Ne pas supprimer définitivement ces filtres sans conserver le journal : un filtre trop strict recréerait les trous relevés sur les abonnements OpenAI. Les pages officielles de prix et leurs pages d'aide restent donc en alerte systématique.

## 4. Passage à 30 jeux de données et 150 sources

Projection proportionnelle, simple extrapolation à périmètre identique : 150/44 = 3,4 fois plus d'entrées.

| Indicateur | Aujourd'hui | 150 sources sans changement |
|---|---:|---:|
| Appels logiques / requêtes HTTP par jour | 39 / 53 | environ 133 / 181 |
| Durée séquentielle | 8,8 à 19,6 s | environ 30 à 67 s |
| Requêtes sur 22 jours, quotidien seul | 1 166 | environ 3 980 |
| Registre complet à lire | 3 849 tokens | environ 13 100 tokens |
| État | 113 Ko | environ 390 Ko, OpenRouter restant commun |

Le temps machine reste acceptable, même séquentiel. Le vrai risque est la charge de lecture et le nombre d'alertes, surtout si chaque nouveau jeu duplique les sources partagées. Au pire, 150 timeouts de 15 s représentent 37,5 minutes en séquentiel.

### Organisation

- **Un registre global, découpé par groupe de sources ou par famille** (`shared.yaml`, `pricing.yaml`, `benchmarks.yaml`, `b2b.yaml`), et non un registre dupliqué par jeu de données. Aujourd'hui 44 entrées portent 80 rattachements à des jeux : partager les sources évite de multiplier les requêtes.
- Chaque jeu de données a un manifeste `watch.yaml` : cadence, critères d'inclusion, jeux liés, chemin des données. Le manifeste référence des ids de sources, ou le contraire, mais une seule direction est canonique.
- Schéma YAML/JSON validé en CI : id unique, URL, méthode, fréquence, extracteur, `related_sources`, URL primaires de repli, `accepted_final_url`, statut actif. Ajouter un jeu = ajouter son manifeste et ses sources manquantes, sans modifier le script.
- Répartir les contrôles hebdomadaires sur la semaine (lundi : une partie, mardi : une autre) pour éviter un gros lundi. Appliquer `last_success_at` pour rattraper automatiquement.
- CLI : `--due`, `--dataset <slug>`, `--source <id>`, `--dry-run`, `--force`, `--ack <id>`. Aucune option ne doit réinitialiser l'état par accident.

### Performance et réseau

- 6 à 8 requêtes parallèles entre domaines, 1 ou 2 par domaine, avec un délai global de 60 à 90 secondes. Mesurer après implémentation.
- Déduplication par URL finale. ETag et If-Modified-Since. Pour les API Hugging Face, demander seulement les champs nécessaires.
- Rendu navigateur uniquement pour les sources déclarées comme telles, à leur cadence, jamais en premier recours.
- Si un domaine échoue plusieurs fois dans le même run, sauter ses autres sources et les marquer non vérifiées.

### État et idempotence

- Au-delà de quelques dizaines de sources, passer à une base SQLite locale hors Git : sources, dernier bon instantané, santé, alertes, décisions. Le simple JSON par source suffit pour démarrer après-demain, à condition d'ajouter la file d'alertes, le verrou et les écritures atomiques. Ne pas bloquer le démarrage sur SQLite.
- Clé source = id stable, indépendant du jeu de données. Renommer un id passe par une migration.
- Instantané = dernier succès valide + dernière tentative séparée. Écrire seulement si le contenu change, en stockant les dates de contrôle à part.
- Rétention : rapports détaillés 30 jours, bilans hebdomadaires 12 mois, décisions éditoriales conservées dans le registre des preuves. Purger RSS et Hugging Face par date.
- Sauvegarde quotidienne compressée de l'état. Si l'état manque, arrêt avec message explicite plutôt qu'une réinitialisation silencieuse.

### Rapport hebdomadaire

Générer automatiquement, sans LLM, un bilan hebdomadaire de **moins de 1 000 tokens** :
- couverture : runs effectués et manqués, sources dues, réussies, en échec ;
- alertes émises, confirmées, rejetées, encore ouvertes, et délai de traitement ;
- sources les plus bruyantes (nombre d'alertes sans modification publiée), avec proposition de baisser leur fréquence ;
- candidats en liste de surveillance, mouvements de benchmarks, pages navigateur regroupées par site ;
- coût réel : tokens, lectures web, temps, crédits OpenSEO ;
- patchs en attente dans la PR brouillon.

L'agent ne lit ce bilan qu'une fois par semaine. Toute source ayant produit 0 changement utile pendant 4 semaines passe d'un cran de fréquence vers le bas, après validation, sauf les pages officielles de prix.

## 5. Emplacement dans The-Vibe-Company/website

Constat sur `main` : `content/data/<slug>/fr.json` et `en.json` contiennent les 18 fichiers, importés explicitement par `src/lib/data-hub.ts`. Le repo est **public**. Le projet utilise bun et aucun portage Python n'est nécessaire dans le build Next.js.

Recommandation : **versionner la méthodologie, le registre et le script dans le repo ; exécuter le script sur le box**, avec l'état et les rapports hors Git. Ne pas ajouter la veille au `prebuild` ni à Vercel : un build ne doit pas dépendre de sites tiers.

Pour démarrer après-demain, garder le script Python actuel, déplacé dans le repo, avec des chemins relatifs et un fichier de dépendances (`requests`, `PyYAML`). Ajouter un alias bun. Convertir ensuite en TypeScript/bun si besoin, afin de partager les validateurs du site et d'éviter deux chaînes d'outils. Cette conversion n'est pas urgente.

```text
website/
  AGENTS.md                              # une ligne vers docs/data-hub-watch/RUNBOOK.md
  content/data/
    hub.fr.json
    hub.en.json
    <slug>/
      fr.json
      en.json
      watch.yaml                         # cadence, critères d'inclusion, jeux liés
      studies.csv                        # preuves par jeu, sans note interne sensible

  docs/data-hub-watch/
    RUNBOOK.md                           # checklist quotidienne < 600 tokens
    METHODOLOGY.md                       # règles complètes, hebdo, mensuel
    registry.schema.json
    sources/
      shared.yaml                        # OpenRouter, Hugging Face, flux communs
      pricing.yaml
      benchmarks.yaml
      b2b.yaml
    rejected.csv                         # URL écartées et raison, dédupliquées

  scripts/data-hub-watch/
    daily_watch.py                       # ou future version .ts
    check_links.py
    check_consistency.ts
    validate_registry.ts
    tests/                               # fixtures hors ligne : calme, changement, 403, rerun
    requirements.txt

  # package.json
  # "data:watch": "python3 scripts/data-hub-watch/daily_watch.py --due"
  # "data:validate": ...

box : <dossier d'exécution>/              # non versionné, sauvegardé chaque jour
  state/                                 # ou watch.sqlite
  reports/latest.md
  reports/YYYY/MM/YYYY-MM-DD.json
  reports/weekly/YYYY-Www.md
  pending-patches/YYYY-MM-DD-<slug>-<alert-id>.json
  watch.lock
```

Pourquoi séparer `docs/data-hub-watch/` de `content/data/` : `content/data/` reste le contenu publié, et les conventions par dossier ne sont pas perturbées. Les données publiques de preuve peuvent rester près de chaque jeu. Comme le repo est public, ne jamais y committer de notes internes, de tarifs confidentiels ou de copies complètes de pages.

Disposition alternative si Stan veut tout regrouper dans `content/data/` : placer la méthodologie dans `content/data/_watch/`, avec les mêmes sous-dossiers. Les imports actuels sont explicites, donc cela ne casserait pas le site, mais il faut vérifier les scripts qui parcourent ce dossier.

Synchronisation : la routine du box fait un `git pull` en lecture seule sur un clone dédié avant de lancer le script, vérifie la version du registre et n'écrit jamais directement sur `main`. Les changements de registre ou de données passent par une PR brouillon. Si le clone du box est absent, la routine s'arrête au lieu d'utiliser une ancienne copie.

GitHub Actions planifié peut servir de secours plus tard, mais les runners sont éphémères : il faudrait alors stocker l'état ailleurs. Ne pas commiter l'état chaque jour.

## 6. Ordre de correction suggéré

**Avant le premier run planifié**
1. Statuts OK / PARTIAL / FAILED, conservation du dernier bon état, erreurs non destructives.
2. File d'alertes persistante, verrou, rapport court qui inclut les diffs et les alertes non acquittées.
3. Sélection des sources dues selon toutes les fréquences.
4. Runbook d'une page avec chemins exacts, plafonds et règle de PR cumulative.
5. Mémoriser les redirections déjà vérifiées et filtrer les préversions RSS.

**Dans les deux semaines suivantes**
1. Parallélisation, regroupement par événement, calibration des seuils et mesure du coût réel sur 5 jours.
2. Bilan hebdomadaire automatique, validation du registre et rétention.
3. Migration éventuelle vers SQLite et TypeScript lorsque le nombre de jeux augmente.
