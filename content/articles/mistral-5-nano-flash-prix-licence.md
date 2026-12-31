---
title: "Mistral 5 Nano et Flash : prix API, benchmarks et licence"
seoTitle: "Mistral 5 Nano et Flash : prix API, benchmarks et licence"
seoDescription: "Mistral 5 Nano et Flash (17 déc. 2026) : prix API (0,105 $ et 0,21 $/MTok), benchmarks DeepSeek, matériel GPU et seuil de 1 Md$ de la licence."
slug: mistral-5-nano-flash-prix-licence
translationKey: mistral-5-nano-flash
language: fr
summary: "Sortie de Mistral 5 Nano et Flash le 17 décembre 2026 : tarifs API, benchmarks face à DeepSeek V4.1, matériel GPU et clause de 1 milliard de dollars de la licence."
publishedAt: 2026-12-23
complexity: intermediate
topics: AI Agents, Engineering, Open Source
author: stan-girard
coverImage: /images/resources/mistral-5-nano-flash/cover.webp
coverAlt: "Comparatif Mistral 5 Nano et Flash : tarifs API, benchmarks et licence open-weight"
ogImage: /images/resources/mistral-5-nano-flash/cover.webp
---

Mistral 5 Nano et Mistral 5 Flash, publiés en Public Preview le 17 décembre 2026 par Mistral AI, coûtent 0,105 $ et 0,21 $ par million de tokens (MTok) en entrée. Ces deux modèles Mixture-of-Experts à poids ouverts restent gratuits à auto-héberger sous 1 milliard de dollars de chiffre d'affaires annuel. Au-delà, une licence commerciale s'impose.

*Mis à jour le 23 décembre 2026.*

## Que changent Mistral 5 Nano et Flash dans la gamme Mistral ?

Mistral AI a publié les deux modèles le même jour, d'après [son annonce officielle](https://mistral.ai/news/mistral-5/) (lue le 23 décembre 2026). Leur surnom maison : les « NemoChonks ». Ils arrivent 10 semaines après Mistral Large 4.

Le préentraînement a été mené avec NVIDIA, au sein de la Nemotron Coalition. Mistral a ensuite assuré le post-entraînement.

Les deux modèles reposent sur une architecture Mixture-of-Experts (MoE), où seule une fraction des paramètres s'active à chaque token. Nano compte 95,2 milliards de paramètres, dont 6,7 milliards actifs. Flash monte à 422,1 milliards, dont 24,1 milliards actifs.

