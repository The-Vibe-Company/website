---
title: "Copilot Studio : quand il suffit et quand coder sur mesure"
seoTitle: "Copilot Studio : quand il suffit et quand coder sur mesure"
seoDescription: "Copilot Studio en entreprise : crédits, hausse de 25 % en janvier 2027, limites techniques, retours d'utilisateurs et critères pour passer au sur-mesure."
slug: copilot-studio
translationKey: copilot-studio
language: fr
summary: "Licences et hausse des Copilot Credits au 1er janvier 2027, quotas Dataverse, retours d'utilisateurs et critères concrets pour arbitrer entre Copilot Studio et un agent sur mesure."
publishedAt: 2026-12-30
complexity: intermediate
topics: AI Agents, Microsoft, Architecture
author: stan-girard
coverImage: /images/resources/copilot-studio/cover.webp
coverAlt: "Illustration éditoriale pour l'arbitrage entre Copilot Studio et un agent IA sur mesure"
ogImage: /images/resources/copilot-studio/cover.webp
---

Copilot Studio suffit pour répondre aux questions internes dans Microsoft 365 si vous connaissez les volumes de pointe. Pour automatiser des paiements à grande échelle, codez la partie qui engage la dépense. Côté budget, Microsoft augmentera le prix du pack de crédits de 25 % le 1er janvier 2027.

*Mis à jour le 30 décembre 2026.*

Imaginez qu'un salarié cherche dans Teams le plafond de remboursement d'une nuit d'hôtel. L'assistant retrouve la règle dans SharePoint et explique les conditions au salarié. Jusqu'ici, le salarié garde la main. Que se passe-t-il si le simple dépôt de la facture déclenche le remboursement ?

