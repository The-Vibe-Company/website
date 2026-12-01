---
title: "Claude Code prix : ce que coûte vraiment une équipe en 2026"
seoTitle: "Claude Code prix : ce que coûte vraiment une équipe en 2026"
seoDescription: "Claude Code en équipe : 20 à 125 $ par siège Team, 150 à 250 $ par développeur et par mois à l'API. Le calcul pour 10 développeurs, relevé le 1er décembre 2026."
slug: claude-code-prix
translationKey: claude-code-pricing
language: fr
summary: "Les quatre façons de payer Claude Code en équipe, la facture calculée pour 10 développeurs à partir des pages officielles du 1er décembre 2026, ce qui la fait grimper et les réglages qui tiennent le budget."
publishedAt: 2026-12-01
complexity: intermediate
topics: Claude Code, AI Adoption, Engineering
author: stan-girard
coverImage: /images/resources/claude-code-prix/cover-mascotte.webp
coverAlt: "La mascotte The Vibe Company pèse une pile de sièges face à un coffre de jetons, devant une rangée d'ordinateurs portables"
ogImage: /images/resources/claude-code-prix/cover-mascotte.webp
---

Le prix de Claude Code pour une équipe va de 20 $ par siège et par mois (Team Standard, à l'année) à 100 $ (Team Premium), hors taxes. À l'API, Anthropic relève en moyenne 150 à 250 $ par développeur et par mois. Pour 10 développeurs : de 170 $ en abonnements Pro annuels à 2 500 $ à l'API.

Le piège se trouve dans l'offre Enterprise. Elle impose un minimum de 20 sièges : une équipe de 10 en paie 20, soit 20 x 20 $ = 400 $ par mois avant l'usage. Le 1er décembre 2026, pour 10 développeurs, Perplexity (sonar-reasoning-pro) chiffrait Claude Enterprise en self-service à « 200 $/mois, soit 2 400 $/an, plus la consommation API ». Le minimum de 20 sièges avait disparu du calcul. Le même jour, ChatGPT répondait qu'Anthropic ne publiait pas clairement le prix du siège Premium. Ce prix est public.

*Mis à jour le 1er décembre 2026. Prix en dollars américains, hors taxes, relevés le 1er décembre 2026 sur les pages officielles d'Anthropic. Les totaux pour 10 développeurs sont mes calculs.*

## Quelles formules donnent accès à Claude Code ?

Toutes les formules payantes de Claude incluent Claude Code. L'offre gratuite ne l'inclut pas. Pour une équipe, la [page de prix d'Anthropic](https://claude.com/pricing) laisse quatre façons de payer.

- **Les abonnements individuels.** Pro coûte 17 $ par mois avec l'abonnement annuel (200 $ facturés d'avance) ou 20 $ au mois. Max coûte 100 $ par mois, pour 5 fois l'usage de Pro. Ultra coûte 200 $ par mois, pour 10 fois l'usage hebdomadaire de Pro. Max et Ultra se paient au mois.
- **Les sièges Team**, pour des équipes de 2 à 150 personnes. Le siège Standard coûte 20 $ par mois facturé à l'année, ou 25 $ au mois. Le siège Premium coûte 100 $ à l'année, ou 125 $ au mois, pour 5 fois plus d'usage qu'un siège Standard.
- **Enterprise.** Chaque siège coûte 20 $ par mois, facturé à l'année, avec un minimum de 20 sièges. L'usage est facturé en plus, aux tarifs API.
- **L'API, par un compte Console.** Aucun siège : vous payez les tokens consommés. La [grille API](https://platform.claude.com/docs/en/about-claude/pricing) affiche Opus 5.5 à 4 $ le million de tokens en entrée et 20 $ en sortie. Sonnet 5.5 est à 2 $ et 10 $. Haiku 5.5 est à 0,10 $ et 0,50 $ pour les prompts jusqu'à 100 000 tokens. L'API n'a pas de palier gratuit.

Via Amazon Bedrock, Google Cloud ou Microsoft Foundry, Claude Code est facturé au token sur votre compte cloud. Je laisse ce cas de côté.

Ces sièges couvrent aussi le chat. Si votre question porte sur l'assistant, le comparatif [Claude ou ChatGPT en entreprise](/fr/resources/articles/claude-vs-chatgpt-entreprise) y répond. Ici, il s'agit des sièges qui codent.

## Claude Code prix : combien pour 10 développeurs ?

Pour 10 développeurs, la facture mensuelle calculée va de 170 $ avec des abonnements Pro annuels à 2 500 $ à l'API, dans le haut de la moyenne publiée par Anthropic.

| Formule | Prix officiel (hors taxes, relevé le 1er décembre 2026) | Calcul pour 10 développeurs, par mois | Ce que ça couvre |
| --- | --- | --- | --- |
| Pro (individuel) | 17 $ par mois à l'année (200 $ d'avance) ou 20 $ au mois | 10 x 17 $ = 170 $, ou 10 x 20 $ = 200 $ | Claude Code inclus, limites partagées avec le chat, pas d'organisation à administrer |
| Max (individuel) | 100 $ par mois | 10 x 100 $ = 1 000 $ | 5 fois l'usage de Pro |
| Ultra (individuel) | 200 $ par mois | 10 x 200 $ = 2 000 $ | 10 fois l'usage hebdomadaire de Pro |
| Team Standard | 20 $ par siège et par mois à l'année, 25 $ au mois | 10 x 20 $ = 200 $, ou 10 x 25 $ = 250 $ | Claude Code et Cowork, plus d'usage que Pro, facturation et administration centralisées, SSO |
| Team Premium | 100 $ par siège et par mois à l'année, 125 $ au mois | 10 x 100 $ = 1 000 $, ou 10 x 125 $ = 1 250 $ | 5 fois plus d'usage qu'un siège Standard |
| Enterprise | 20 $ par siège et par mois, à l'année, 20 sièges minimum, plus l'usage aux tarifs API | 20 x 20 $ = 400 $ de sièges, plus l'usage | Tout Team, plus les limites de dépense par utilisateur et par organisation, SCIM, journaux d'audit |
| API (compte Console) | Au token. Moyenne relevée par Anthropic : 150 à 250 $ par développeur et par mois | 10 x 150 $ = 1 500 $ à 10 x 250 $ = 2 500 $ | Aucun siège, limites de dépense par workspace |

