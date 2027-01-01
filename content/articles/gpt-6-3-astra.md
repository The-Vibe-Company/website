---
title: "GPT-6.3 Astra : ce qui change et pourquoi je l'utilise"
seoTitle: "GPT-6.3 Astra : ce qui change et pourquoi je l'utilise"
seoDescription: "GPT-6.3 Astra, sorti le 11 décembre 2026 : mode persistant, quotas ChatGPT triplés, prix API inchangé, mesures indépendantes et qui doit basculer."
slug: gpt-6-3-astra
language: fr
summary: "GPT-6.3 Astra apporte un mode persistant, un usage triplé dans ChatGPT Plus, Pro et Business et un prix par token inchangé. Les réglages, le vrai calcul du coût, la mesure indépendante d'Artificial Analysis et mon avis après usage quotidien."
publishedAt: 2026-12-15
complexity: intermediate
topics: AI Adoption, AI Agents, Engineering
author: stan-girard
coverImage: /images/resources/gpt-6-3-astra/cover.webp
coverAlt: "Illustration de l'article GPT-6.3 Astra, nouveau modèle d'OpenAI"
ogImage: /images/resources/gpt-6-3-astra/cover.webp
---

GPT-6.3 Astra est le nouveau modèle phare d'OpenAI, c'est-à-dire le programme d'IA qui répond dans ChatGPT. Sorti le 11 décembre 2026, il apporte un mode persistant capable de travailler seul pendant des heures et un usage triplé pour les abonnés Plus, Pro et Business. Pour les développeurs, le prix par token ne bouge pas. Je l'utilise tous les jours.

OpenAI annonce les meilleurs scores pour le coût par tâche le plus bas. Une mesure indépendante confirme l'économie, mais elle relève aussi davantage de réponses fausses données avec assurance. Et ce modèle arrive moins d'un mois après son prédécesseur.

Faut-il basculer ? Oui, pour coder dans Codex avec un abonnement Plus, Pro ou Business. Prévoyez une vérification quand vos réponses doivent être exactes sur des faits.

*Mis à jour le 15 décembre 2026.*

## Qu'est-ce que GPT-6.3 Astra, sorti le 11 décembre 2026 ?

