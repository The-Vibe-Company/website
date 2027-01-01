---
title: "Grok 5 : sortie en bêta, accès, prix et benchmarks comparés"
seoTitle: "Grok 5 : sortie en bêta, accès, prix et benchmarks comparés"
seoDescription: "Grok 5 est sorti en bêta le 31 décembre 2026 : qui peut l’utiliser, le prix de l’API, son score de 60 chez Artificial Analysis et face à Claude et GPT."
slug: grok-5
translationKey: grok-5
language: fr
summary: "SpaceX Super Intelligence a sorti Grok 5 en bêta. Accès, prix, benchmarks et intérêt pour une entreprise face à Claude, GPT et Gemini."
publishedAt: 2026-12-31
dateModified: 2027-01-01
complexity: beginner
topics: AI Models, AI News, xAI
author: stan-girard
coverImage: /images/resources/grok-5/cover.webp
coverAlt: "Capsule métallique derrière une plaque de verre, observée à la loupe"
ogImage: /images/resources/grok-5/cover.webp
---

Grok 5 est sorti en bêta le 31 décembre 2026 chez SpaceX Super Intelligence. Les testeurs de la bêta fermée et les abonnés Ultra peuvent l’essayer. SpaceX réserve l’API à certaines équipes en entreprise. Avec 60 points chez Artificial Analysis, Grok se classe derrière Claude Opus 5.6, Claude Fable 5.2 et GPT-6.3 Astra.

La bêta reste fermée. Vous pouvez très bien voir Grok dans le menu et chercher en vain son nom dans l’API. Pour confier une correction de code à un agent, vérifiez d’abord l’accès de votre équipe, puis le coût par tâche.

*Mis à jour le 1er janvier 2027.*

## Qu’est-ce que Grok 5 ?