Les prix viennent des pages d'Anthropic. Les totaux sont mes multiplications.

La ligne Enterprise cache un piège. Avec le minimum de 20 sièges, une équipe de 10 paie 400 $ par mois avant le premier token. Supposons que son usage ressemble à la moyenne publiée : il faudrait ajouter 1 500 à 2 500 $, soit 1 900 à 2 900 $ par mois. C'est une hypothèse de calcul, à remplacer par votre usage mesuré.

Les deux types de sièges Team se mélangent dans une même équipe. Un exemple : 7 sièges Standard et 3 sièges Premium, à l'année, font 7 x 20 $ + 3 x 100 $ = 440 $ par mois. Côté prix, le siège Premium coûte 5 fois le siège Standard, pour 5 fois plus d'usage. Réservez-le aux profils qui butent sur la limite.

## Abonnement ou API : quel modèle choisir ?

Un siège rend la dépense prévisible. L'API la rend proportionnelle à l'usage. Vous pilotez soit un plafond, soit un compteur.

**Avec un siège Team**, chaque membre dispose d'une enveloppe d'usage. D'après la [documentation des coûts de Claude Code](https://code.claude.com/docs/en/costs), elle se réinitialise sur une fenêtre glissante de cinq heures et sur une fenêtre hebdomadaire. Sa taille dépend du type de siège. Elle est partagée avec le chat Claude et Cowork. Anthropic ne publie aucun nombre fixe de messages. L'usage à l'intérieur de l'enveloppe n'est pas compté en dollars.

Quand un membre atteint la limite, il attend la réinitialisation ou passe à une formule supérieure. Troisième option : l'admin active les usage credits, qui laissent continuer au-delà de l'enveloppe aux tarifs API standard, et fixe des spend limits, des plafonds de dépense.

**Avec l'API**, il n'y a pas d'enveloppe. Claude Code facture les tokens consommés. La même documentation donne la moyenne observée sur les déploiements en entreprise : environ 13 $ par développeur et par jour actif, et 150 à 250 $ par développeur et par mois. Pour 90 % des utilisateurs, le coût reste sous 30 $ par jour actif.

Un conseil de cette page mérite d'entrer dans votre budget. Prévoyez plus pour un siège qui code que pour un siège de chat. Chaque tour de Claude Code embarque des fichiers, des appels d'outils et un raisonnement en plusieurs étapes. Une session de débogage peut consommer plus qu'une journée de chat.

Mon conseil tient en deux cas. Si vous devez annoncer un montant fixe, partez sur des sièges Team et laissez les usage credits fermés au début. Si vous voulez mesurer l'usage réel avant de vous engager, ouvrez un workspace Console avec une limite de dépense. Les deux se combinent, car Claude Code compte chaque développeur selon la méthode avec laquelle il s'est connecté.

