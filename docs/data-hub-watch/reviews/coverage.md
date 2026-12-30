# Revue couverture et angles morts de la méthodologie de veille du Data Hub

> Document historique. Les règles en vigueur sont dans [METHODOLOGY.md](../METHODOLOGY.md) ; les retouches faites avant publication sont listées dans [REVIEW-opus.md](../REVIEW-opus.md), section 8.

30 décembre 2026 (heure de Paris). Angle unique : couverture et angles morts. Objectif : ne plus jamais rater une offre (ex. ChatGPT Pro 500), un nouveau modèle open-weight qui fait fureur, une nouvelle version d'un modèle suivi, un nouveau benchmark ou une étude majeure.

Périmètre lu : `METHODOLOGY.md`, `sources/registry.yaml`, `gap-audit.md`, `scripts/daily_watch.py`, `reports/2026-12-30.md` et `.json`, `state/`, les 9 `fr.json`. Vérifications réseau faites le 30/12/2026 entre 17h40 et 18h30 (heure de Paris) par GET simples sur les pages publiques, l'API Hugging Face et l'API OpenRouter. Aucun fichier d'origine modifié.

Limite de méthode : les tendances Hugging Face et le catalogue OpenRouter ne sont observables qu'à leur état du jour. Pour chaque événement passé, la détection « le jour même » est donc déduite des mécanismes du protocole (sources inscrites, seuils, règles de comptage), pas d'un rejeu historique. Les listes mensuelles d'ArtificialWatch servent uniquement de piste de découverte ; chaque événement retenu ci-dessous a été recoupé avec une source primaire ou avec l'API Hugging Face / OpenRouter quand c'est indiqué.

## 0. Verdict

Le protocole corrige les trous déjà signalés (Help Center Pro, redirections), mais il laisse passer des catégories entières :

1. Deux pages tarifaires quotidiennes sont lues vides ou sans prix (Gemini API, Kimi), donc aucun changement de prix n'y sera jamais détecté.
2. Le radar open-weight produit surtout du bruit (10 faux positifs sur 22) et rate des modèles open-weight populaires d'acteurs non suivis (Amazon Ergo, Inkling 2 Mini, Bienenelfe).
3. Les alertes « nouvelle version d'un modèle suivi » d'une organisation suivie ne sont pas comptées comme matérielles, et une nouvelle version publiée sous le même nom d'API (DeepSeek 1214) ne crée pas de nouvel identifiant OpenRouter.
4. Les prix en euros affichés par OpenAI et Google ne sont pas couverts, et l'audit affirme à tort qu'OpenAI publie en dollars sur ses pages françaises.
5. Aucun flux officiel pour Anthropic, Meta, Mistral (le flux existe), DeepSeek, et aucun changelog API ; les notes de version ChatGPT, qui annoncent les nouveaux plans, ne sont pas suivies.
6. Le script ne tourne qu'en semaine, et les sources hebdomadaires ou mensuelles du registre ne sont jamais lues par le script.

## 1. Problèmes classés par gravité

### P0-1. Deux pages tarifaires quotidiennes ne contiennent aucun prix exploitable