Le budget mérite un nouveau calcul. Dans son témoignage repris par [Useful AI](https://usefulai.com/tools/copilot-studio/reviews), Team400 évoque une estimation mensuelle de 2 000 AUD. En conditions réelles, la dépense a atteint 7 000 AUD. Avant de chiffrer votre projet, séparez ce que le salarié demande de ce que l'agent fait seul.

## Que couvre Copilot Studio et combien coûtent vraiment les crédits ?

[Microsoft](https://www.microsoft.com/en-us/copilot/pricing/copilot-studio) affiche Microsoft 365 Copilot à 30 $ par utilisateur et par mois au catalogue américain. Ce prix comprend la création d'agents internes. Un salarié qui détient cette licence peut interroger un agent interne éligible sans surcoût.

Reprenez la facture d'hôtel. Si un événement ou un flux Power Automate déclenche l'agent, les flux que celui-ci lance consomment des crédits au tarif standard. La licence du salarié ne change rien à cette règle.

Les canaux externes, les Computer-Using Agents et les agents qui utilisent le moteur d'exécution Microsoft Copilot sortent aussi du forfait. Pour créer un agent autonome ou le publier sur un site ou dans une application, Microsoft propose Copilot Studio en offre indépendante. Le préachat et le paiement à l'usage nécessitent un abonnement Azure.

Microsoft décompte en Copilot Credits les opérations que l'agent effectue pour répondre. Les coûts s'additionnent. Selon [le barème standard de Microsoft](https://learn.microsoft.com/en-us/microsoft-copilot-studio/requirements-messages-management), une réponse classique coûte 1 crédit et une réponse générative en coûte 2. Comptez 5 crédits par action d'agent et 13 crédits pour 100 actions de flux.

Dans l'exemple de Microsoft, l'agent consomme 10 crédits pour chercher dans Microsoft Graph les informations internes utiles à une question complexe. Ajoutez les 2 crédits de rédaction. La réponse coûte alors 12 crédits. Les modèles que vous apportez et ceux d'Azure Foundry relèvent d'une facturation distincte.

D'après [la note du Partner Center relayée par TechHelp](https://techhelp.ca/microsoft-copilot-studio-credit-pack-price-increase/), la hausse concerne les nouveaux achats et les renouvellements. Les garanties de prix des Enterprise Agreements existants restent en vigueur. Comparez les formules pour une même organisation au tarif catalogue américain.

| Formule | Prix mensuel | Coût pour 22 000 crédits facturables |
| --- | --- | --- |
| Pack de 25 000 crédits avant la hausse | 200 $ | 200 $ |
| Pack de 25 000 crédits au 1er janvier 2027 | 250 $ | 250 $ |
| Paiement à l'usage | 0,01 $ par crédit | 220 $ |

- Exemple hypothétique : 1 000 questions complexes par mois, ancrées sur Microsoft Graph.
- À 12 crédits par réponse, selon l'exemple de Microsoft, cela fait 12 000 crédits.
- Au paiement à l'usage, 12 000 × 0,01 $ = 120 $.

Microsoft ne facture pas ces questions si un salarié titulaire d'une licence Microsoft 365 Copilot les pose à un agent interne éligible.

Microsoft facture le pack à l'année. Les crédits inutilisés expirent chaque mois. Même si vous épuisez les 25 000 crédits, vous paierez le même prix unitaire qu'à l'usage. Au nouveau tarif catalogue, privilégiez le paiement à l'usage dès que la demande fluctue.

Relisez l'intitulé du contrat. Le plan annuel de préachat est distinct du pack. Dès le 1er janvier 2027, Microsoft en réserve la souscription et le renouvellement aux Enterprise Agreements éligibles, sans remise de volume intégrée. Pour comparer le [coût d'un projet IA](/fr/resources/articles/cout-projet-ia) dans les deux scénarios, ajoutez aux crédits le développement et l'exploitation du service.

## Quelles limites techniques et quels retours d'utilisateurs reviennent le plus ?

[Microsoft fixe un plafond](https://learn.microsoft.com/en-us/microsoft-copilot-studio/requirements-quotas) de 8 000 messages par minute pour un agent en offre payante dans un environnement Dataverse. Pour dimensionner un assistant qui rédige ses réponses, regardez la ligne des requêtes génératives. Les plafonds chutent.

- De 1 à 10 packs prépayés, chaque environnement autorise 50 requêtes par minute et 1 000 par heure.
- De 11 à 50 packs, vous disposez de 80 requêtes par minute et de 1 600 par heure.
- De 51 à 150 packs, les quotas passent à 100 par minute et 2 000 par heure. Ces limites valent aussi pour le paiement à l'usage et les utilisateurs Microsoft Copilot.
- En essai ou en développement, la limite tombe à 10 par minute et 200 par heure.

Au plafond, le salarié voit un message d'échec. Si les notes de frais affluent à la clôture, reproduisez cette pointe avant de généraliser l'accès. Prolongez le test sur l'heure entière. Une rafale peut respecter le quota par minute et, si elle se répète, épuiser le quota horaire.

Suivez aussi le trajet du justificatif. L'application web accepte un fichier de 512 Mo, mais un connecteur dans le cloud public limite chaque échange à 5 Mo. Vérifiez la taille des données qui transitent réellement par ce connecteur.

Microsoft limite chaque flux de réponse du modèle à 5 minutes, avec une erreur possible `AIModelStreamingTimeout`. Ni l'agent ni l'environnement ne proposent de réglage pour prolonger ce délai. Côté salarié, chronométrez l'attente jusqu'aux premiers mots visibles.

L'auteur du [bilan du deuxième trimestre 2026 sur Reddit](https://www.reddit.com/r/copilotstudio/comments/1rz0kbh/q2_2026_copilot_studio_review/) salue les progrès de la coordination entre agents via des serveurs MCP. Il place pourtant la latence en tête des obstacles à la mise en production. Avec Claude, il signale une attente sans affichage progressif. Toute la réponse apparaît d'un coup.

Au 22 décembre 2026, [Useful AI recense 34 avis indépendants](https://usefulai.com/tools/copilot-studio/reviews), dont 41 % négatifs, 47 % mitigés et 12 % positifs. Servez-vous de ces témoignages pour choisir les incidents à simuler. Team400 décrit une perte de travail discrète quand deux auteurs modifient la même rubrique. Le dernier enregistrement écrase l'autre sans avertissement.

Sur Reddit, u/rathlord décrit une panne plus difficile à repérer. L'agent annonce qu'il va agir. Puis il s'arrête. Avant de relancer une demande, vérifiez dans le système comptable si le paiement a eu lieu.

## Quels risques de gouvernance et de sécurité faut-il anticiper ?

D'après [IT for Business](https://www.itforbusiness.fr/copilot-studio-pirate-tenable-eclaire-la-faille-structurelle-des-agents-ia-98316), Tenable a montré qu'une injection de prompt pouvait pousser un agent Copilot Studio aux droits trop larges à révéler plusieurs dossiers clients ou à ramener le prix d'une réservation de 1 000 $ à 0 $. Autre forme du même risque, l'injection indirecte : l'instruction malveillante peut se cacher dans un document que l'agent lit.

Imaginez que la facture d'hôtel demande de remplacer les coordonnées bancaires du bénéficiaire. Qui a donné cet ordre ? Si l'assistant peut modifier le compte, l'auteur du document pourrait profiter de droits que vous avez accordés à l'agent.

Le NCSC britannique appelle ce détournement d'autorité *confused deputy*. À titre d'exemple d'injection indirecte par courriel, l'article cite EchoLeak (CVE-2025-32711). Aucun clic n'était nécessaire.

Pour la [gouvernance des agents IA](/fr/resources/articles/agents-ia-formation-autorite), partez des opérations autorisées. Retirez à l'assistant documentaire le droit de modifier un compte et réservez cette validation à une personne habilitée.

[Microsoft Purview](https://learn.microsoft.com/en-us/purview/ai-copilot-studio) permet d'auditer les échanges, de classer les données et de prévenir les pertes de données (DLP). Vous pouvez aussi suivre les risques internes et évaluer l'exposition des données avec DSPM for AI. Pour le chiffrement, prévoyez les étiquettes de confidentialité. Purview ne prend pas en charge le chiffrement sans ces étiquettes dans ce cadre.

Le canal compte aussi. Si vous publiez l'agent sur un canal extérieur à Microsoft, activez le paiement à l'usage pour gérer ces interactions dans Purview.

[Les modèles externes](https://learn.microsoft.com/en-us/power-platform/admin/allow-llm-generative-responses) d'OpenAI, Anthropic, Mistral et xAI nécessitent deux accords distincts, celui de l'administrateur IA Microsoft 365 et celui de l'administrateur système Power Platform. Chaque fournisseur traite les données selon ses propres règles. La [sécurisation des agents IA](/fr/agents-ia-securite-produit) passe donc aussi par l'examen de ces règles avant tout envoi de factures.

## Dans quels cas Copilot Studio suffit-il, et quand passer au sur-mesure ?

[Remote-Native](https://remote-native.com/insights/copilot-studio-enterprise-assessment/) recommande Copilot Studio pour aider les salariés dans leur travail quotidien sous Microsoft 365. Team400 y voit un gain de temps et d'argent pour déployer des assistants internes qui traitent un volume faible à modéré de demandes écrites.

**Copilot Studio suffit si**

- Vos salariés posent leurs questions dans Teams et leurs droits Entra ID leur donnent accès aux documents SharePoint utiles.
- Les pointes restent sous les quotas et un salarié peut reprendre la demande si l'assistant s'arrête.
- Les questions génératives restent sous le quota de votre environnement, par exemple 50 par minute et 1 000 par heure avec 1 à 10 packs prépayés.

**Privilégiez le sur-mesure si**

- Un agent travaille en autonomie à fort volume ou doit mettre à jour plusieurs applications métier hors de Microsoft.
- Votre activité exige un délai de réponse maîtrisé ou des règles de souveraineté imposent un hébergement hors du cloud Microsoft.
- Après une coupure, vous devez pouvoir reprendre un remboursement sans payer deux fois.

Azure AI Foundry offre une voie intermédiaire si vous souhaitez rester chez Microsoft. Pour les notes de frais, gardez la conversation dans Teams et confiez le paiement à un service dédié. Ce service doit conserver la référence de la transaction.

Pour vos [agents IA en production](/fr/agents-ia-production), demandez à votre équipe ou à une [agence IA à Paris](/fr/agence-ia-paris) de simuler une coupure juste après le paiement. Une [software factory IA](/fr/resources/articles/software-factory-ia-tests-rapides) peut rejouer ce test à chaque modification du code.

Retrouvez la facture d'hôtel. Quelle trace permet au comptable de savoir si le salarié a déjà reçu son argent ? Si la seule réponse vient de la conversation, gardez la validation humaine et codez la reprise avant d'automatiser le remboursement.

## FAQ

### Quelle différence entre Microsoft 365 Copilot et Copilot Studio ?

Microsoft 365 Copilot permet de créer des agents internes pour 30 $ par utilisateur et par mois au tarif catalogue américain. L'offre indépendante de Copilot Studio étend cet usage aux agents autonomes et aux canaux externes comme les sites et les applications. Microsoft exige un abonnement Azure pour le préachat et le paiement à l'usage.

### Quel prix prévoir pour Copilot Studio en 2027 ?

Pour les achats et renouvellements concernés, le pack Copilot Studio de 25 000 crédits passe à 250 $ par mois au catalogue américain le 1er janvier 2027. La facturation est annuelle. Le solde expire chaque mois. Si vous consommez 22 000 crédits facturables, vous paierez 220 $ à l'usage.

### Copilot Studio accepte-t-il Claude et Mistral ?

Oui, Copilot Studio permet d'utiliser Claude d'Anthropic et les modèles de Mistral, OpenAI et xAI. L'administrateur IA Microsoft 365 et l'administrateur système Power Platform doivent chacun donner leur accord. Avant de choisir un modèle, vérifiez les règles que son fournisseur applique à vos documents internes.

### Quels droits limiter face à une injection indirecte ?

Retirez à un assistant documentaire Copilot Studio les droits qui lui permettraient de déclencher un paiement. Une consigne malveillante dans un courriel peut détourner les permissions de l'agent. Limitez son accès à la lecture des documents utiles et confiez l'approbation des dépenses à une personne habilitée.

### Quand faut-il développer un agent sur mesure ?

Développez un service dédié si vous devez maîtriser la latence ou reprendre une opération critique au point précis où elle s'est interrompue. Vous pouvez conserver Copilot Studio pour le dialogue interne. Si vos règles de souveraineté excluent le cloud Microsoft, choisissez dès le départ un hébergement compatible.

[Réserver un échange de cadrage](https://cal.com/stangirard/thevibecompany)