## Qu'est-ce qui fait grimper la facture ?

La facture grimpe avec le modèle choisi, la longueur des sessions et le nombre d'agents. Sur un plan API ou cloud, écrit Anthropic, une dépense anormalement haute vient le plus souvent de sessions longues jamais vidées, ou d'Opus laissé comme modèle par défaut.

**Le modèle.** Au tarif public, Opus 5.5 coûte le double de Sonnet 5.5, en entrée comme en sortie. Selon Anthropic, Sonnet traite bien la plupart des tâches de code. Opus est à réserver aux décisions d'architecture complexes et aux raisonnements en plusieurs étapes. Un passage à Opus s'applique aussi aux sous-agents qui héritent du modèle de la session.

**Les sessions longues.** Claude Code renvoie toute la conversation à chaque requête. Une question d'une ligne, posée dans une session ouverte depuis le matin, consomme donc de l'usage pour tout l'historique.

**Les agents.** Chaque sous-agent envoie ses propres requêtes, en plus de celles de la conversation principale. Les agent teams vont plus loin : plusieurs instances de Claude Code, chacune avec sa fenêtre de contexte. Leur consommation est à peu près proportionnelle à la taille de l'équipe d'agents. Anthropic cite environ 7 fois plus de tokens qu'une session standard quand les coéquipiers tournent en mode plan.

### Ce que je vois sur mes propres projets