- `google_gemini_api_pricing` : l'instantané `state/pages/google_gemini_api_pricing.json` indique `text_len: 0` et `signals_count: 0`. Reproduit le 30/12 avec le même User-Agent : le HTML renvoyé fait environ 200 Ko mais le texte visible extrait est vide (le contenu est dans les scripts). Le hash est celui de la chaîne vide, donc constant.
- `kimi_api_pricing` : `text_len: 3837`, `signals_count: 0`. Les prix sont dans le JavaScript de la page (ex. `$0.30 / MTok`, `$1.20 / MTok` pour Kimi K3.2 Flash), que l'extracteur ignore puisqu'il saute les balises `script`.
- Conséquence : une baisse ou hausse de prix Gemini ou Kimi, ou l'ajout d'un modèle sur ces pages, ne déclenche aucune alerte matérielle. Le rapport du jour affiche pourtant « HTTP/Fetch errors: 0 ».
- Événement concerné : fin du tarif de lancement de Gemini Carbon et Gemini 4 Argon le 30 novembre 2026, tarifs standard 4,00 $ / 20,00 $ / 0,20 $ en cache (https://aistudio.google.com/docs/changelog, entrée du 1er décembre 2026). Invisible sur la page tarifaire telle qu'elle est lue. OpenRouter ne rattrape que si son prix revendeur suit le prix officiel.
- Autre changement annoncé : nouvelles règles de cache et de prix Gemini 4 au 12 janvier 2027 (même changelog, 11 décembre 2026). Il passera inaperçu avec la lecture actuelle.

**Proposition.**
- Gemini : lire la version Markdown officielle `https://aistudio.google.com/docs/pricing.md` (HTTP 200, `text/markdown`, 548 montants en $ le 30/12) et ajouter le changelog `https://aistudio.google.com/docs/changelog` en `html_diff` quotidien.
- Kimi : extraire les prix depuis le HTML brut (motifs `$x / MTok` dans les scripts) ou passer la page en `manual_browser` hebdomadaire ; la version `.md` ne contient pas le tableau.
- Règle générale : toute page dont `text_len` est nul ou dont `signals_count` est nul doit être marquée `UNREADABLE` et comptée comme erreur, jamais comme « aucun changement ».

### P0-2. Les prix en euros régionaux ne sont pas couverts, et l'audit se trompe sur la devise OpenAI

Relevé du 30/12/2026, même box, en-tête `Accept-Language: en-US` :

| Page | Ce qui est affiché | Donnée publiée |
|---|---|---|
| https://chatgpt.com/pricing/ | €0, €8, €23, « From €103 », « €103 with Pro 100, €229 with Pro 200, or €510 with Pro 500 » | ChatGPT Go 8 $, Plus 20 $, Pro « à partir de 100 $ » |
| https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers | « Monthly price (EUR) », Pro 100 €103, Pro 200 €229, Pro 500 €510 | idem |
| https://chatgpt.com/fr-FR/pricing/ | 0 €, 8 €, 23 €, 103 €, « 103 € avec Pro 100, 229 € avec Pro 200 ou 510 € avec Pro 500 » | idem |
| https://openai.com/business/pricing/ | €21 / €26 (Standard), €105 / €130 (Premium) | Business 20 $ / 25 $ |
| https://gemini.google/subscriptions/ (servi en français) | 4,99 €, 21,99 €, 99,99 €, 219,99 € | Google AI Plus 4,99 $, Pro 19,99 $, Ultra 99,99 $ / 199,99 $ |
| https://gemini.google/us/subscriptions/?hl=en | $4.99, $19.99, $99.99, $199.99 | idem |
| https://learn.chatgpt.com/docs/pricing (Codex) | $0, $8, $20, $100, « Plans at $100, $200, or $500 USD per month » | |

- `gap-audit.md` écrit : « Même en version française officielle, OpenAI publie les tarifs en dollars américains (100 $US, 200 $US, 500 $US) ». Ce n'est pas ce que montrent les pages officielles aujourd'hui. Le palier Pro 500 y est affiché en euros (510 €).
- Les instantanés du script confirment la localisation : `openai_chatgpt_pricing`, `openai_pro_tiers_help` et `google_ai_subscriptions` stockent des montants en euros.
- Risque de détection : si la devise affichée dépend de la localisation du serveur qui exécute le script, un changement d'IP fait basculer tous les montants et déclenche une fausse alerte ; à l'inverse, une grille EUR peut changer sans que la grille USD bouge, et rien ne le signale comme un prix régional.
- La règle « pas de conversion EUR inventée » est bonne, mais elle ne dit pas quoi faire quand la source officielle affiche elle-même des euros.

**Proposition.**
- Ajouter au registre une variante régionale explicite par page d'abonnement : `https://gemini.google/us/subscriptions/?hl=en` pour l'USD et `https://gemini.google/subscriptions/` pour l'EUR ; pour OpenAI, conserver la devise réellement renvoyée et la consigner (`currency` dans l'instantané).
- Stocker la devise détectée à chaque run ; un changement de devise sans changement de palier est une alerte « localisation », pas une alerte de prix.
- Décision éditoriale à soumettre à Stan : publier la grille USD et, quand la page officielle l'affiche, la grille EUR officielle, sans conversion. Corriger l'affirmation de `gap-audit.md` sur la devise OpenAI.

