---
title: "ChatGPT entreprise : Business ou Enterprise, comment choisir"
seoTitle: "ChatGPT entreprise : Business ou Enterprise, comment choisir"
seoDescription: "ChatGPT Business ou Enterprise ? Comparez les prix par siège et les 16 fonctions réservées à Enterprise pour décider selon vos règles d’achat et de sécurité."
slug: chatgpt-entreprise
translationKey: chatgpt-business-rollout-guide
language: fr
summary: "ChatGPT Business ou Enterprise en 2026 : 20 ou 25 $ par siège pour Business, 16 fonctions sur 84 réservées à Enterprise, six situations pour choisir."
publishedAt: 2026-10-22
dateModified: 2026-12-28
author: stan-girard
complexity: intermediate
topics: AI Agents, AI Operations, Security
coverImage: /images/resources/chatgpt-entreprise/cover-mascotte.webp
coverAlt: "À un carrefour, la mascotte consulte une carte entre une boîte à outils et une machine sur mesure."
ogImage: /images/resources/chatgpt-entreprise/cover-mascotte.webp
---

Choisissez ChatGPT Business si votre équipe de 2 à 200 personnes paie par carte et n’a pas besoin des fonctions réservées à Enterprise. Le siège Standard coûte 20 $ par mois en facturation annuelle ou 25 $ en mensuel. Passez à Enterprise si vous devez gérer les comptes par SCIM ou stocker vos données en Europe.

*Mis à jour le 28 décembre 2026. Les prix et les fonctionnalités restent ceux relevés le 11 novembre 2026.*

Vos équipes utilisent peut-être déjà ChatGPT avec des comptes personnels et y collent parfois des documents internes. Qui doit y avoir accès ? Avec quelles règles ? Si vous voulez interroger votre base documentaire en citant les sources et en respectant les droits d'accès, lisez aussi [RAG en entreprise](/fr/resources/articles/rag-entreprise).

## À qui s’adresse ChatGPT Business ?