Je travaille avec beaucoup d'agents. « C'est comme ça que je bosse maintenant : ça me permet d'avoir entre 5 et 25 agents qui tournent en même temps par projet. » J'ai décrit cette [équipe d'agents](/fr/resources/articles/agentic-engineering-equipe-agents) étape par étape. À cette échelle, le choix du modèle pèse sur chaque agent.

Le réglage que je teste au quotidien : l'orchestrateur sur Opus 5.5, le frontend sur Opus 5.5, le backend sur un modèle OpenAI. Toutes les 10 PR, un sous-agent juge la direction, pour ne pas brûler trop de tokens Opus. Je le résume ainsi : « le juge il donne seulement son avis ». J'ai raconté l'origine de cet [orchestrateur IA](/fr/resources/articles/orchestrateur-ia-agents) dans un autre article. Ce réglage reste un test, sur mes projets. Il ne dit rien du budget de votre équipe.

Une ligne manque dans la grille d'Anthropic : la machine. Lancer 10 agents en local fait surchauffer mon ordinateur. Je les lance dans des sandbox, chez boat.dev ou Modal. Ces sandbox coûtent de l'argent.

Les plans ont aussi un coût. Pendant longtemps, j'ai demandé un plan avant chaque morceau de code. J'ai ensuite écrit des skills pour payer ces plans moins cher, puis j'ai remonté l'effort sur le ticket. Je ne lis plus les plans, et l'article sur le [mode plan de Claude Code](/fr/resources/articles/claude-code-mode-plan) explique pourquoi. Anthropic, de son côté, recommande le mode plan sur les tâches complexes, pour éviter de refaire un travail parti dans la mauvaise direction.

Dernier multiplicateur, le réglage partagé. « Chez un client, j'ai eu des skills qui étaient adoptés par cinquante personnes, partir en prod juste parce que le développeur pensait que ça l'améliorait ». Un skill diffusé à cinquante personnes s'exécute sur cinquante sièges, et ce qu'il consomme se multiplie d'autant. Avant de diffuser des [skills Claude](/fr/resources/articles/vos-skills-ia-en-prod-au-doigt-mouille), mesurez-les.

## Quels réglages gardent le budget sous contrôle ?

Le plafond se règle côté administration, la consommation côté développeur. Les réglages qui suivent viennent de la doc, dans l'ordre où je les poserais.

1. **Commencez par un pilote.** Anthropic conseille de démarrer avec un petit groupe et d'établir une base de référence avant d'élargir. Le guide pour [déployer Claude Code en entreprise](/fr/resources/articles/deployer-claude-code-entreprise) détaille les réglages managés, les permissions et ce pilote.
2. **Fixez le plafond des sièges.** Sur Team, l'enveloppe du siège est le plafond par défaut. En activant les usage credits, posez des spend limits au niveau de l'organisation, du groupe ou du membre. Le rapport de dépense affiche ensuite la dépense estimée par utilisateur et par modèle, avec un export CSV.
3. **Sur la Console, posez des workspace spend limits.** Le tableau de bord Console affiche la dépense par membre.
4. **Faites lancer `/usage` par chaque développeur.** La commande affiche l'usage de la session. Sur un abonnement, elle attribue aussi l'usage récent aux skills, aux sous-agents, aux plugins et aux serveurs MCP.
5. **Videz le contexte avec `/clear`** entre deux tâches sans rapport. Un contexte périmé gaspille des tokens à chaque message. `/compact` relit la conversation qu'il résume : sur un gros contexte, c'est une grosse requête. `/clear` ne coûte rien.
6. **Changez de modèle avec `/model`**, ou fixez le modèle par défaut dans `/config`. Pour les sous-agents chargés de tâches simples, la doc indique `model: haiku`.
7. **Allégez le contexte.** `/context` montre ce qui occupe de la place. `/mcp` liste les serveurs MCP configurés, pour désactiver ceux qui ne servent pas.
8. **Laissez les agent teams désactivées** tant que le pilote n'a rien mesuré. Elles le sont par défaut et s'activent avec `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`.
9. **Avec des tarifs négociés, renseignez `modelPricing`.** Par défaut, Claude Code calcule ses estimations au tarif public. Ce réglage managé aligne `/usage` sur vos tarifs, à partir de la version 2.1.242. Il change ce que Claude Code affiche, sans toucher à ce qu'Anthropic facture.

La doc ne donne aucun pourcentage d'économie pour ces réglages. Votre pilote donnera le vôtre.

## Que montre un déploiement en entreprise ?

Chez un client, la facture tourne autour de 80 000 € par mois pour environ 300 développeurs. Ce client est sur l'API. Le calcul : 80 000 € / 300 ≈ 267 € par développeur et par mois (mon calcul).

[À FOURNIR : périmètre du montant (tokens API seuls ou tout compris, HT ou TTC, mois concerné, 300 développeurs actifs ou comptes ouverts)]

C'est l'ordre de grandeur d'un seul client, et il ne vaut que pour lui. J'accompagne sa livraison logicielle avec des agents, comme expert technique, avec The Vibe Company, [agence IA à Paris](/fr/agence-ia-paris).

Pour savoir si la dépense rapporte, mesurez le [ROI d'un projet IA](/fr/resources/articles/roi-ia) avec des indicateurs fixés avant le pilote.

Revenez au tableau. Comptez vos développeurs, choisissez une ligne, puis lancez un pilote avec un plafond. À la fin du pilote, `/usage` et le rapport de dépense vous diront si votre équipe ressemble à la moyenne d'Anthropic.

## FAQ

### Claude Code est-il inclus dans Claude Pro ?

Oui. Claude Pro inclut Claude Code, pour 17 $ par mois avec l'abonnement annuel ou 20 $ au mois, hors taxes, d'après claude.com/pricing au 1er décembre 2026. Claude Code partage les limites d'usage du reste de l'abonnement.

### Combien coûte un siège Claude Team ?

Un siège Claude Team Standard coûte 20 $ par mois facturé à l'année, ou 25 $ au mois. Un siège Premium coûte 100 $ à l'année ou 125 $ au mois, pour 5 fois plus d'usage. Ces prix hors taxes viennent de claude.com/pricing, relevés le 1er décembre 2026.

### Claude Code est-il gratuit ?

Non. L'offre gratuite de Claude n'inclut pas Claude Code, et l'API Claude n'a pas de palier gratuit. Il faut un abonnement payant (Pro, Max, Ultra, Team ou Enterprise) ou un compte Console facturé au token.

### Est-il possible de plafonner les dépenses d'une équipe ?

Oui. Sur un plan Team, l'enveloppe du siège est le plafond par défaut de Claude Code ; au-delà, l'admin active les usage credits et fixe des spend limits par organisation, groupe ou membre. Sur la Console, les limites se posent par workspace.

### Combien coûte Claude Code Enterprise ?

Claude Enterprise coûte 20 $ par siège et par mois, hors taxes, facturé à l'année, avec un minimum de 20 sièges. L'usage, Claude Code compris, est facturé en plus aux tarifs API. Anthropic propose aussi un devis sur mesure et ne publie pas ses taux de remise.

### Les prix de Claude Code sont-ils hors taxes ?

Oui. La page de prix d'Anthropic précise que les prix affichés n'incluent pas les taxes applicables. Ils sont en dollars américains et peuvent changer à la discrétion d'Anthropic.

Si vous voulez chiffrer Claude Code pour votre équipe avant d'ouvrir les accès, [prenez rendez-vous](https://cal.com/stangirard/thevibecompany).