### P0-3. Radar open-weight : beaucoup de faux positifs, et des faux négatifs sur des acteurs non suivis

Rapport du 30/12 : 22 breakouts. Classement après vérification des `pipeline_tag` et des dépôts :

- Faux positifs hors LLM (6) : `TelegramMessenger/TinyASR` (reconnaissance vocale, n° 1 du trending), `neuphonic/neutts-mini-1` (synthèse vocale), `sand-ai/MAGI-2` (texte vers vidéo), `ideogram-ai/Ideogram-4.6-dev-Comfy` (image), `apple/FLiTo` (image vers 3D), `google/magenta-realtime-3` (audio).
- Faux positifs variantes du même modèle (4) : `meta-models/Muse-Glimmer-1.5-30B-assistant`, `meta-models/Muse-Glimmer-1.5-30B-ExecuTorch`, `google/gmr-v4`, `google/glr-v4`. Les variantes assistant et ExecuTorch passent uniquement grâce au seuil `downloads >= 50 000`.
- Faux positif probable, dérivé : `LoyalAI/loyal-6gb` (1 263 likes, 611 538 téléchargements), dont la carte indique `base_model: Qwen/Qwen3.8-27B`.
- Signal utile restant : GLM-5.4, Neutrino-2, Qwen4-35B-A3B, Muse Glimmer 1.5, MiniCPM-o-5.5, NemoChonk Nano et Flash, Hy4.1-flash, Ling-3.3-flash, DeepSeek-V4.1-Flash-1214, Nemotron-Labs-Cascade-3.

Faux négatifs constatés ou structurels :