D’après la [page tarifs](https://openai.com/business/pricing/) d’OpenAI, les équipes de 2 à 200 personnes peuvent souscrire ChatGPT Business en libre-service. Pour Enterprise, contactez le service commercial.

## Quelles différences ressortent des 84 lignes du tableau d’OpenAI ?

Le 11 novembre 2026, sur 84 lignes, 55 étaient identiques et 29 différaient. OpenAI réservait 16 fonctions à Enterprise.

La comparaison part de la [page tarifs française d'OpenAI](https://openai.com/fr-FR/business/pricing/), lue le 11 novembre 2026 vers 9 h 20. Un script a relevé chaque cellule du tableau « Comparez les fonctionnalités » pour Business et Enterprise, puis l'a rangée dans un fichier CSV.

Sur ces 29 lignes, 16 affichent « Non » pour Business et « Oui » pour Enterprise. Les 13 autres distinguent des niveaux d’usage ou de disponibilité. « Standard » devient « Flexible » et la vitesse passe de « Rapide » à « Ultrarapide ». Le contexte de GPT Instant passe de 54K à 128 k et la taille de l’entrée d’environ 40 pages à 250.

Personne n'a acheté ni testé de compte pour cet article.

| Critère | ChatGPT Business | ChatGPT Enterprise |
| --- | --- | --- |
| Prix mensuel par siège Standard, hors taxes | 20 $ en facturation annuelle, 25 $ en mensuel | Tarif non public |
| Nombre de sièges | 2 à 200 | Minimum non précisé |
| Achat | En libre-service, par carte | Sur facture, via le service commercial |
| Gestion des accès | Rôles de membre, d’administrateur et de propriétaire | SCIM et contrôle d’accès par rôle |
| Stockage en Europe | Non | Oui, pour les nouveaux clients à la création de l’espace |
| Contexte de GPT Instant | 54K | 128 k |
| Taille de l’entrée | Environ 40 pages | Environ 250 pages |
| Assistance | Standard | 24/7 avec SLA |

Les 16 fonctions réservées à Enterprise se répartissent en deux groupes.

* **Sécurité et administration (12).** Exigences de conformité en matière de sécurité, SCIM, EKM, paramètres avancés des GPT et autorisations par groupe, contrôle d'accès basé sur des rôles, plateforme de journaux de l'API pour la conformité, liste d'adresses IP autorisées, résidence des données (États-Unis, EU, UK, JP, CA, KR, SG, IN, AU, UAE), Intune pour iOS, espace de travail à l'image de la marque, console d'administration globale, registre des connecteurs.
* **Service client (4).** Assistance avancée, onboarding dédié, gestion du compte en continu, audit de sécurité personnalisé.

## Combien coûte ChatGPT Business par siège ?

Au 11 novembre 2026, le siège Standard coûte 20 $ par mois en facturation annuelle et 25 $ en mensuel, hors taxes ([aide OpenAI](https://help.openai.com/en/articles/8792828-chatgpt-business-overview)). Le siège Premium coûte 100 $ en annuel et 125 $ en mensuel. Ces prix en dollars peuvent varier selon le pays et la devise. Les licences Premium incluent cinq fois plus d'utilisation que les Standard, sans limite d'utilisation de cinq heures, d'après la [FAQ Business](https://help.openai.com/fr-fr/articles/8542115-chatgpt-business-general-faq).

Business exige au moins deux sièges, Standard ou Premium. Vous payez par carte bancaire. Tout autre mode d’achat exige un contrat. Si votre service achats exige une facture, un bon de commande, un virement, un paiement à terme ou un paiement fractionné, le centre d'aide renvoie vers une offre contractuelle. Il en va de même pour le Zero Data Retention et les BAA. OpenAI peut signer un DPA, l'avenant RGPD, pour Business, Enterprise et l'API, selon la page [Enterprise privacy](https://openai.com/enterprise-privacy/).

La connexion passe par le SSO SAML et la MFA. Les connecteurs couvrent Google Workspace, Slack, GitHub, Microsoft 365 et d'autres. Business a des rôles d'administration (membre, admin, propriétaire), sans le contrôle d'accès basé sur des rôles d'Enterprise. Le support reste standard.

OpenAI n’utilise les données de Business ou d’Enterprise pour entraîner ses modèles qu’avec votre accord exprès. Par défaut, les administrateurs et les propriétaires ne peuvent pas voir toutes les conversations privées des membres, selon la [FAQ Business](https://help.openai.com/fr-fr/articles/8542115-chatgpt-business-general-faq). L'export de données en libre-service n'existe pas dans Business. La page Enterprise privacy, mise à jour le 8 janvier 2026, dit encore le contraire. La FAQ du centre d'aide, qui cite des changements d'août 2026, est plus récente.

Qui fixe la durée de conservation ? Les pages d’OpenAI se contredisent. La FAQ Business de la page Enterprise privacy attribue ce réglage aux administrateurs Business. Les engagements en haut de cette même page et la page tarifs le réservent à Enterprise. Demandez la réponse par écrit avant d'acheter. Selon la FAQ de la page Enterprise privacy, une conversation supprimée disparaît des systèmes d'OpenAI sous 30 jours, sauf obligation légale.

Business n’inclut pas l’API. OpenAI la facture à part. Depuis le 28 octobre 2026, d'après les [notes de version Business](https://help.openai.com/en/articles/11391654-chatgpt-business-release-notes), les espaces éligibles peuvent toutefois activer des crédits API promotionnels. Ces crédits s'appliquent à une organisation API liée et restent séparés des crédits d'usage ChatGPT.

| Budget annuel Business au 11 novembre 2026 (prix catalogue USD, hors taxes) | Calcul | Total |
| --- | --- | --- |
| 10 sièges Standard, facturation annuelle | 10 × 20 $ × 12 | 2 400 $ |
| 50 sièges Standard, facturation annuelle | 50 × 20 $ × 12 | 12 000 $ |
| 50 sièges Standard, facturation mensuelle | 50 × 25 $ × 12 | 15 000 $ |
| 45 sièges Standard et 5 Premium, facturation annuelle | (45 × 20 $ + 5 × 100 $) × 12 | 16 800 $ |
| 200 sièges Standard, plafond de Business | 200 × 20 $ × 12 | 48 000 $ |

Ces calculs reprennent les prix catalogue hors taxes. Le prix en euros peut varier selon le pays. Vérifiez-le avant l’achat.

## Que permet ChatGPT Enterprise en matière de sécurité ?

Enterprise ajoute le provisionnement SCIM et le contrôle d'accès basé sur des rôles. Les connecteurs sont les mêmes, avec des autorisations plus fines par groupe. Vous pouvez aussi personnaliser la durée de conservation et gérer vos clés de chiffrement (EKM). Le support passe en 24/7, avec des SLA et des conditions juridiques sur mesure. Les admins disposent d'un journal d'audit des conversations via la Compliance API, d'après la page Enterprise privacy. Le service commercial vous facture directement.

Le prix d'Enterprise n'est pas public. Les pages lues le 11 novembre 2026 ne donnent pas non plus de minimum de sièges.

Le tableau recense dix régions. Des deux offres, seule Enterprise permet de stocker les données en Europe. En Europe (EEE et Suisse), le [centre d'aide](https://help.openai.com/en/articles/9903489-data-residency-and-inference-residency-for-chatgpt) réserve ce choix aux clients API éligibles et aux « nouveaux » clients ChatGPT Enterprise ou Edu. OpenAI stocke le contenu dans la région choisie quand un nouvel espace démarre avec la résidence des données. Les clients Enterprise éligibles, résidence activée, peuvent aussi faire tourner l'inférence en Europe, aux États-Unis ou aux Émirats arabes unis. La page [données entreprise](https://openai.com/business-data/) cite Enterprise, Edu, ChatGPT for Healthcare et l'API. Business n'y figure pas. Hors d'Europe, les notes de version du 22 avril 2026 citent une résidence au Japon pour les apps synchronisées des espaces Business éligibles.

Comme le centre d'aide ne décrit aucune migration d'un espace existant, une ETI qui veut ses données en Europe a intérêt à le prévoir dès la création de l'espace Enterprise.

## Quels tarifs proposent Claude et Microsoft 365 Copilot ?

Claude Team affiche les mêmes prix que ChatGPT Business. Microsoft 365 Copilot Business coûte 18 $ par mois avec engagement annuel jusqu’au 31 décembre 2026.

Les [comparatifs IA](/fr/data) couvrent aussi les tarifs des API et des agents de code.

Ces prix en dollars proviennent des pages américaines consultées le 11 novembre 2026. Les tarifs français ne figurent pas dans ce relevé.

| Au 11 novembre 2026 (USD) | Taille d'équipe | Prix par siège et par mois | SCIM | Minimum |
| --- | --- | --- | --- | --- |
| ChatGPT Business | 2 à 200 | 20 $ en annuel, 25 $ en mensuel ; Premium 100 $ / 125 $ | Non | 2 sièges |
| Claude Team | 2 à 150 | 20 $ en annuel, 25 $ en mensuel ; Premium 100 $ / 125 $ | Non | Non indiqué |
| Claude Enterprise | Non précisé | 20 $ en annuel, plus l'usage aux tarifs API | Oui | 20 sièges |
| Microsoft 365 Copilot Business | Clients Microsoft 365 Business éligibles | 18 $ en annuel jusqu'au 31 décembre 2026, au lieu de 21 $ | Non relevé | Engagement annuel |

La [page tarifs de Claude](https://claude.com/pricing) inclut le SSO dans Team, et réserve le SCIM, les journaux d'audit et la Compliance API à Enterprise. Claude Enterprise facture l'usage aux tarifs API, selon le modèle et la tâche. Copilot suit une autre logique. [Microsoft](https://www.microsoft.com/en-us/microsoft-365-copilot/pricing) vend Copilot Business comme une option de Microsoft 365, réservée aux clients qui ont déjà un plan Business éligible. Son prix réduit court du 1er juillet au 31 décembre 2026. Si vous vivez déjà dans Microsoft 365, Copilot reste une option raisonnable.

Pour comparer les deux assistants, consultez [Claude vs ChatGPT](/fr/resources/articles/claude-vs-chatgpt-entreprise). Pour les équipes de développement, consultez le guide du [déploiement de Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise).

## Quand faut-il un agent sur mesure ?

Un agent sur mesure convient à une tâche répétitive dans un outil interne. Avant de déployer des [agents IA en production](/fr/agents-ia-production), précisez qui valide chaque action.

Si aucun connecteur ne couvre votre outil, il faut en créer un, par exemple un [serveur MCP](/fr/resources/articles/serveur-mcp-entreprise). Pour décider qui valide quoi, lisez [le vrai risque des agents IA, l'autorité](/fr/resources/articles/agents-ia-formation-autorite).

| Situation | Choix raisonnable |
| --- | --- |
| Besoin d'un assistant pour rédiger, résumer, chercher, pour tout le monde | ChatGPT Business ou Enterprise (ou Microsoft Copilot si vous êtes très ancré dans Microsoft 365) |
| Une tâche répétitive précise, dans un outil interne | Un agent sur mesure, branché sur cet outil |
| Données sensibles avec contraintes réglementaires (santé, finance) | Vérifier d'abord le cadre légal : pour les données de santé, voir l'article sur [l'IA et l'hébergement HDS](/fr/resources/articles/ia-donnees-de-sante-hds) |
| Un produit client qui embarque de l'IA | L'API, avec son propre budget |

## Qu’a annoncé OpenAI pour ChatGPT Business fin 2026 ?

Les trois changements concernent les quotas de ChatGPT et Codex, les GPT personnalisés et les sièges Premium.

D’après le [centre d’aide](https://help.openai.com/articles/20001625), OpenAI prévoyait de partager dès décembre le quota de Business entre ChatGPT et Codex, avec un décompte en tokens. Le chat Instant reste hors décompte.

Le 11 septembre 2026, OpenAI a annoncé son projet de retirer les GPT personnalisés sur tous les plans, avec une migration vers les plugins. Au 11 novembre 2026, OpenAI n’avait pas publié de date de retrait. Pour un nouveau déploiement, préparez des plugins dès le départ.

Le 29 octobre 2026, OpenAI a augmenté l'usage Work et Codex inclus dans les sièges Business Premium. ChatGPT Team a pris le nom de ChatGPT Business le 29 août 2025, sans changement de contrat ni de tarif lié au renommage.

## Par où commencer le déploiement de ChatGPT en entreprise ?

Recensez les usages et fixez les règles d’accès avant d’inviter les équipes. Procédez en quatre étapes.

**1. Faire l'inventaire.** Listez qui utilise déjà quoi, avec quels comptes et sur quelles données. Un sondage interne court suffit souvent à mesurer l'étendue du shadow IA.

Les [taux d’adoption de l’IA par secteur](/fr/data/adoption-ia-entreprise) donnent un point de comparaison externe.

**2. Poser les règles avant d'inviter.** Pour Enterprise, OpenAI recommande de configurer le SSO et le SCIM avant d'ouvrir l'accès largement, et de désactiver la création automatique de comptes si vous gérez les accès par l'annuaire ([quickstart Enterprise](https://help.openai.com/en/articles/20001264-chatgpt-enterprise-admin-quickstart)). Signez le DPA et écrivez une charte courte, qui dit ce qui peut entrer dans ChatGPT, ce qui n'y entre jamais, et qui peut accéder aux conversations.

**3. Ouvrir les connecteurs un par un.** Chaque connecteur ouvert donne à l'assistant l'accès à une source de données. Ouvrez ceux dont une équipe a vraiment besoin, et vérifiez que l'assistant ne voit que ce que l'utilisateur voit déjà.

**4. Repérer les processus qui méritent un agent.** Après quelques semaines, cherchez les tâches qui reviennent sans cesse, comme le même copier-coller entre deux outils. C’est un bon candidat pour un agent dédié. La [checklist du POC à la production](/fr/resources/articles/poc-agent-ia-production) vous aide à cadrer le projet.

Après le déploiement, évaluez le retour sur investissement pour les tâches repérées.

## Dans quels cas choisir ChatGPT Enterprise ?

Une seule des six situations suivantes justifie de contacter l’équipe commerciale d’OpenAI. Si aucune ne s’applique, ChatGPT Business suffit.

1. Votre organisation dépasse 200 personnes.
2. Vous devez gérer les comptes depuis l'annuaire, avec SCIM.
3. Vous exigez un stockage ou une inférence en Europe.
4. Vous achetez par virement, bon de commande ou paiement à terme, ou vous voulez le Zero Data Retention.
5. Vous avez besoin de journaux pour la conformité, d'une liste d'adresses IP autorisées ou de rôles personnalisés.
6. Votre client ou votre RSSI impose des exigences de conformité en matière de sécurité que seule l’offre Enterprise couvre.

Cette grille synthétise les pages officielles consultées le 11 novembre 2026. OpenAI ne la publie pas.

## FAQ

### Quelle différence entre ChatGPT Business et ChatGPT Enterprise ?

Le 11 novembre 2026, le tableau comparatif d'OpenAI comptait 84 lignes, dont 55 identiques et 29 différentes. Enterprise avait l’exclusivité de 16 fonctions. Pour une ETI, les critères décisifs sont le SCIM, le contrôle d'accès basé sur des rôles, la résidence des données en Europe, le journal d'audit des conversations via la Compliance API et l'achat sur facture via l'équipe commerciale. Business reste en libre-service, payé par carte, pour des équipes de 2 à 200 personnes.

### Combien coûte ChatGPT Business par siège en 2026 ?

Au 11 novembre 2026, le siège Standard coûte 20 $ par mois en facturation annuelle ou 25 $ en mensuel, hors taxes. Le siège Premium coûte 100 $ en annuel ou 125 $ en mensuel. Au prix catalogue, 50 sièges Standard en annuel reviennent à 12 000 $ par an. Le prix d'Enterprise n'est pas public et passe par l'équipe commerciale d'OpenAI.

### ChatGPT Plus ou Business pour une équipe ?

ChatGPT Business s’adresse aux équipes qui ont besoin d’au moins deux sièges, Standard ou Premium. Par défaut, OpenAI n’utilise pas les données de Business pour entraîner ses modèles.

### ChatGPT Enterprise est-il le meilleur choix pour déployer l'IA dans toute l'entreprise ?

Pas toujours. Si aucune des six situations ci-dessus n'est la vôtre, ChatGPT Business suffit. Pour une tâche précise et répétitive dans un outil interne, un agent sur mesure branché sur cet outil fait mieux qu'un assistant généraliste. Et si votre entreprise vit déjà dans Microsoft 365, Copilot reste une option sensée.

### OpenAI entraîne-t-il ses modèles sur les données de ChatGPT Business ou Enterprise ?

Pas par défaut. OpenAI n'entraîne pas ses modèles sur les données de Business ou d'Enterprise sans accord exprès, et peut signer un DPA, l'avenant RGPD, pour les deux offres. Les pages d’OpenAI se contredisent sur la personne qui fixe la durée de conservation. Faites préciser ce point par écrit avant de signer.

### ChatGPT peut-il stocker les données de l’entreprise en Europe ?

Oui, avec Enterprise. Le centre d'aide réserve le stockage en Europe (EEE et Suisse) aux clients API éligibles et aux « nouveaux » clients ChatGPT Enterprise ou Edu. Business n'est pas sur la liste. Comme aucune migration d'un espace existant n'est décrite, choisissez la résidence à la création de l'espace Enterprise.

Vous déployez ChatGPT et voulez savoir où un agent sur mesure ferait la différence ? [Prenez rendez-vous](https://cal.com/stangirard/thevibecompany).
