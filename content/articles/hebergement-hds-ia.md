---
title: "Hébergement IA en santé : où faire tourner le modèle en HDS"
seoTitle: "Hébergement IA en santé : où faire tourner le modèle en HDS"
slug: hebergement-hds-ia
translationKey: hds-hosting-ai
language: fr
summary: "Hébergement HDS pour l'IA : trois façons de faire tourner le modèle sur des données de santé, quoi lire sur le certificat, où vont logs et index, et une checklist fournisseur."
seoDescription: "Hébergement HDS et IA : trois façons de faire tourner un modèle sur des données de santé, quoi lire sur le certificat, logs et index, checklist fournisseur."
publishedAt: 2026-11-03
dateModified: 2026-12-03
complexity: intermediate
topics: AI Agents, Health Data, Security
coverImage: /images/resources/hebergement-hds-ia/cover-mascotte.webp
coverAlt: "La mascotte branche un câble turquoise d'une sphère IA vers une baie serveur sécurisée, près de médaillons cadenas et croix médicale"
ogImage: /images/resources/hebergement-hds-ia/cover-mascotte.webp
---

**La réponse courte.** Un modèle d'IA qui traite des données de santé tourne dans le périmètre de votre **hébergement HDS** : auto-hébergé, ou fourni comme un service inscrit au certificat. Sinon, pseudonymisez avant d'appeler une API externe. N'envoyez pas de données de santé en clair à une API publique. Le certificat doit couvrir les services utilisés, logs et index compris.

*Mis à jour le 3 décembre 2026 : section « où faire tourner le modèle » ajoutée.*

Ce guide traite d'achat et d'architecture : **quel hébergement HDS choisir, et comment le configurer pour faire tourner de l'IA**. Pour le cadre juridique du projet (qui doit être certifié, RGPD, CNIL), voir notre article [IA et données de santé : ce que l'HDS impose](/fr/resources/articles/ia-donnees-de-sante-hds). Ici, on reste côté infra.

> Ce texte n'est pas un avis juridique. Pour votre cas, voyez votre DPO ou un juriste spécialisé.

## Où faire tourner le modèle quand il traite des données de santé ?

Dans le périmètre HDS, ou derrière une pseudonymisation faite avant l'appel. Trois montages existent. Chacun déplace ce que vous devez vérifier.

Pour héberger le modèle en interne, vérifiez les [besoins en GPU des modèles open-weight](/fr/data/modeles-open-weight).