Le reste est commun : entrées texte et image, contexte de 1 million de tokens (jusqu'à 256k tokens en sortie selon la [note de version](https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview)), appel de fonctions, sorties structurées, traitement par lots. L'effort de raisonnement se règle sur Low, High (par défaut) ou Max.

- **Mistral 5 Nano (`mistral-5-nano`, Public Preview)** : 95,2 milliards de paramètres (6,7 milliards actifs), contexte de 1 M tokens et 256k tokens en sortie, 0,105 $ / MTok en entrée (0,0125 $ en cache) et 0,30 $ en sortie, auto-hébergement sur 1x H100 ou 1x H200 (FP8).
- **Mistral 5 Flash (`mistral-5-flash`, Public Preview)** : 422,1 milliards de paramètres (24,1 milliards actifs), contexte de 1 M tokens et 256k tokens en sortie, 0,21 $ / MTok en entrée (0,025 $ en cache) et 0,60 $ en sortie, auto-hébergement sur 8x H100, 4x H200, 2x B200 ou 2x B300.

Le tokenizer n4-v6 (environ 262 000 entrées de vocabulaire) couvre une cinquantaine de langues, selon les fiches Hugging Face de [Nano](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/raw/main/README.md) et de [Flash](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview/raw/main/README.md) (lues le 23 décembre 2026).

Pour [déployer des agents IA en production](/fr/agents-ia-production), ce socle commun simplifie le choix. Seuls le prix, la taille et le matériel varient.

## Combien coûtent Mistral 5 Nano et Flash à l'API et en auto-hébergement ?

La [page tarifs de Mistral](https://docs.mistral.ai/inference/pricing) (lue le 23 décembre 2026) affiche des prix de Public Preview. Nano coûte 0,105 $ par MTok en entrée et 0,30 $ en sortie. Flash est à 0,21 $ et 0,60 $.

Le ratio est exact. Flash coûte deux fois Nano sur chaque ligne, cache compris. La tâche justifie-t-elle de doubler la facture ? Tout l'arbitrage est là.

Pour un traitement des données sur un endpoint régional (UE), la grille applique une majoration de 10 %. La même page référence aussi quatre modèles tiers à poids ouverts, dont deux dans cette tranche de prix : DeepSeek V4.1 Flash 1017 (0,30 $ en entrée, 0,007 $ en cache, 1,20 $ en sortie) et GLM 5.3 Flash (0,15 $, 0,03 $ en cache, 0,50 $).

Mistral 5 Flash est donc moins cher que DeepSeek en entrée comme en sortie. DeepSeek garde le cache le moins cher. Nano passe sous GLM 5.3 Flash partout.

Face à un modèle fermé, les [tarifs de l'API Claude en entreprise](/fr/resources/articles/claude-api-prix-acces-entreprise) servent de point de comparaison.

Reste l'auto-hébergement. Nano tourne sur 1x H100 ou 1x H200 en FP8, avec une précision native MXFP4. Un seul GPU suffit.

Flash change d'échelle. Sa fiche exige 8x H100, 4x H200, 2x B200 ou 2x B300. Mistral recommande son fork de vLLM pour l'inférence.

Un chiffre manque. La documentation ne donne pas la VRAM en gigaoctets.

## Que valent Mistral 5 Nano et Flash face à DeepSeek V4.1 et GLM-5.3 ?

Les fiches Hugging Face reprennent les mesures d'Artificial Analysis, au niveau d'effort Max. Sur l'Intelligence Index v5.0.2, Flash obtient 40,4. DeepSeek V4.1 Flash 1214 est à 40,6. Quasi-égalité, donc. Amazon Ergo 1.1T suit à 38,0.

Nano atteint 35,6. Il devance Inkling 2 Small 594B (30,7), Qwen3.8-Flash-Next 125B (28,2) et Qwen4 35B A3B (24,7).

| Benchmark (Artificial Analysis) | Mistral 5 Flash | DeepSeek V4.1 Flash 1214 | GLM-5.3 |
|---|---|---|--- |
| Intelligence Index v5.0.2 | 40,4 | 40,6 | 31,3 |
| AA-Briefcase v1.1 | 58,7 | 56,8 | 49,9 |
| AutomationBench-AA | 71,4 | 73,4 | 62,2 |
| GDP.pdf | 27 | 22,8 | 11,2 |
| CritPt v2 Hard | 53,5 | 42,0 | 33,5 |
| AA-Omniscience v1.1 Non-hallucination | 54,9 | 35,8 | 61,1 |
| Terminal-Bench 4.1 | 44,4 | 53,0 | 40,9 |
| FrontierCode 2.0-AA | 24,9 | 28,4 | 21,6 |
| HLE-Diamond | 32,7 | 33,1 | 17,9 |
| Coding Agent Index v2.1 | 43,1 | 49,0 | 40,1 |
| Cyber Index v1 (préliminaire) | 65,0 | 56,8 (version 1017) | 36,4 |

Face à DeepSeek V4.1 Flash 1214, Flash prend l'avantage sur la fiabilité des réponses (54,9 contre 35,8 en non-hallucination, même si GLM-5.3 monte à 61,1) et sur CritPt v2 Hard (53,5 contre 42,0). Il mène aussi sur AA-Briefcase (58,7) et GDP.pdf (27).

Le code agentique raconte autre chose. Sur le Coding Agent Index v2.1, DeepSeek V4.1 Flash 1214 mène 49,0 à 43,1. Chaque modèle y tourne dans son harnais par défaut : Mistral Vibe pour Flash, DeepSeek Harness pour son rival.

Terminal-Bench 4.1 confirme l'écart. Dans l'Intelligence Index d'Artificial Analysis, DeepSeek obtient 53,0 contre 44,4. Dans le Coding Agent Index, avec harnais, le sens reste le même : 54,0 contre 47,0. GLM-5.3 (OpenCode) reste derrière, à 40,1. Nano marque 31,1, sous GLM-5.3-Flash 320B (36,8).

Mistral cite aussi des évaluations à l'aveugle de Surge AI, en code agentique. Flash y obtient 68 % de victoires face à Kimi K3.1 et 64 % face à DeepSeek-Flash-4.1-1214. Ce résultat va à rebours de l'indice d'Artificial Analysis. Les deux se lisent ensemble.

Viennent enfin les chiffres internes. Sur 200 pull requests fusionnées du monorepo de Mistral, écartées de l'entraînement, le Pass@1 passe de 6 % (Devstral 2) à 60 % (Mistral Large 4, octobre 2026), puis à 77 % (Mistral 5 Flash). Sur ce même jeu, Nano dépasse aussi Mistral Large 4 tout en tournant plus de 15 fois plus vite, selon Mistral.

Sur 301 tâches multi-tours, Flash gagne 45 points de pourcentage sur Mistral Large 4, et Nano s'approche de Flash tout en devançant DeepSeek. Ces évaluations viennent de l'éditeur. À vérifier sur vos propres dépôts.

## Pourquoi la cybersécurité défensive sur un seul GPU change-t-elle la donne ?

Artificial Analysis publie un Cyber Index v1, encore préliminaire. Il mesure la sécurité défensive à partir du code source. Flash y obtient 65,0. Nano suit à 64,4.

L'écart est infime. Or Nano tient sur un seul H100 ou H200.

Le détail va dans le même sens. Nano marque 68,3 sur CWE-Bench-AA, 41,6 sur DeepsecBench-AA (F2) et 83,2 sur CyberGym-E2E-AA. Flash affiche 67,5, 45,2 et 82,4.

Les concurrents sont plus loin. DeepSeek V4.1 Flash 1017 obtient 56,8, GLM-5.3-Flash 49,9 et GLM-5.3 36,4.

Une revue de code orientée sécurité peut tourner sur une machine que l'entreprise contrôle, sans que le code source quitte son périmètre. Pour [sécuriser un produit avec des agents IA](/fr/agents-ia-securite-produit), le matériel d'entrée se résume à un GPU.

Côté offensif, le cadre diffère. Selon Mistral, Flash et Nano refusent plus de requêtes cyber malveillantes que tout autre modèle frontier à poids ouverts, sur CyberSecEval 4, StrongREJECT (cyber) et JailbreakBench (cyber).

Le red teaming et les tests d'intrusion légitimes passent par le Cyber Program de Mistral. Il est réservé aux partenaires validés après une procédure KYC (Know Your Customer). Un projet de [pentest IA automatisé](/fr/resources/articles/pentest-ia-automatise) doit prévoir cette étape.

## Quelles entreprises doivent négocier la licence Mistral 5 Open-Weight ?

Le fichier [LICENSE.md](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview/raw/main/LICENSE.md) (lu le 23 décembre 2026) décrit la Mistral 5 Ecosystem Open-Weight License. C'est une licence MIT modifiée. L'usage est gratuit, commercial ou non.

Les [licences des modèles open-weight](/fr/data/modeles-open-weight) varient selon les éditeurs.

La Section 2 pose deux exceptions, qui couvrent le modèle comme ses œuvres dérivées.

- Le licencié, ou l'un de ses affiliés, exploite une activité de Model-as-a-Service (MaaS).
- Le chiffre d'affaires cumulé du licencié et de ses affiliés dépasse 1 milliard de dollars, ou l'équivalent dans une autre devise, sur 12 mois consécutifs.

Dans ces deux cas, une licence commerciale distincte doit être signée avec Mistral. Aucun barème public n'existe.

Le périmètre compte. Le seuil vise le licencié et ses affiliés réunis. Une filiale modeste d'un grand groupe bascule donc du côté payant.

Les exemptions sont précises. La définition du MaaS exclut les produits finaux dont les capacités du modèle sont seulement intégrées à des fonctions ou à des harnais donnés. Elle exclut aussi le simple relais de requêtes vers des modèles hébergés par des tiers.

La Section 3 ajoute deux cas. Les tests, évaluations et benchmarks internes temporaires sont exemptés, tant qu'aucun tiers n'y accède. Tout usage via les produits officiels de Mistral, API comprise, sort aussi du périmètre.

Pour une PME ou une ETI, la lecture est simple. Sous le seuil et sans activité d'hébergement de modèles, rien à négocier. Ce résumé ne remplace pas une lecture juridique du texte.

## Quels cas d'usage confier à Nano, à Flash ou à un modèle fermé ?

Voici une lecture des chiffres publiés par Mistral, sans test maison.

- Haut volume, latence serrée ou revue de sécurité interne : Nano.
- Agents de code, contexte de 1 million de tokens ou exigence de souveraineté : Flash.
- Code agentique en terminal : comparer avec DeepSeek V4.1 Flash 1214, en tête du Coding Agent Index.
- Tâches les plus exigeantes : évaluer en parallèle un modèle fermé comme [Claude Opus 5.6](/fr/resources/articles/claude-opus-5-6) ou [GPT-6.3 Astra](/fr/resources/articles/gpt-6-3-astra). Les tableaux cités ici ne les couvrent pas.

Deux réserves s'imposent. Les deux modèles sont en Public Preview. Mistral promet d'autres améliorations, sans date de disponibilité générale.

Les fiches fixent aussi une limite d'usage. Les modèles ne sont pas conçus pour le diagnostic médical, le conseil juridique ou d'autres décisions à fort enjeu sans revue humaine.

## En bref : Mistral 5 Nano ou Flash ?

Mistral 5 Nano coûte 0,105 $ par MTok en entrée et 0,30 $ en sortie ; il s'adresse aux équipes qui traitent de gros volumes ou veulent un modèle de sécurité défensive sur un seul GPU. Mistral 5 Flash coûte 0,21 $ et 0,60 $ ; il vise les agents de code et les contextes longs, pour les entreprises sous 1 milliard de dollars de chiffre d'affaires qui veulent auto-héberger sans licence payante.

## FAQ

### Quelle est la dernière version des modèles Mistral ?

Mistral 5 est la génération la plus récente. Mistral AI a publié Mistral 5 Nano et Mistral 5 Flash en Public Preview le 17 décembre 2026, 10 semaines après Mistral Large 4. Les deux modèles ont été préentraînés avec NVIDIA, puis post-entraînés par Mistral.

### Mistral 5 est-il gratuit pour un usage commercial ?

Oui, dans la plupart des cas. La licence de Mistral 5 autorise l'usage commercial gratuit des poids. Deux exceptions exigent un accord payant avec Mistral : exploiter une activité de Model-as-a-Service, ou dépasser 1 milliard de dollars de chiffre d'affaires cumulé avec ses affiliés sur 12 mois consécutifs.

### Quelle est la différence entre Mistral 5 Nano et Mistral 5 Flash ?

Mistral 5 Nano compte 95,2 milliards de paramètres, dont 6,7 milliards actifs. Mistral 5 Flash en compte 422,1 milliards, dont 24,1 milliards actifs. Flash coûte exactement le double à l'API et obtient 40,4 sur l'Intelligence Index d'Artificial Analysis, contre 35,6 pour Nano.

### Quel matériel GPU faut-il pour faire tourner Mistral 5 en local ?

Mistral 5 Nano exige 1x H100 ou 1x H200 en FP8, selon sa fiche Hugging Face. Mistral 5 Flash demande 8x H100, 4x H200, 2x B200 ou 2x B300. Mistral recommande son fork de vLLM pour Flash. La [fiche modèle de Mistral](https://docs.mistral.ai/models/mistral-5-flash) indique `N/A` pour la RAM GPU en gigaoctets.

### Où accéder à Mistral 5 et quel est son statut ?

Mistral 5 Nano et Flash sont en Public Preview sur l'API Mistral, sous les identifiants `mistral-5-nano` et `mistral-5-flash`. Les poids sont publiés sur Hugging Face. Les deux modèles sont aussi accessibles sur OpenRouter et pour tous les utilisateurs payants de [Mistral Vibe](/fr/resources/articles/mistral-vibe). Aucune date de disponibilité générale n'est annoncée.

Un arbitrage entre Mistral 5 Nano, Flash et un modèle fermé à cadrer ? [Réserver un échange avec The Vibe Company](https://cal.com/stangirard/thevibecompany).