OpenAI présente GPT-6.3 Astra comme son nouveau modèle phare, destiné aux travaux les plus difficiles. [L'annonce d'OpenAI](https://openai.com/index/introducing-gpt-6-3-astra/) le déploie depuis le 11 décembre 2026 dans ChatGPT et dans Codex pour les abonnés Plus, Pro, Business, Edu et Enterprise. Codex est l'agent de programmation d'OpenAI, proposé en application et en ligne de commande.

Les développeurs y accèdent aussi par l'API, l'interface qui permet à un logiciel d'appeler le modèle. Son identifiant est `gpt-6.3-astra`.

Le calendrier surprend. GPT-6.2 Astra était sorti moins d'un mois plus tôt, note [The Decoder](https://the-decoder.com/openai-launches-gpt-6-3-astra-with-direct-audio-video-processing-and-a-day-long-persistent-mode/).

Dans l'application de bureau ChatGPT, vous choisissez le modèle sous la zone de message. Dans Codex, passez par le sélecteur de modèle de l'application, ou tapez `/model` dans l'outil en ligne de commande.

La [fiche du modèle](https://developers.openai.com/api/docs/models/gpt-6.3-astra) annonce une fenêtre de contexte de 1 050 000 tokens. Un token est un fragment de mot, l'unité que le modèle lit, écrit et facture. La fenêtre de contexte est la quantité de texte qu'il peut prendre en compte dans une même requête.

## Quelles nouveautés changent le travail au quotidien ?

D'après OpenAI, Astra suit mieux les habitudes d'un projet de code, dessine de meilleurs sites et comprend directement le son et la vidéo. Ces affirmations, comme tous les chiffres d'OpenAI cités ici, viennent du vendeur lui-même.

**Code.** Selon l'annonce, Astra respecte mieux les conventions d'un projet et juge mieux quand solliciter un développeur. Si un test refuse de se lancer, il a plus de chances d'enquêter et de régler le problème seul.

**Design web.** Sur 855 demandes de sites, les évaluateurs ont préféré les sites de GPT-6.3 Astra à ceux de GPT-6.2 Astra dans près de quatre comparaisons sur cinq, toujours selon OpenAI. La [page des nouveautés](https://learn.chatgpt.com/docs/whats-new/gpt-63-astra.md) parle d'un style visuel plus distinctif.

**3D et ingénierie.** OpenAI met en avant une meilleure compréhension visuelle en 3D. L'éditeur cite la conversion de modèles 3D en plans techniques 2D et le tracé de circuits imprimés complexes.

**Audio et vidéo.** Le modèle traite le son directement sous forme de tokens, sans transcription préalable. Il capte ainsi un changement de ton ou un bruit de fond qu'une transcription laisse échapper. Il encode aussi les images d'une vidéo ensemble, ce qui consomme moins de tokens.

**Vitesse.** Dans l'API, OpenAI sert les modes standard et rapide 25 % plus vite.

## Que fait le mode persistant de GPT-6.3 Astra ?

Le mode persistant donne à Astra plus de temps sur une seule demande que le réglage d'effort le plus élevé. L'effort de raisonnement est le curseur qui fixe combien le modèle réfléchit avant de répondre, de `low` à `max`. En mode persistant, écrit OpenAI, Astra peut travailler seul pendant des heures, parfois plus d'une journée.

Sur ce point, mon avis est net. « Le persistent mode, il est incroyable : tu lui donnes l'objectif et il le fait. »

Un exemple : j'ai demandé à Astra, en mode persistant, de dupliquer en entier [le site et l'application](/fr/developpement-application-ia-sur-mesure) d'un logiciel pour une profession médicale. Il a travaillé toute la nuit. « Le projet était magnifique, super complet. » L'authentification fonctionnait, l'envoi d'e-mails aussi. La modélisation des dents marchait très bien.

J'ai aussi demandé à Astra d'ajouter des fonctionnalités dans [Armada](/fr/portfolio/armada), l'outil de mon équipe qui lance des agents de code, avec la consigne de s'arrêter une fois le problème résolu.

Pour l'activer dans Codex, deux gestes suffisent :

1. Choisissez GPT-6.3 Astra dans l'application de bureau ChatGPT.
2. Cliquez sur le bouton infini (∞), à côté du curseur de raisonnement.

Dans l'API Responses, le raisonnement persistant est en bêta et laisse jusqu'à 24 heures par requête. La fiche du modèle demande alors de ne préciser aucun effort de raisonnement.

OpenAI mesure l'effet de ce temps supplémentaire sur deux de ses évaluations internes. Avec jusqu'à 24 heures par problème, l'éditeur rapporte 78,5 % de réussite sur des problèmes de recherche mathématique encore ouverts quand ils ont été posés, contre 67,3 % à l'effort max.

La mesure indépendante est plus sobre. Voici les chiffres d'Artificial Analysis, cités par The Decoder le 11 décembre 2026. L'Intelligence Index est son indice de capacités générales.

| Mesure Artificial Analysis | Effort max (Max) | Mode persistant |
| --- | --- | --- |
| Intelligence Index | 64 | 63 |
| Coût | référence | trois fois plus cher (x3) |
| Tokens de sortie par tâche | environ 45 000 | environ 83 000 |
| FrontierCode-AA 2.0 (Codex avec GPT-6.3 Astra) | 45 | 48 |

Le gain le plus net concerne donc le code. Artificial Analysis a souvent fixé des délais inférieurs à 24 heures. Sa mesure ne couvre pas les sessions les plus longues.

OpenAI recommande ce mode quand vous avez un objectif clair en tête, pour laisser Astra gérer les essais et les erreurs. Son [guide du modèle](https://developers.openai.com/api/docs/guides/latest-model) ajoute un conseil pour les tâches sans supervision : définir la façon de vérifier le résultat. À trois fois le coût de l'effort max, réservez-le aux tâches dotées d'un objectif net et d'un contrôle vérifiable.

Le [mode plan de Claude Code](/fr/resources/articles/claude-code-mode-plan) suit la logique inverse : l'agent propose un plan et attend votre feu vert. Si vous lancez plusieurs longues sessions à la fois, un [orchestrateur IA](/fr/resources/articles/orchestrateur-ia-agents) devient utile pour découper le travail et vérifier la direction.

## Combien coûte Astra en API et dans ChatGPT ?

Dans l'API, le prix par token reste celui de GPT-6.2 Astra. Ce qui baisse, d'après OpenAI comme d'après Artificial Analysis, c'est le coût par tâche.

Les prix publiés par OpenAI, par million de tokens :

- 8 $ en entrée ;
- 0,40 $ en entrée mise en cache ;
- 40 $ en sortie.

Un seuil mérite votre attention. Au-delà de 272 000 tokens en entrée, la fiche du modèle applique un tarif long contexte à toute la requête : 16 $ en entrée, 0,80 $ en cache et 60 $ en sortie.

Le coût par tâche, lui, dépend du volume de texte produit. Artificial Analysis mesure 6,13 $ par tâche contre 26,54 $ pour Claude Fable 5.2, soit environ un quart, avec environ six fois moins de tokens de sortie.

OpenAI va dans le même sens. Un benchmark est un test standardisé qui note un modèle sur une série de tâches. Sur Terminal-Bench 4.1, un benchmark de code en autonomie, l'éditeur affiche 4,40 $ par tâche pour Astra contre 49,98 $ pour Fable. Il affirme aussi qu'à effort medium, le réglage le plus courant au quotidien, Astra obtient les meilleurs scores et le coût par tâche le plus bas sur ses benchmarks clés.

Côté abonnements, OpenAI triple l'usage de GPT-6.3 Astra par rapport à GPT-6.2 Astra pour ChatGPT Plus, Pro et Business. Edu et Enterprise ne figurent pas dans cette phrase de l'annonce. The Decoder relève une zone grise : l'annonce ne dit pas si les abonnés peuvent réellement consommer plus de tokens, ou si le nouveau plafond tient compte de l'efficacité du modèle.

De mon côté, je retiens deux choses : l'abonnement permet d'utiliser le modèle trois fois plus qu'avant, et il revient moins cher. Moins cher par tâche, s'entend : le prix de l'API n'a pas baissé. Cette baisse du coût par tâche, « ça fait très très plaisir ».

Pour situer ces montants face à un outil concurrent, voyez le [prix de Claude Code](/fr/resources/articles/claude-code-prix) pour une équipe.

## Face à Gemini 4 Neon et Claude Fable 5.2, où se situe GPT-6.3 Astra ?

Astra se classe deuxième à l'indice d'Artificial Analysis, derrière Claude Fable 5.2 d'Anthropic et devant Gemini 4 Neon de Google. Son coût par tâche est proche de celui de Neon. Pour comparer GPT, Claude et Gemini à [Grok 5, sorti en bêta le 31 décembre 2026](/fr/resources/articles/grok-5), consultez les benchmarks.

| Modèle | AA Intelligence Index (The Decoder, 11/12/2026) | Coût par tâche AA | Terminal-Bench 4.1 selon OpenAI (score, coût par tâche) |
| --- | --- | --- | --- |
| GPT-6.3 Astra | 64 (effort max) | 6,13 $ | 67,3 %, 4,40 $ |
| Claude Fable 5.2 | 65 | 26,54 $ | 65,8 %, 49,98 $ |
| Gemini 4 Neon | 62 | 6,44 $ | 61,2 %, 5,82 $ |

Les deux colonnes centrales viennent d'Artificial Analysis, cité par The Decoder le 11 décembre 2026.

Le revers figure dans la même mesure. AA-Omniscience est un test qui récompense un modèle quand il s'abstient et pénalise ses mauvaises réponses. Sur ce test, le taux d'hallucination d'Astra, c'est-à-dire sa tendance à affirmer une réponse fausse plutôt qu'à s'abstenir, atteint 64 %. Il monte de 5 points. C'est plus que GPT-6.2 Astra et que Claude Fable 5.2 (59 %). La raison, selon Artificial Analysis : Astra en sait un peu moins que son prédécesseur, mais s'abstient moins souvent. Il se trompe donc plus souvent avec assurance.

Le classement change aussi avec l'outil. Au Coding Agent Index d'Artificial Analysis, Codex avec GPT-6.3 Astra obtient 55 points et la cinquième place. Il reste derrière Antigravity CLI avec Neon (59) et Claude Code avec Fable (58).

Google a présenté Gemini 4 Neon le 18 novembre 2026 pour le code complexe, le raisonnement analytique et les usages d'entreprise en production. Je l'avais trouvé excellent, lui aussi, avant de faire d'Astra mon modèle de tous les jours.

Pour le choix d'un abonnement d'équipe, le comparatif [Claude ou ChatGPT en entreprise](/fr/resources/articles/claude-vs-chatgpt-entreprise) prend le relais.

## Faut-il passer à GPT-6.3 Astra dans votre équipe ?

Oui, si vous codez dans Codex avec un abonnement Plus, Pro ou Business. Gardez une vérification si vos réponses doivent être exactes sur des faits.

**Vous codez dans Codex.** Basculez. Avec Plus, Pro ou Business, l'usage est triplé par rapport à GPT-6.2 Astra, et le changement se fait dans le sélecteur de modèle.

**Vous appelez l'API.** La migration tient en une ligne : remplacez `gpt-6.2-astra` par `gpt-6.3-astra`. La plupart des autres réglages peuvent rester, d'après le guide d'OpenAI. Dans Codex, une commande migre le projet :

```
$openai-docs migrate this project to gpt-6.3-astra
```

Astra ne prend en charge ni le mode Pro ni le mode Ultrafast. Si vous aviez réglé `mode` sur `"pro"`, retirez ce paramètre. Passez aussi `service_tier` de `"ultrafast"` à `"fast"`. OpenAI conseille ensuite de tester le nouveau modèle par des évaluations sur des entrées représentatives de votre application. C'est la discipline qu'exigent des [agents IA en production](/fr/agents-ia-production).

**Vos réponses doivent être exactes.** Vérifiez-les. Astra se trompe plus souvent avec assurance que Claude Fable 5.2 sur AA-Omniscience : relisez tout ce qui relève du factuel, une réponse juridique par exemple.

Pour ma part, le choix est fait. « Maintenant, je daily drive GPT-6.3 Astra » : il est devenu mon modèle principal. Pour la méthode, voyez l'article sur l'[agentic engineering](/fr/resources/articles/agentic-engineering-equipe-agents).

## FAQ

### GPT-6.3 Astra est-il gratuit ?

L'annonce d'OpenAI du 11 décembre 2026 cite les formules Plus, Pro, Business, Edu et Enterprise pour ChatGPT et Codex. Elle ne dit rien d'un accès gratuit.

### Quel est le prix de GPT-6.3 Astra en API ?

GPT-6.3 Astra coûte 8 $ par million de tokens en entrée, 0,40 $ en entrée mise en cache et 40 $ en sortie, comme GPT-6.2 Astra. Au-delà de 272 000 tokens en entrée, la requête entière passe à 16 $, 0,80 $ et 60 $.

### Quelle différence avec GPT-6.2 Astra ?

GPT-6.3 Astra ajoute le mode persistant et la compréhension directe de l'audio et de la vidéo. OpenAI triple aussi son usage dans ChatGPT Plus, Pro et Business et le sert 25 % plus vite dans l'API, au même prix par token.

### Où activer le mode persistant ?

Dans Codex, choisissez GPT-6.3 Astra dans l'application de bureau ChatGPT, puis cliquez sur le bouton infini (∞) à côté du curseur de raisonnement. Dans l'API Responses, le raisonnement persistant est en bêta.

### Quelle est la fenêtre de contexte de GPT-6.3 Astra ?

La fenêtre de contexte de GPT-6.3 Astra est de 1 050 000 tokens, pour une sortie maximale de 128 000 tokens, selon la fiche du modèle publiée par OpenAI. Ses connaissances s'arrêtent au 18 mai 2026.

Passez à GPT-6.3 Astra si votre équipe code dans Codex ou appelle déjà l'API : le prix par token est le même et le coût par tâche baisse. Gardez une relecture humaine là où une erreur factuelle coûte cher. The Vibe Company, mon [agence IA à Paris](/fr/agence-ia-paris), construit des agents IA et des logiciels pour les PME et ETI françaises, avec des projets de 10 000 € à 300 000 ou 400 000 € selon le périmètre.

Pour choisir le modèle à confier à vos agents, [réservez un échange avec moi](https://cal.com/stangirard/thevibecompany).