| Option | Où passent prompts et réponses | Ce qu'il faut vérifier | Quand la choisir | Limite |
|---|---|---|---|---|
| Modèle open source auto-hébergé dans le périmètre HDS (GPU chez l'hébergeur certifié, ou environnement HDS déjà en place chez le client) | Ils restent dans le périmètre HDS. | Le GPU et les services autour (Kubernetes, object storage, registry) sont-ils tous dans le périmètre certifié ? Qui administre le modèle (activité 5) ? | Le prompt ou le contexte contient des données de santé en clair, et vous voulez garder la main sur le modèle. | Si vous (ou votre prestataire) administrez le modèle, un cloud certifié sur 1 à 4 ne couvre pas l'activité 5. |
| Modèle fourni comme service par l'hébergeur (endpoint privé) | Chez l'hébergeur, sans que les prompts sortent. | Ce service précis figure-t-il dans le périmètre du certificat (activités et version), ou seulement une partie du catalogue ? | Le prompt ou le contexte contient des données de santé en clair, et vous préférez ne pas exploiter le modèle vous-même. | L'option tient seulement si ce service est au certificat. Le mot « HDS » sur la home page ne le dit pas. |
| Pseudonymisation avant l'appel d'une API externe | Le prompt pseudonymisé sort. Les données de santé en clair ne sortent pas. | La table de correspondance reste dans le périmètre HDS. Le DPO valide la pseudonymisation. | Le modèle retenu passe par une API externe, un LLM américain par exemple. | Avec une donnée de santé laissée en clair dans le prompt, vous sortez en général du cadre. |

Les logs, les traces et l'index vectoriel suivent la même règle que les prompts : même périmètre, ou pseudonymisation avant d'en sortir. Le tableau des flux, plus bas, les reprend un par un. Une « région Europe » règle la localisation. Les activités certifiées et le contrat restent à vérifier.

## Que garantit la certification HDS, et que ne garantit-elle pas ?

La certification [HDS](https://esante.gouv.fr/produits-services/hds) (hébergeur de données de santé) atteste qu'un hébergeur applique un niveau de sécurité adapté aux données de santé à caractère personnel, selon un référentiel publié par l'Agence du Numérique en Santé (ANS). Elle couvre les activités listées sur le certificat, pour les services inclus dans le périmètre ; ce que vous faites tourner à côté n'y entre pas. L'obligation vient de l'[article L.1111-8 du code de la santé publique](https://gnius.esante.gouv.fr/fr/reglementation/fiches-reglementation/hebergement-des-donnees-de-sante-hds), et le [guide HAS-CNIL](https://www.cnil.fr/sites/default/files/2026-03/guide_has_cnil_recommandations_ia.pdf) (mars 2026) la rappelle pour les systèmes d'IA en contexte de soins : hébergement chez un tiers = HDS + contrat conforme. Le détail juridique est dans notre article sur le cadre légal, à commencer par [qui doit être certifié et pourquoi](/fr/resources/articles/ia-donnees-de-sante-hds).

The Vibe Company n'est pas un hébergeur HDS. Sur les projets santé, on développe en général dans l'environnement HDS déjà en place chez le client, comme pour [Monka](/fr/case-studies/monka). Détail de l'offre : [IA santé et HDS](/fr/ia-sante-hds).

## Quelles activités du certificat couvrent un projet IA ?

Celles qui correspondent à ce que vous confiez vraiment, administration (activité 5) et sauvegarde externalisée (activité 6) comprises. Le certificat se lit activité par activité.

Le référentiel découpe l'hébergement en **six activités** (article R.1111-9 du code de la santé publique, reprises dans le [référentiel HDS v2](https://esante.gouv.fr/sites/default/files/media_entity/documents/referentiel_certification_hds---fr--v2.pdf)) :

1. Sites physiques (locaux qui accueillent l'infrastructure).
2. Infrastructure matérielle (serveurs, équipements).
3. Infrastructure virtuelle.
4. Plateforme d'hébergement d'applications.
5. Administration et exploitation du système d'information contenant les données de santé.
6. Sauvegarde des données de santé (les sauvegardes **externalisées** ; celles intrinsèques aux activités 1 à 5 restent dans ces activités).

Les activités ne s'empilent pas comme des « niveaux ». Chaque hébergeur choisit celles sur lesquelles il se fait certifier. La [liste officielle ANS](https://esante.gouv.fr/offres-services/hds/liste-des-hebergeurs-certifies) affiche pour chacun les activités et la version du référentiel.

**Ce que ça change pour un projet IA :**

- Si vous prenez seulement un cloud certifié sur 1 à 4, et que **vous** (ou votre prestataire) administrez bases, modèles et accès, l'activité 5 n'est pas couverte pour autant.
- Si les sauvegardes partent chez un tiers distinct, regardez l'activité 6 de ce tiers.
- Le mot « HDS » sur la home page ne dit pas quelles activités sont dans le certificat, ni sur quelle version.

## Que change le référentiel HDS 2024 pour l'hébergement d'une IA ?

Il ajoute quatre exigences de souveraineté, dont le stockage des données de santé dans l'EEE et une cartographie publique des transferts hors EEE. Côté achat, exigez la v2.

Les [chiffres de l’IA souveraine](/fr/data/ia-souveraine) couvrent aussi les offres qualifiées SecNumCloud.

La version révisée du référentiel a été publiée au Journal officiel le 16 mai 2024 ([communiqué ANS](https://esante.gouv.fr/espace-presse/publication-au-journal-officiel-du-referentiel-de-certification-hds-souverainete-des-donnees-et-ameliorations-du-referentiel)) :

- nouveaux candidats évalués sur la v2 depuis le **16 novembre 2024** ;
- hébergeurs déjà certifiés : transition au plus tard le **16 mai 2026** ;
- quatre exigences de souveraineté ([exigences n° 28 à 31, chapitre 7 du référentiel](https://esante.gouv.fr/sites/default/files/media_entity/documents/referentiel_certification_hds---fr--v2.pdf#page=16)), dont : stockage physique des données de santé dans l'**Espace économique européen** ; accès distant depuis un pays hors EEE fondé sur une décision d'adéquation ou, à défaut, sur des garanties appropriées (articles 45 et 46 du RGPD) dont le client est informé ; mention au contrat de toute soumission de l'hébergeur ou d'un sous-traitant à la législation d'un pays tiers sans niveau de protection adéquat ; cartographie **publique** des transferts hors EEE.

L'ANS le dit clairement : la localisation dans l'EEE renforce la protection, **sans garantir l'immunité extraterritoriale**. Le référentiel HDS n'est pas aligné, à date, sur les exigences d'immunité du SecNumCloud sur ce point (réévaluation au plus tard en 2027).

L'échéance de transition du 16 mai 2026 est passée : un certificat encore affiché en v1.1 ne vous suffit plus. Demandez le certificat à jour, les activités, la version, et la cartographie des transferts.

## Quels flux IA cartographier avant de signer ?

Tous ceux où une donnée de santé peut passer : application, appel au modèle, logs et traces, embeddings et index, sauvegardes, staging. Une app classique a déjà ses flux, et une stack IA en ajoute. Avant de demander un devis, dessinez :

| Composant | Question HDS |
|---|---|
| Application / API | Où tourne-t-elle ? Qui l'administre (activité 5) ? |
| Appel au modèle | Le prompt ou le contexte contient-il des données de santé ? Le modèle est-il dans le périmètre HDS, ou les données sont-elles pseudonymisées avant l'appel ? |
| Logs et traces | Les prompts, réponses et métadonnées d'observabilité restent-ils dans le même périmètre ? |
| Embeddings / index | La base vectorielle construite sur des comptes rendus est-elle hébergée comme le reste ? (voir [RAG en entreprise](/fr/resources/articles/rag-entreprise)) |
| Sauvegardes | Qui les stocke, où, sur quelle activité ? |
| Staging / démo | Y a-t-il des données réelles hors environnement certifié ? |

Si un seul de ces chemins sort du cadre, le certificat de la baie de prod ne suffit pas.

## Quels pièges cloud bloquent les projets IA en santé ?

Ceux qu'on voit souvent tiennent en sept cas. Ce sont eux qui bloquent les projets, plus souvent que le choix du modèle.

1. **« On a une région Europe » ≠ certificat HDS sur vos services.** La région compte pour la localisation. Elle ne remplace pas les activités certifiées ni le contrat.
2. **API LLM publique avec dossier patient en clair.** Même si la base est HDS, l'appel sort. Il faut un modèle dans le périmètre, une pseudonymisation avant l'appel, ou pas d'appel externe.
3. **Logs envoyés vers un SIEM ou un APM hors HDS.** Les traces de prompts sont souvent des données de santé en clair.
4. **Certificat 1-4 sans activité 5**, alors que votre équipe (ou l'agence) a les droits root sur la base.
5. **Sauvegardes, snapshots et exports** qui partent sur un object storage hors périmètre « parce que c'est temporaire ».
6. **Environnements de test** remplis avec un extrait de prod « pour aller plus vite ».
7. **Sous-traitants en chaîne** (infogéreur, éditeur de plateforme ML, support offshore) non listés dans le contrat et la cartographie des transferts.

## Comment on a configuré ça avec Monka

Chez [Monka](/fr/case-studies/monka), l'environnement HDS était déjà en place. En deux mois, on a mis en production l'app des aidants (bilan de 165 questions qui devient un plan d'action), Lifeline pour les infirmières de coordination, et le moteur clinique versionné. Depuis, le rythme est d'environ une version tous les deux jours ; 90 versions de l'app en six mois, 12 versions du référentiel clinique.

Ce qui compte côté architecture : on n'a pas « ajouté HDS après la démo ». On a construit dans le cadre d'hébergement déjà choisi, avec des données de santé chiffrées et un passage en prod calé sur ce socle. C'est le même ordre qu'on recommande dans [Du POC à la production](/fr/resources/articles/poc-agent-ia-production) : le périmètre d'hébergement avant le polish du prompt.

## Quelles questions poser à un hébergeur HDS ?

Dix questions, à envoyer telles quelles au fournisseur. Elles portent sur le certificat, la localisation, l'administration, les services couverts et ce que deviennent les logs, le modèle et l'export.

1. Quel est le numéro / l'URL de vérification du certificat auprès de l'organisme certificateur ?
2. Quelles **activités** (1 à 6) sont couvertes, et sur quelle **version** du référentiel (v2.0) ?
3. Où sont physiquement stockées les données (pays de l'EEE) ?
4. Existe-t-il des accès distants ou des sous-traitants hors EEE ? Quels risques et quelles mesures sont écrits dans le contrat ?
5. Où est publiée la **cartographie des transferts** hors EEE ?
6. Qui assure l'**administration** (activité 5) : vous, nous, un infogéreur tiers ?
7. Les services que nous allons utiliser (Kubernetes, object storage, file d'attente, GPU, registry) sont-ils **tous** dans le périmètre certifié, ou seulement une partie du catalogue ?
8. Où vivent les **logs**, métriques, traces et sauvegardes de notre stack IA ?
9. Peut-on héberger un **modèle** (self-hosted ou endpoint privé) sans faire sortir les prompts ?
10. Comment se passe un **export / réversibilité** en fin de contrat, sans casser la chaîne de responsabilité ?

Gardez les réponses écrites. Elles serviront à l'[AIPD](https://www.cnil.fr/fr/realiser-une-analyse-dimpact-si-necessaire) et aux formalités CNIL décrites dans les [fiches IA et santé](https://www.cnil.fr/fr/ia-et-sante-developper-et-evaluer-des-systemes-ia-conformes).

## Par où commencer

1. Dessiner les flux (tableau ci-dessus) avec le DPO et le responsable technique.
2. Filtrer la [liste ANS](https://esante.gouv.fr/offres-services/hds/liste-des-hebergeurs-certifies) sur les activités dont vous avez besoin, en v2.
3. Envoyer la checklist et comparer deux ou trois réponses plutôt que dix slides.
4. Verrouiller le contrat et le plan d'architecture **avant** le POC « réaliste » sur données de santé.
5. Construire ensuite le produit IA dans ce cadre (voir aussi [Agence IA à Paris](/fr/agence-ia-paris) si vous externalisez le build).

## FAQ

**Faut-il un hébergeur HDS pour toute IA en santé ?**  
Dès que des données de santé à caractère personnel sont hébergées chez un tiers dans le cadre de L.1111-8, oui. Si vous n'hébergez que des données anonymisées au sens strict, le sujet change : faites valider l'anonymisation par votre DPO. Ce n'est pas un raccourci marketing.

**Un cloud « certifié HDS » couvre-t-il automatiquement mon agent IA ?**  
Non. Il couvre les activités listées sur son certificat, pour les services inclus dans le périmètre. L'agent, ses outils, ses logs et ses appels modèle restent à cartographier.

**Où héberger un modèle d'IA open source avec des données de santé ?**  
Dans le périmètre HDS. Soit sur des GPU chez un hébergeur certifié dont le certificat couvre ce service, soit dans l'environnement déjà certifié du client. Les logs de prompts et l'index vectoriel restent dans le même périmètre que le modèle.

**Une région cloud en Europe suffit-elle pour un modèle d'IA en santé ?**  
Non. La localisation dans l'EEE est une des exigences du référentiel 2024. Il reste à vérifier les activités inscrites au certificat, les services qu'il couvre et le contrat.

**Que change le référentiel 2024 pour mon appel d'offres ?**  
Exigez la v2, le stockage dans l'EEE, la transparence des accès hors EEE et la cartographie publique des transferts. Un devis sans ces pièces est incomplet.

**Peut-on appeler un LLM américain depuis une base HDS en France ?**  
Techniquement, c'est souvent possible. Avec des données de santé en clair, vous sortez en général du cadre que vous cherchez à respecter. Pseudonymisez avant, hébergez le modèle dans le périmètre, ou ne sortez pas les données.

**Qui doit être certifié : l'éditeur, l'hôpital, l'agence ?**  
Celui qui assure les activités d'hébergement pour le compte d'autrui. Une agence de développement n'est pas un hébergeur par défaut. Tout dépend de qui a les accès en production. Détail dans [l'article obligations HDS](/fr/resources/articles/ia-donnees-de-sante-hds).

**Combien de temps pour mettre un produit IA en prod sur un socle HDS déjà prêt ?**  
Ça dépend du socle. Chez Monka, avec l'environnement HDS déjà en place, app + CRM + moteur clinique sont partis en production en deux mois. On ne donne pas de délai générique.

**The Vibe Company est-elle un hébergeur HDS ?**  
Non. On n'est pas un hébergeur de données de santé. On développe selon les exigences du cadre HDS/RGPD, en général dans l'environnement déjà certifié chez le client.

---

Un projet IA sur données de santé à cadrer côté hébergement ? [Prendre 30 minutes](https://cal.com/stangirard/thevibecompany).