Dans son [annonce officielle](https://x.ai/news/grok-5), SpaceX présente Grok 5 comme son nouveau modèle de pointe pour le code, l’ingénierie et le travail intellectuel. Ce modèle d’intelligence artificielle accepte du texte et des images.

Prenez un bug d’affichage. Vous pourriez joindre une capture d’écran au code et demander à Grok de proposer une correction. Il vous répond par écrit.

Dans une démonstration à l’échelle de Manhattan, SpaceX montre comment Grok 5 reconstitue plus de 45 000 bâtiments à partir de photos, de relevés lidar et de données municipales.

SpaceX décrit Grok 5 comme un « looped transformer » de 1 800 milliards de paramètres. Selon l’entreprise, l’entraînement a duré 11 jours et mobilisé 220 000 processeurs graphiques NVIDIA pour traiter 100 000 milliards de tokens.

Dans le [calendrier des sorties de modèles IA](/fr/data/sorties-modeles-ia), Grok 5 prend la suite de Grok 4.7, présenté le 21 septembre 2026. Le 31 décembre à 02:01, heure de Paris, [Elon Musk](https://x.com/elonmusk/status/2138440381725319215) annonce que quelques utilisateurs ont déjà accès à la bêta. [@SpaceXSI](https://x.com/SpaceXSI/status/2138737888007487986) officialise la sortie à 21:43.

## Qui peut utiliser Grok 5 aujourd’hui ?

La [page de la bêta](https://grok.com/grok-5-beta) donne accès à Grok 5 aux testeurs invités et aux abonnés Ultra. Vous avez déjà Ultra ? D’après [@grok](https://x.com/grok/status/2138743514615697896), vous pouvez choisir Grok 5 dans le sélecteur de modèles.

Le prix de [l’abonnement Ultra](https://grok.com/plans) est de 200 $ par mois. Sans Ultra, vous pouvez demander une invitation. Cliquez sur « Request beta », puis connectez-vous avec votre compte Grok. Une demande ne garantit pas l’accès. Selon [9to5Mac](https://9to5mac.com/2026/12/31/grok-5-beta-access/), les testeurs peuvent aussi essayer Grok dans Grok Build.

Pour vos [agents IA en production](/fr/agents-ia-production), c’est l’accès de votre équipe qui compte. Votre logiciel appelle le modèle par une interface, l’API. Ultra ne suffit pas.

SpaceX choisit les équipes qui participent à la bêta de l’API. Les autres ne voient pas `grok-5-beta`. Si votre entreprise est cliente, demandez l’accès à votre interlocuteur commercial.

## Combien coûte l’API de Grok 5 et quelle est sa fenêtre de contexte ?

D’après la [fiche de Grok 5](https://docs.x.ai/developers/models/grok-5-beta), SpaceX réduit de 50 % les prix de l’API pendant la bêta. Le tarif dépend de la longueur de votre demande, que SpaceX mesure en unités appelées tokens.

Sous le seuil de 256 000 tokens, le million de tokens envoyés passe de 2 $ à 1 $. Pour la réponse, le prix passe de 6 $ à 3 $ par million. Une partie de votre demande figure déjà en cache ? SpaceX facture cette partie 0,10 $ le million au lieu de 0,20 $.

Si le code joint fait atteindre 256 000 tokens à votre demande, les tarifs doublent dès ce seuil. La hausse s’applique à toute la requête, réponse comprise.

La fenêtre de contexte, elle, mesure la place disponible. SpaceX indique 576 000 tokens pour votre demande et la réponse réunies. Après la bêta, l’entreprise compte proposer un million de tokens au triple du tarif standard.

## Que valent les benchmarks de Grok 5 ?

[Artificial Analysis](https://artificialanalysis.ai/articles/grok-5) accorde 60 points à Grok 5 sur son Intelligence Index, que vous régliez l’effort de raisonnement sur high ou sur max. L’indice regroupe neuf évaluations. D’après l’organisme, Grok gagne 25 points par rapport à Grok 4.7.

Parmi les [benchmarks des modèles IA](/fr/data/benchmarks-modeles-ia), AA-Briefcase s’intéresse au travail intellectuel confié à des agents. Artificial Analysis y place Grok 5 max en tête avec 1 822 points Elo.

SpaceX affirme que Grok 5 surpasse tous les modèles publics sur les tests d’ingénierie de SpaceX et de Tesla. Sur TeslaBench, l’entreprise annonce 85,3 % pour Grok 5 max contre 82,7 % pour Claude Opus 5.6 max.

Les ingénieurs de SpaceX ont tiré GNC Eval de problèmes de guidage, de navigation et de contrôle rencontrés dans leur travail. Là, SpaceX rapporte 94,8 % pour Grok 5 high et 33,1 % pour Grok 4.7 high.

Claude devance Grok sur d’autres épreuves. Sur Terminal-Bench 4.1, le tableau de SpaceX donne 73,7 % à Opus max contre 67,7 % à Grok max. Sur DeepFinance, Opus l’emporte aussi, avec 77,6 % contre 63,1 %.

Sur HLE-Diamond, Grok 5 max obtient 60,2 % selon SpaceX. Opus 5.6 max atteint 75,9 %, [GPT-6.3 Astra](/fr/resources/articles/gpt-6-3-astra) max 73,9 % et Gemini 4 Neon xhigh 71,3 %.

## Quels sont les premiers retours sur Grok 5 publiés sur X ?

Sur X, des testeurs qui ont eu accès à Grok 5 en avant-première montrent les jeux qu’ils disent avoir créés avec lui. Elon Musk a relayé la plupart de ces publications. Sur leur profil, [Jason Ginsberg](https://x.com/JasonBud/status/2138740997534212226), [Netto Farah](https://x.com/nettofarah/status/2138746628949639177) et [Fatih Arslan](https://x.com/fatih/status/2138746436816666768) indiquent travailler chez SpaceXSI, [Yun-Ta Tsai](https://x.com/yunta_tsai/status/2138757094245318975) chez Tesla.

Pour reconstituer Manhattan, raconte Ginsberg, Grok s’est même servi des permis délivrés par la ville pour savoir où placer les échafaudages. Farah dit avoir créé Grand Detour, son jeu de course, en une seule session. Pour Ultora, son jeu de cartes, Arslan dit avoir envoyé environ 90 messages à Grok pour le guider. Il y travaille encore.

Sur GDPx Cybersecurity, [SemiAnalysis](https://x.com/SemiAnalysis_/status/2138743160742289667) donne 59,3 % à Grok 5. Aucun modèle généraliste de son classement ne fait mieux. Quand [SemiAnalysis](https://x.com/SemiAnalysis_/status/2138743162076033420) écarte les épreuves de cybersécurité, de biologie et d’alignement, Grok 5 arrive quatrième avec 27,8 %.

[Trevin Chow](https://x.com/trevin/status/2138757442515476783), d’Asana, signalait que la bêta restait peu accessible, même aux abonnés Ultra. [Adam Holter](https://x.com/AdamHoltererer/status/2138779947195916392) disait être passé à Ultra pour essayer Grok 5. Il attendait toujours son accès.

## Grok 5 vaut-il le coup en entreprise face à Claude, GPT et Gemini ?

Si votre équipe a accès à l’API, commencez par tester Grok 5 en mode high. Parmi les modèles ci-dessous, c’est celui qui coûte le moins cher par tâche dans le [classement Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) du 1er janvier 2027.

| Modèle et effort de raisonnement | Score Artificial Analysis | Coût par tâche de l’indice |
| --- | ---: | ---: |
| Claude Opus 5.6 Max | 65 | 11,54 $ |
| Claude Fable 5.2 Max | 62 | 32,67 $ |
| GPT-6.3 Astra Max | 61 | 9,33 $ |
| Grok 5 High | 60 | 2,98 $ |
| Gemini 4 Neon Xhigh | 59 | 10,79 $ |

Les sources divergent sur le contexte. La [fiche Artificial Analysis](https://artificialanalysis.ai/models/grok-5) indique 500 000 tokens pour Grok 5. SpaceX en compte 576 000, entrée et sortie comprises.

Grok prend aussi moins de temps sur ces tâches. Artificial Analysis mesure 4,6 minutes pour Grok 5 high, contre 17,9 minutes pour Astra et 24,2 minutes pour Gemini. Opus prend 27,2 minutes. Si le score prime pour votre équipe, regardez de plus près les [prix et benchmarks de Claude Opus 5.6](/fr/resources/articles/claude-opus-5-6).

Pourquoi commencer par high ? L’API propose low, medium, high et max. Le réglage par défaut est medium. Chez Artificial Analysis, passer de high à max fait grimper le coût par tâche de 2,98 $ à 6,97 $. Le score reste à 60.

Si vous envisagez déjà [Claude ou ChatGPT en entreprise](/fr/resources/articles/claude-vs-chatgpt-entreprise), confiez à chaque modèle le même bug d’affichage. Arrêtez le chronomètre quand la correction vous convient. Additionnez le coût des tentatives. Vous aurez ainsi le coût réel d’une correction prête à intégrer.

## Quand Grok 5 sera-t-il ouvert à tous ?

Au 1er janvier 2027, SpaceX n’a fixé aucune date publique pour la fin de la bêta de Grok 5. Le délai de quelques jours évoqué par [Elon Musk](https://x.com/elonmusk/status/2138741860680306908) concerne la version à un million de tokens.

Pour essayer Grok à titre individuel, consultez la page de la bêta. Pour automatiser la correction, vérifiez que le modèle apparaît dans l’API de votre équipe. Il manque à l’appel ? Le [catalogue des modèles](https://docs.x.ai/docs/models) recommande alors Grok 4.7 pour le code, le texte et le raisonnement.

## FAQ

### Grok 5 est-il sorti ?

Oui, SpaceX Super Intelligence a lancé la bêta de Grok 5 le 31 décembre 2026. Il succède à Grok 4.7 et vise notamment le code et l’ingénierie. Pour l’essayer dès maintenant, il faut une invitation à la bêta fermée ou un abonnement Ultra.

### Qui peut utiliser Grok 5 ?

Les abonnés Ultra et les testeurs invités peuvent utiliser Grok 5. Si vous souhaitez rejoindre la bêta, connectez-vous à votre compte Grok sur la page de demande d’accès. Côté API, SpaceX choisit les équipes en entreprise qui peuvent utiliser le modèle. L’abonnement Ultra ne suffit pas.

### Combien coûte Grok 5 ?

L’abonnement Ultra donne accès à Grok 5 pour 200 $ par mois. Pendant la bêta, SpaceX facture l’API au million de tokens, à raison de 1 $ en entrée, 0,10 $ en cache et 3 $ en sortie. Dès 256 000 tokens en entrée, les tarifs doublent pour toute la requête.

### Grok 5 est-il meilleur que Claude, GPT ou Gemini ?

Avec 60 points sur l’indice d’Artificial Analysis, Grok 5 high devance Gemini 4 Neon xhigh, qui en obtient 59. Claude Opus 5.6 max, Claude Fable 5.2 max et GPT-6.3 Astra max gardent l’avantage au score. Grok revient moins cher par tâche sur cet indice.

### Quand Grok 5 sera-t-il disponible pour tout le monde ?

Au 1er janvier 2027, SpaceX n’a annoncé aucune date d’accès à Grok 5 pour le grand public. Vous pouvez demander une invitation à la bêta. SpaceX ne précise pas le délai de réponse. Elon Musk évoque une sortie prochaine pour la version à un million de tokens.

[Parler à Stan Girard de votre projet d’agent IA](https://cal.com/stangirard/thevibecompany)