| Modèle | Constat au 30/12 | Pourquoi le radar le rate |
|---|---|---|
| Amazon Ergo, open-weight, annoncé le 1er décembre 2026 (https://www.aboutamazon.com/amazon-ergo) | `Amazon-FMR/Ergo` créé le 23/11, 3 470 likes, 98 411 téléchargements ; rang 187 du trending | Organisation `Amazon-FMR` non suivie, hors top 40 trending, et plus de 30 jours d'âge donc exclu par `max_age_days: 30`. Présent sur OpenRouter (`amazon/ergo-1.0`), donc détectable comme nouveau modèle API, pas comme modèle open-weight marquant. Absent des pages open-weight et sorties. |
| Inkling 2 Mini, Thinking Machines, 20 novembre 2026 (https://thinkingmachines.ai/news/inkling-2-mini/) | `thinkingmachines/Inkling-2-Mini` : 5 078 likes, 453 258 téléchargements, rang 59 du trending | Organisation non suivie, hors top 40, 43 jours d'âge. Le billet HF « Welcome Inkling 2 Mini » du 20/11 (https://huggingface.co/blog/inkling2mini) était détectable par le flux HF blog, seulement s'il figurait parmi les 15 premiers éléments lus. Absent des pages. |
| Bienenelfe, Aleph Alpha (acteur souverain allemand, pertinent pour `ia-souveraine`) | `Aleph-Alpha/Bienenelfe-1` : 981 likes ; `Bienenelfe-1.1` du 20/11 : 192 likes (https://aleph-alpha.com/en/bienenelfe/) | Organisation non suivie, absent du top 500 trending. |
| GLM-5.4 | créé le 01/12, 29 jours | Sort du radar le 31/12 à cause de `max_age_days: 30`, alors qu'il est n° 2 du trending. |
| Base d'un modèle d'organisation suivie noyée sous ses variantes | `meta-models` : les 5 dépôts les plus récents sont ExecuTorch, NVFP4-assistant, INT4-assistant, assistant, GGUF ; le modèle de base `Muse-Glimmer-1.5-30B` est le 8e | `limit=5` par organisation. Ici le trending l'a rattrapé (rang 5), mais ce n'est pas garanti. |

Autres défauts :
- `hf_recent_top_likes` (top 30 par likes) est dominé par des modèles anciens (Qwen3.8-27B, LTX-2.5, FLUX.1-dev, DeepSeek-R1). Il n'apporte presque rien pour détecter une nouveauté.
- Le seuil `downloads >= 50 000` favorise les re-téléversements et variantes, qui accumulent des téléchargements sans être de nouveaux modèles.
- Les exclusions ne couvrent pas `-NVFP4`, `-assistant`, `-ExecuTorch`, `-BF16` quand ce sont des variantes, ni les dérivés (abliterated, uncensored hors suffixe, distillations, merges).
- `is_new_alert` des breakouts passe à faux dès le lendemain : un breakout vu une fois n'est plus jamais remonté, même s'il n'a pas été traité (voir aussi la revue coût).

**Proposition.**
- Filtrer par tâche : ne garder que `text-generation`, `image-text-to-text` et `any-to-any` ; ranger le reste dans une section « autres modalités » non alertante.
- Regrouper les variantes sous le modèle de base (suffixes `-GGUF`, `-NVFP4`, `-FP8`, `-BF16`, `-INT4`, `-assistant`, `-ExecuTorch`, `-MLX`) et additionner leurs likes au modèle de base.
- Remplacer le top 30 par likes par une requête « créés depuis 45 jours, triés par likes » : `https://huggingface.co/api/models?sort=likes&direction=-1&limit=100` filtré ensuite par `createdAt`, ou l'endpoint de liste avec filtre de date si disponible.
- Passer `max_age_days` de 30 à 60 pour ne pas perdre un modèle encore en tête du trending.
- Passer `limit=5` à `limit=30` par organisation suivie, puis filtrer les variantes.
- Ajouter aux organisations suivies : `Amazon-FMR`, `thinkingmachines`, `Aleph-Alpha`, `tencent`, `inclusionAI`, `swiss-ai`, `ibm-granite`, `allenai`, `LiquidAI`, `stepfun-ai`, `baidu`.
- Retirer le critère `downloads` seul, ou l'exiger en combinaison avec les likes.
- Ajouter une watchlist persistante : un candidat reste visible jusqu'à décision (publié, rejeté, à revoir).

### P0-4. Les nouvelles versions d'un modèle suivi peuvent ne pas réveiller l'agent

- Le compteur `material_alert_count` additionne nouveaux modèles OpenRouter, changements de prix OpenRouter, nouveaux breakouts HF, nouveaux éléments RSS et changements matériels de pages. Il n'inclut ni `tracked_org_recent`, ni `removed_models`, ni les erreurs.
- Le 30/12, `nvidia/NVIDIA-Nemotron-Labs-Dory2.0-4B-BF16` (434 likes) et sa variante NVFP4 sont marqués `is_new_alert: True` dans `tracked_org_recent`, mais le rapport annonce « Material alerts count: 0 ».
- DeepSeek-V4.1-Flash-1214, 14 décembre 2026 : « The API calling method and pricing remain unchanged » (https://api-docs.deepseek.com/updates/). Une nouvelle version servie sous le même nom d'API ne crée pas forcément de nouvel identifiant. OpenRouter a bien un identifiant daté `deepseek/deepseek-v4.1-flash-1214`, mais rien ne garantit que ce soit toujours le cas. La page DeepSeek updates n'est pas au registre.
- Même cas pour les versions datées en général : il faut une règle « nouvelle version » distincte de « nouveau modèle ».

**Proposition.**
- Compter comme matérielles les entrées `tracked_org_recent` nouvelles et les modèles OpenRouter retirés.
- Ajouter en quotidien : `https://api-docs.deepseek.com/updates/`, `https://developers.openai.com/api/docs/changelog`, `https://platform.claude.com/docs/en/release-notes/overview`, `https://aistudio.google.com/docs/changelog`, `https://docs.grok.com/developers/release-notes`, `https://platform.minimax.io/docs/release-notes/models`.
- Règle de nommage : tout identifiant ou titre contenant une date (`-1214`, `-1017`) ou un suffixe de version d'un modèle déjà suivi est classé « nouvelle version » et déclenche la vérification de la page `sorties-modeles-ia`.

### P1-1. Sources d'annonces officielles manquantes

Flux quotidiens actuels : OpenAI news, Google DeepMind, HF blog, et 4 flux GitHub de coding agents. Manquent :

| Acteur | URL vérifiée le 30/12 | Statut |
|---|---|---|
| Anthropic (changelog produit) | https://claude.com/changelog/rss.xml | 200, RSS ; annonce Claude Opus 5.6 et Sonnet 5.6 du 21/12 |
| Anthropic (newsroom) | https://www.anthropic.com/news | 200, pas de RSS trouvé (`/news/rss.xml` renvoie 404) : `html_diff` |
| Mistral | https://mistral.ai/news/rss | 200 ; contient « Mistral 5. Nano and Flash » du 17/12. Aujourd'hui `mistral_news` est en `html_diff`, et un nouveau billet sans montant est classé `minor_text_diff` |
| Meta | https://about.fb.com/news/feed/ | 200, RSS |
| Google (blog IA) | https://blog.google/innovation-and-ai/technology/ai/rss/ | 200, RSS |
| DeepSeek | https://api-docs.deepseek.com/updates/ | 200, `html_diff` |
| OpenAI (notes de version ChatGPT) | https://help.openai.com/en/articles/6825453-chatgpt-release-notes | 200 ; annonce Pro 500 le 29/09/2026 et le doublement des quotas Pro le 29/10/2026 |
| Codex changelog | https://developers.openai.com/codex/changelog/rss.xml | 200, redirige vers learn.chatgpt.com |
| GitHub Copilot changelog | https://github.blog/changelog/feed/ | 200, RSS |
| Antigravity (Google) | https://antigravity.google/blog/rss.xml | 200, XML |
| xAI / Grok | https://docs.grok.com/developers/release-notes | 200, `html_diff` ; `x.ai/news` renvoie 403 |

Le flux OpenAI news est très chargé en études de cas clients (jusqu'à 10 éléments le 16/11). La lecture limitée aux 15 premiers éléments peut perdre un billet si plus de 15 éléments paraissent entre deux runs, par exemple après un week-end.

**Proposition.** Ajouter les flux ci-dessus, lire tous les éléments du flux et non les 15 premiers, et filtrer par mots-clés (introducing, pricing, plan, price, model, disponible) pour limiter le bruit sans rien perdre.

### P1-2. Plans et offres absents du registre ou des pages

- **Mistral Max, 74,99 $ par mois hors taxes** : présent sur https://mistral.ai/pricing/ entre Pro (14,99 $) et Team, capturé dans l'instantané `mistral_pricing` (`$74.99`). Absent de `data-fr.json`, qui ne liste que Mistral Pro et Mistral Team. La page est suivie tous les jours, mais un palier déjà présent avant la mise en place du suivi ne déclenche jamais d'alerte : le diff ne voit que les changements.
- **Google Antigravity** : https://antigravity.google/pricing/ affiche Individual 0 $/mois, Google AI Pro 19,99 $/mois, Google AI Ultra à partir de 99,99 $/mois, Team à partir de 20 $ par siège. Absent de `coding-agents` et du registre.
- **Perplexity** : seulement `manual_browser` hebdomadaire, toujours non vérifié.
- **Éducation** : ChatGPT Edu (https://chatgpt.com/business/education/, sans prix public), GitHub Copilot Student (https://github.com/features/copilot/plans, « Verified students have access to the GitHub Copilot Student plan »), liens « Higher education » et « K-12 teachers » sur https://claude.com/pricing. Aucun inventaire de ces offres, même pour noter « pas de prix public ».
- **Entreprise** : ChatGPT Enterprise, Mistral Enterprise et Gemini Enterprise sont sur devis ; la règle d'entrée cite Enterprise mais aucune source dédiée ne suit ces pages.
- **Meta** : tarifs API Meta Model API sur https://dev.meta.ai/docs/pricing-rate-limits (redirigé depuis /docs/pricing), absent du registre. Muse Wonder, modèle frontière de Meta lancé le 12 octobre 2026 (https://about.fb.com/news/2026/10/introducing-muse-wonder-models/), est sur OpenRouter (`meta/muse-wonder`) mais absent des pages publiées.
- **Qwen et Z.ai** : prix API officiels sur https://www.alibabacloud.com/help/en/model-studio/model-pricing et https://docs.z.ai/guides/overview/pricing, absents du registre alors que Qwen4 Max et GLM-5.4 figurent dans les pages.

**Proposition.** Ajouter ces URL au registre. Ajouter une passe d'inventaire initial : pour chaque page tarifaire, lister tous les paliers visibles, y compris ceux qui ne changent pas, et comparer à la page publiée. Le diff quotidien ne détecte pas un palier oublié depuis le départ.

### P1-3. Benchmarks et études : sources citées mais non inscrites, cadence mensuelle

- La passe hebdomadaire cite Terminal-Bench, mais `registry.yaml` ne contient pas https://www.tbench.ai/leaderboard (redirige vers https://www.tbench.ai/).
- Artificial Analysis publie un changelog des nouveaux résultats : https://artificialanalysis.ai/changelog (200). Non inscrit ; la page `/models` est hebdomadaire.
- Le script ne lit que les sources `frequency: daily`. Les 15 sources hebdomadaires ou mensuelles ne sont vérifiées que si l'agent pense à la passe manuelle.
- Étude majeure récente : OpenAI, « AI use is accelerating. So is the gap between companies. », 15 décembre 2026 (https://openai.com/index/enterprise-ai-in-2027/). Elle passe par le flux OpenAI, donc détectable, mais aucune règle ne la rattache à `adoption-ia-entreprise`.
- Eurostat, « 1 in 3 EU businesses used AI in 2026 », 15 décembre 2026 (https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20261215-2) : déjà cité dans `adoption-ia-entreprise`.

**Proposition.** Inscrire Terminal-Bench et le changelog Artificial Analysis. Faire exécuter par le script les sources `weekly` le lundi et `monthly` le premier jour ouvré. Ajouter une table de routage mot-clé vers jeu de données (survey, report, index, study vers adoption et coût ; leaderboard, benchmark vers benchmarks).

### P1-4. Calendrier : semaine seulement

La section 3 programme le script « every weekday ». Un événement du samedi ou du dimanche n'est vu que le lundi, donc pas le jour même. Sur 90 jours, cela concerne par exemple les week-ends des 12 et 13, 19 et 20, 26 et 27 décembre.

**Proposition.** Exécuter le script 7 jours sur 7 : il coûte 0 $ et environ 20 secondes. L'agent ne traite le week-end que s'il y a une alerte matérielle.

### P2. Points mineurs

- Les redirections inter-domaines sont listées mais ne comptent pas comme alerte tant que l'URL finale ne change pas d'un run à l'autre. Acceptable pour les 8 redirections connues, à condition de les consigner une fois comme examinées.
- `mistral_pricing` affiche un sélecteur USD / EUR ; vérifier quelle devise est capturée.
- Les prix OpenRouter sont ceux d'un revendeur : ils servent à découvrir, pas à publier. Le protocole le dit, mais un changement de prix OpenRouter peut venir d'un changement de fournisseur et non du tarif officiel.

## 2. Rejeu des 90 derniers jours (1er octobre au 30 décembre 2026)

Légende : « oui » = une source quotidienne du registre l'aurait signalé le jour même ou le jour ouvré suivant ; « partiel » = détectable seulement par un chemin indirect ou non compté ; « non » = aucune source ni règle ne le remonte.

| Date | Événement | Source | Détection par le protocole actuel | Motif |
|---|---|---|---|---|
| 29/09 (juste avant la fenêtre) | Pro 500 lancé, Pro 200 rouvert | https://help.openai.com/en/articles/6825453-chatgpt-release-notes | non à l'époque ; oui désormais si la carte ou le Help Center change | Notes de version non suivies ; Help Center Pro ajouté depuis |
| 06/10 | Mistral Large 4 | https://mistral.ai/news/mistral-large-4/ | partiel | `mistral_news` en diff : billet sans prix classé mineur ; flux RSS Mistral non inscrit |
| 07/10 | Claude Haiku 5.5 | https://platform.claude.com/docs/en/release-notes/overview | partiel | Pas de flux Anthropic ; OpenRouter seulement |
| 12/10 | Meta Muse Wonder | https://about.fb.com/news/2026/10/introducing-muse-wonder-models/ | partiel | OpenRouter `meta/muse-wonder` ; pas de flux Meta ; absent des pages |
| 15/10 | Muse Spark Open (open-weight) | https://huggingface.co/blog/meta-muse-spark-open | oui | Flux HF blog |
| 16/10 | Beam, Reflection AI | https://huggingface.co/blog/reflection-beam | oui | Flux HF blog |
| 23/10 | Kimi K3.1 Pro | OpenRouter `moonshotai/kimi-k3.1-pro`, HF `moonshotai` | oui | OpenRouter et organisation suivie |
| 26/10 | GPT-6.1 Terra | https://openai.com/index/introducing-gpt-6-1-terra | oui | Flux OpenAI |
| 29/10 | Quotas Work et Codex doublés sur Pro 100 et Pro 500 | https://help.openai.com/en/articles/6825453-chatgpt-release-notes | non | Changement de quota sans changement de prix ; notes de version non suivies |
| 30/10 | Max 20x renommé Ultra, 200 $ | https://claude.com/changelog/ultra-plan | partiel | Page `claude.com/pricing` quotidienne si le libellé change ; changelog Anthropic non inscrit |
| 09/11 | Claude Fable 5.2 | OpenRouter `anthropic/claude-fable-5.2` | partiel | Pas de flux Anthropic ; OpenRouter seulement |
| 10/11 | Gemini 4 Carbon | https://aistudio.google.com/docs/changelog | oui | Flux DeepMind |
| 17/11 | GPT-6.2 Astra et Sol | https://openai.com/index/introducing-gpt-6-2-astra-sol | oui | Flux OpenAI |
| 18/11 | Gemini 4 Neon | https://aistudio.google.com/docs/changelog | oui | Flux DeepMind |
| 20/11 | Inkling 2 Mini | https://thinkingmachines.ai/news/inkling-2-mini/ ; https://huggingface.co/blog/inkling2mini | partiel | Flux HF blog si dans les 15 premiers ; radar HF non (voir P0-3) |
| 23/11 | GLM-5.4 | HF `zai-org/GLM-5.4` | oui | Organisation suivie et trending |
| 30/11 | The X Subscription, fusion Cursor / Grok Build (date selon un comparateur tiers, https://www.neuralminute.com/comparisons/grok-build-vs-cursor/) | https://docs.x.ai/x-subscription/pricing | oui désormais | Règle de redirection ajoutée ; pages inscrites |
| 01/12 | Amazon Ergo open-weight | https://www.aboutamazon.com/amazon-ergo | partiel | OpenRouter `amazon/ergo-1.0` comme modèle API ; radar open-weight non |
| 01/12 | Fin du tarif de lancement Gemini Carbon | https://aistudio.google.com/docs/changelog | non | Page tarifaire Gemini lue vide |
| 03/12 | MiniMax M4 | OpenRouter `minimax/minimax-m4` ; https://platform.minimax.io/docs/pricing/overview | oui | OpenRouter et page MiniMax |
| 04/12 | Qwen4-35B-A3B | https://huggingface.co/blog/qwen4 | oui | Flux HF blog, organisation suivie |
| 11/12 | GPT-6.3 Astra | https://openai.com/index/introducing-gpt-6-3-astra | oui | Flux OpenAI |
| 14/12 | DeepSeek-V4.1-Flash-1214 | https://api-docs.deepseek.com/updates/ | partiel | Même nom d'API et même prix ; identifiant daté sur OpenRouter et HF |
| 15/12 | Étude OpenAI sur l'écart entre entreprises | https://openai.com/index/enterprise-ai-in-2027/ | partiel | Flux OpenAI, mais aucun routage vers `adoption-ia-entreprise` |
| 17/12 | Mistral 5 Nano et Flash | https://mistral.ai/news/mistral-5/ | oui | HF organisations suivies et trending |
| 18/12 | Gemini Helium | https://aistudio.google.com/docs/changelog | oui | Flux DeepMind |
| 18/12 | Muse Glimmer 1.5 | HF `meta-models/Muse-Glimmer-1.5-30B` | oui | Trending ; attention au `limit=5` |
| 21/12 | Claude Opus 5.6 et Sonnet 5.6 | https://claude.com/changelog/claude-opus-5-6-and-sonnet-5-6 | partiel | Pas de flux Anthropic ; OpenRouter |
| 22/12 | Kimi K3.2 Flash | OpenRouter `moonshotai/kimi-k3.2-flash` | oui | OpenRouter ; la page Kimi elle-même ne remonte pas ses prix |
| 23/12 | Neutrino-2, Fermion Research | HF `FermionResearch/Neutrino-2` | oui | Trending n° 3 |

Bilan : sur 30 événements, 17 auraient été détectés par une source quotidienne, 10 seulement partiellement, 3 non. Les sorties de modèles API sont plutôt bien couvertes grâce à OpenRouter. Les trous portent sur les plans et quotas, les changements de prix Gemini et Kimi, les acteurs open-weight non suivis, Anthropic et Mistral faute de flux, et les études.

## 3. Acteurs, plans, régions et types de sources manquants

- Acteurs : Meta (API et Muse), Amazon (Ergo), Thinking Machines, Aleph Alpha, Reflection AI, Tencent, inclusionAI, Perplexity (Hydra 1 Flash le 16/12 selon ArtificialWatch, non recoupé), Google Antigravity.
- Plans : Mistral Max ; paliers Pro 200 et Pro 500 (proposés dans l'audit) ; offres éducation ; offres équipe Antigravity et Gemini Team.
- Régions : grilles EUR officielles d'OpenAI et Google ; sélecteur EUR de Mistral ; prix Inde en roupies visible dans l'instantané Grok Build (`₹649/mo`).
- Types de sources : notes de version et changelogs, flux RSS Anthropic, Meta, Mistral, pages Markdown de documentation, études d'éditeurs (OpenAI Signals).

## 4. Correctifs proposés, par ordre

1. Rendre détectables Gemini et Kimi, et traiter une page vide comme une erreur (P0-1).
2. Gérer la devise affichée et les grilles EUR (P0-2).
3. Filtrer, regrouper et élargir le radar open-weight, avec watchlist persistante (P0-3).
4. Compter les alertes d'organisations suivies et suivre les changelogs pour les nouvelles versions (P0-4).
5. Ajouter les flux et changelogs officiels manquants (P1-1).
6. Faire un inventaire initial complet des paliers, dont Mistral Max et Antigravity (P1-2).
7. Inscrire Terminal-Bench et le changelog Artificial Analysis, automatiser hebdo et mensuel (P1-3).
8. Passer à 7 jours sur 7 (P1-4).

Coût : ces ajouts représentent environ 25 requêtes HTTP gratuites par jour de plus, sans LLM tant qu'il n'y a pas d'alerte.
