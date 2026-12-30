# Relecture critique : fiabilité et sûreté des chiffres

> Document historique. Les règles en vigueur sont dans [METHODOLOGY.md](../METHODOLOGY.md) ; les retouches faites avant publication sont listées dans [REVIEW-opus.md](../REVIEW-opus.md), section 8.

Relecteur : angle « fiabilité et sûreté des chiffres » (zéro chiffre faux publié).
Date : 30 décembre 2026, tests effectués entre 17h39 et 18h10 (heure de Paris).
Périmètre lu : `METHODOLOGY.md`, `sources/registry.yaml`, `gap-audit.md`, `scripts/daily_watch.py`, `reports/2026-12-30.md`, `rejected.md` (racine et `methodology/`), `studies.csv`, `proposed-data-fixes/`, `state/pages/`, les `validate.py` des pages.
Aucun fichier de la méthodologie ni le script n'a été modifié. Rien n'a été poussé, personne n'a été contacté.
Note : relancer `daily_watch.py` écrase `state/` et `reports/2026-12-30.*`. J'ai sauvegardé ces fichiers avant le test puis je les ai restaurés à l'identique (SHA-256 vérifiés).

## Verdict

Le protocole est bien pensé sur le papier (source primaire, tiers de confiance, PR brouillon, pas de merge sans l'OK écrit de Stan), mais **le capteur quotidien est aveugle sur 2 des 18 pages suivies**, et **l'audit du 30 décembre contient une affirmation fausse sur la devise des offres OpenAI**. En l'état, la veille peut afficher « 0 alerte matérielle » alors qu'un prix Gemini ou Kimi a changé, et les correctifs proposés pour ChatGPT Pro risquent de publier une devise qui ne correspond pas à ce que voit un lecteur en France.

---

## Problèmes classés par gravité

### CRITIQUE 1. Gemini et Kimi : le diff quotidien ne voit aucun prix (faux négatif total)

- `state/pages/google_gemini_api_pricing.json` : `text_len = 0`, `signals_count = 0`. La page `ai.google.dev/gemini-api/docs/pricing` redirige vers `aistudio.google.com/docs/pricing` et livre tout son contenu (Markdown, 599 montants en $) **dans une balise `<noscript>`**. `VisibleTextExtractor` ignore `noscript`, donc le texte extrait est vide et le hash est celui d'une chaîne vide, pour toujours.
- `state/pages/kimi_api_pricing.json` : `text_len = 3837`, `signals_count = 0`. Le texte visible ne contient que la prose (« Prices exclude applicable taxes », etc.). Le tableau des prix est dans la charge RSC de la page, sous forme de chaînes JS (`rows:[[...children:`kimi-k3.2-flash`}),`$0.30 / MTok`...`).
- Conséquence : un changement de prix Gemini ou Kimi ne produit **aucune alerte**, ni matérielle ni mineure. Le rapport du jour affiche pourtant « HTTP/Fetch errors: 0 ».
- La méthodologie (§3, étape A.4) affirme que le script « records ... extracted price-signal lines ». Elle ne prévoit aucun contrôle de santé du type « page tarifaire avec 0 signal = capteur aveugle ».

**Solutions testées :**
| Cas | Solution | Résultat du test |
|---|---|---|
| Gemini | Lire le `<noscript>` (ne plus l'ignorer) ou récupérer l'export Markdown officiel `https://aistudio.google.com/docs/pricing.md` | `curl -A curl/8.0` reçoit `content-type: text/markdown`, 128 404 octets, 599 montants. Le prototype `reviews/patches/robust_extract.py` lit le noscript : 560 lignes de prix, santé `ok`. |
| Gemini | Chrome headless via Playwright (déjà installé : `playwright` Python + Google Chrome 157) | HTTP 200, 54 719 caractères rendus, 296 montants, 8,8 s. |
| Kimi | Extraire les lignes `rows:[...]` de la charge RSC (prototype) | 7 lignes modèle + prix, par ex. `kimi-k3.2-flash \| $0.30 / MTok \| $1.20 / MTok ...`, `kimi-k3.1-pro \| $2.00 \| $10.00`, conformes aux valeurs publiées (prix-08, prix-17). Santé `ok`. |
| Kimi | Chrome headless via Playwright | HTTP 200, tableau rendu : `kimi-k3.2-flash $0.30 / $1.20`, `kimi-k3.1-pro $2.00 / $10.00`, mention « Prices exclude applicable taxes ». |
| Kimi | Export `.md` | **À ne pas utiliser** : `https://platform.kimi.ai/docs/pricing/chat.md` répond 200 mais son tableau est vide (`<tbody />`), 0 montant. |

### CRITIQUE 2. Devise géolocalisée : l'audit affirme « aucun prix public en EUR » alors que les pages OpenAI servent des euros depuis la France

- L'audit (`gap-audit.md` §1.1) et `methodology/studies.csv` (ligne 5) affirment : « Même en version française officielle, OpenAI publie les tarifs en dollars américains (100 $US, 200 $US, 500 $US) » et « aucun prix public en EUR ».
- **Vérifié en direct le 30/12/2026 depuis la box (IP française)** :
  - `https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers` : « Monthly price ( EUR ) », Pro 100 **€103**, Pro 200 **€229**, Pro 500 **€510**. Aucun « $ » dans la page.
  - `https://help.openai.com/fr-fr/articles/9793128-about-chatgpt-pro-tiers` : « Tarif mensuel ( EUR ) », **103 €**, **229 €**, **510 €**.
  - `https://chatgpt.com/pricing/` et `/fr-FR/pricing/` : Go 8 €, Plus 23 €, « À partir de 103 € / mois », « 103 € avec Pro 100, 229 € avec Pro 200 ou 510 € avec Pro 500 ».
  - En revanche `developers.openai.com/codex/pricing/` (redirigé vers `learn.chatgpt.com/docs/pricing`) affiche bien **$0, $8, $20, $100** et « Plans at $100, $200, or $500 USD per month ».
- Même phénomène chez Google : `https://gemini.google/subscriptions/` (URL du registre) sert la version France en euros : AI Plus **4,99 €**, AI Pro **21,99 €**, Ultra **99,99 €** (5x) et **219,99 €** (20x). La version US `https://gemini.google/us/subscriptions/?hl=en` affiche **$4.99, $19.99, $99.99, $199.99**, qui sont les valeurs publiées (prix-27 à prix-29). Les montants en euros ne sont donc pas une simple conversion, ce sont des prix locaux différents.
- Le script envoie `Accept-Language: en-US`, mais la devise dépend de l'IP, pas de la langue. Un changement de machine d'exécution (autre pays) ferait basculer la devise et déclencherait une fausse alerte, ou pire, un agent pourrait « corriger » un prix USD en prix EUR local.
- Les pages ne précisent pas HT ou TTC pour ces montants en euros (aucune mention de TVA trouvée sur les pages OpenAI consultées).

**Solution proposée :**
1. Pour chaque prix, consigner `currency`, `tax` (HT / TTC / non précisé), `locale_or_region` de la page servie et l'URL exacte lue.
2. Fixer une règle explicite : prix de référence = grille USD officielle, lue sur une URL qui l'affiche en USD (pour OpenAI : `learn.chatgpt.com/docs/pricing` ; pour Google : `gemini.google/us/subscriptions/?hl=en`). Si la page FR officielle affiche un prix local en euros, le publier comme prix local distinct (« 229 € en France ») et jamais comme conversion.
3. Ajouter au registre un champ `expected_currency` par page ; le script alerte si les symboles de devise observés changent.
4. Corriger `gap-audit.md` §1.1 et la ligne 5 de `methodology/studies.csv` avant toute publication. Les correctifs proposés (« 100 $, 200 $ ou 500 $ par mois ») restent défendables s'ils sont sourcés sur la page Codex en USD, mais il faut le dire et décider avec Stan s'il faut aussi afficher les prix France en euros.
5. Trancher HT/TTC : quand la source ne le dit pas, écrire « taxes non précisées par la source » plutôt que de supposer.

### ÉLEVÉ 3. Pages anti-bot : Perplexity est lisible en headless, LMArena non

| Page | curl | Chrome headless (Playwright) | Alternative primaire testée |
|---|---|---|---|
| `perplexity.ai/pro` | 403, « Just a moment... » | **200**, page rendue. Pro **$17 /month** et Max **$167 /month**, tous deux « or equivalent, when billed annually » | non nécessaire |
| `lmarena.ai/leaderboard` | 403, redirigé vers `arena.ai/leaderboard` | **403**, challenge Cloudflare toujours affiché | **Dataset officiel `lmarena-ai/leaderboard-dataset`** sur Hugging Face, mis à jour le 30/12/2026 à 05h02 (Paris). Fichier `text/latest-00000-of-00001.parquet` (656 Ko). Lu avec pyarrow (installé dans un venv jetable) : catégorie `overall`, `leaderboard_publish_date = 2026-12-28`, rang 1 GPT-6.3 Astra (Max) 1546,8 ; rang 2 Gemini 4 Carbon (High) 1541,5. |
| `livebench.ai` | 200 mais « enable JavaScript » | **200**, classement rendu (Claude Opus 5.6 : 87,4) | CSV statique `https://livebench.ai/data/20261216/table.csv` (200, 39 lignes). Le nom du dossier est la date de release, à découvrir dans le JS. |

Attention Perplexity : les prix affichés sont des équivalents mensuels en facturation annuelle. Il faut relever aussi le prix mensuel, ou publier la mention « facturé annuellement ». Les extraits de recherche cités dans `rejected.md` (Max 200 $/mois) ne doivent pas être utilisés.

Ne pas contourner Cloudflare (pas de résolveur de challenge, pas d'usurpation) : pour LMArena, passer par le dataset officiel de l'éditeur.

### ÉLEVÉ 4. Redirections inter-domaines : 8 sur 18, listées mais jamais qualifiées

- Le rapport liste chaque jour les 8 redirections, même stables. Elles ne comptent comme matérielles que si `final_url` change par rapport à l'état précédent. Une redirection déjà présente lors de l'initialisation n'est donc jamais signalée comme à instruire.
- Le script ne garde que l'URL finale, pas la chaîne (`developers.openai.com/codex/pricing/` fait deux sauts : 308 vers `/codex/pricing`, puis 308 vers `learn.chatgpt.com/docs/pricing`).
- Le contenu servi après redirection peut être celui d'un autre produit ou d'une autre région. Exemple vérifié : les redirections xAI vers `docs.grok.com` servent bien les prix attendus, mais la page Cursor/Grok Build contient aussi « ₹649/mo, tax inclusive » (prix Inde TTC) dans le même texte, ce qui peut être repris par erreur.
- Aucune URL canonique de remplacement n'est écrite dans le registre : les `studies.csv` citent encore `docs.x.ai`, `platform.moonshot.ai`, `ai.google.dev`.

**Solution :** pour chaque redirection, ajouter au registre `canonical_url` (destination), `redirect_expected: true/false`, `redirect_checked_on`. Une redirection attendue et inchangée est silencieuse ; une redirection nouvelle ou inattendue devient une alerte « à instruire » avec la chaîne complète, le titre de la page d'arrivée et le nom du produit trouvé. Contrôle mensuel : comparer l'URL citée dans `studies.csv` et l'URL finale.

### ÉLEVÉ 5. Les alertes sont consommées et le rapport du jour est écrasé

- Test hors ligne (cas M du tableau en fin de document) : un changement de prix est détecté au premier passage, puis un second passage le même jour avec le même contenu renvoie **0 alerte**, car l'état a déjà été remplacé.
- Le nom du rapport est la date UTC : une relance écrase le rapport précédent. C'est arrivé pendant mon test ; j'ai restauré l'original.
- `main()` renvoie toujours le code 0, même si des sources sont en erreur. Une routine ne peut pas détecter l'échec par le code de sortie.
- `tracked_org_recent` contient aujourd'hui 2 éléments `is_new_alert: true` (NVIDIA Dory2.0 4B), mais ce champ n'entre pas dans `material_alert_count`, qui vaut 0.

**Solution :** journal d'alertes en ajout seul (`reports/alerts.jsonl`) avec statut `open/verified/rejected` ; ne mettre à jour l'état de référence qu'après traitement de l'alerte ; nommer les rapports avec l'heure ; code de sortie non nul si une source est en erreur ou aveugle ; inclure les alertes d'organisations suivies dans le compteur.

### MOYEN 6. Faux positifs du diff

- Cas B du harness : une date de pied de page placée dans un `<footer>` (balise non reconnue comme bloc) se colle à la ligne de prix précédente. Changer seulement la date rend l'alerte **matérielle**. Correctif : ajouter `footer`, `header`, `nav`, `aside`, `span` n'est pas nécessaire mais les conteneurs doivent produire un saut de ligne ; et retirer les motifs de date avant le hash des signaux.
- Cas I : une bannière promotionnelle contenant un montant (« save $5 ») est matérielle. C'est acceptable si l'agent vérifie, mais il faut classer ces alertes comme « à vérifier » et non comme changement de prix.
- La regex de signaux contient `\bMax\b`, `\bUltra\b`, `\bSuper\b`, `\bPro (100|200|500)\b` : toute phrase marketing contenant ces mots devient un signal et peut déclencher une alerte sans changement de prix.
- Cas réel du jour : `google_ai_subscriptions` a changé de `text_hash` sans changement de signaux, classé correctement en mineur.
- Les lignes de signaux sont stockées tronquées à 120 (cas H : 130 signaux, 120 stockés). Le hash porte sur la liste complète, donc la détection marche, mais l'aperçu du diff peut être incomplet.

### MOYEN 7. Autres faux négatifs

- Cas C : un prix modifié uniquement dans un `<script type="application/json">` n'est pas détecté (même mécanisme que Kimi).
- Cas D : prix dans `<noscript>` non détecté (même mécanisme que Gemini).
- Cas L : ajout de la mention « Including taxes » classé mineur. Si la page bascule d'un affichage HT à TTC sans changer le nombre, rien n'est signalé comme matériel. Mistral expose les deux libellés dans le HTML (« Excluding taxes » visible, « Including taxes » masqué) et un `data-taxrate="20"`.
- Cas K : un 403 est à la fois erreur et changement matériel, ce qui est correct, mais l'état est écrasé par la page de challenge (0 signal). Au retour à 200, nouvelle alerte. Acceptable.
- Cas N : une exception réseau n'écrase pas l'état, correct.
- Pages `weekly` et `monthly` du registre (Artificial Analysis, ARC, SWE-bench, ANSSI, Eurostat, JetBrains, AWS, aide Anthropic Ultra) : jamais récupérées par le script, aucun état. Leur contrôle dépend entièrement de l'agent.

### MOYEN 8. Archivage insuffisant

- La méthodologie dit que le script « stores local text snapshots ». En réalité `state/pages/*.json` ne garde que le hash, la longueur et au plus 120 lignes de signaux. Impossible de prouver après coup ce que disait la page.
- Wayback : l'API de disponibilité répond, mais la récupération des captures a renvoyé **HTTP 429** trois fois aujourd'hui. L'archivage ne peut pas dépendre de Wayback seul.

**Solution :** stocker le texte extrait (et le HTML brut compressé) de chaque page à chaque passage où le hash change, dans `state/archive/<id>/<horodatage>.txt.gz`, avec URL finale, statut, devise observée. Pour chaque chiffre publié, garder l'extrait exact de la source (« quote ») dans `studies.csv` ou un fichier jumeau.

### MOYEN 9. Chaîne de publication : pas de contrôle du chiffre lui-même

- Les `validate.py` existants vérifient la structure, les tirets, les pronoms, les tarifs journaliers, SOC 2 / ISO / HDS, la cohérence `statsCount` / `studies.csv`. **Aucun ne vérifie qu'un chiffre du JSON figure dans la source**, ni que FR et EN portent le même nombre, ni la devise, ni HT/TTC.
- Le contrôle de cohérence inter-pages (§3 B.4 et §4.5) est décrit mais aucun script ne l'implémente dans `methodology/scripts/`.
- Les correctifs proposés n'ont pas de champ `currency`, `tax`, `quote`, `verified_at`, ni de statut de revue. `prix-modeles-ia.patch.json` propose prix-23 sans indiquer la région de prix.
- `coding-05` contient déjà la note « Offres Pro à 100 $, 200 $ ou 500 $ par mois » alors que `figure` dit « à partir de 100 $ par mois » : incohérence interne visible, qu'un contrôle simple aurait relevée.

**Solution : porte de publication en 6 étapes**
1. Détection (script) : alerte ouverte dans le journal.
2. Vérification primaire par l'agent : extrait exact, devise, taxes, région, date, archive locale.
3. Double lecture : un second passage indépendant relit la source (ou une deuxième URL officielle) et confirme chiffre, devise et taxes. Obligatoire pour tout prix d'abonnement à paliers.
4. `validate_numbers.py` (à créer) : chaque nombre de `figure` FR et EN présent dans l'extrait archivé ; FR et EN mêmes nombres ; `unit` cohérent avec la devise de l'extrait ; aucun « à partir de » sans paliers listés ; cohérence inter-pages (même modèle, même prix dans prix-modeles-ia, prix-intelligence-ia, coding-agents) ; `checkedAt` = date de vérification.
5. `validate.py` éditorial existant + previews FR/EN en 200.
6. PR brouillon, relecture humaine, **merge uniquement après l'OK écrit de Stan**.

### FAIBLE 10. Divers

- Le radar Hugging Face remonte des modèles hors LLM (TinyASR, TTS, vidéo) parmi les « breakouts » : bruit, sans risque direct sur les chiffres.
- Les coûts annoncés supposent 0 alerte les jours calmes ; avec les faux positifs ci-dessus et les pages hebdomadaires non automatisées, le coût réel de vérification sera plus élevé, mais reste faible une fois le capteur corrigé.

---

## Résultats des tests

### Relance de `daily_watch.py` (17h39, heure de Paris)
- Durée 8 s, code 0, 0 alerte matérielle, 1 diff mineur (`google_ai_subscriptions`), 8 redirections inter-domaines, 0 erreur HTTP.
- 2 alertes `tracked_org_recent` nouvelles non comptées.
- État et rapports restaurés ensuite à l'identique.

### Pages difficiles
- Playwright + Chrome headless installés et fonctionnels sur cette machine.
- Gemini : noscript ou `.md` suffisent, headless fonctionne.
- Kimi : charge RSC ou headless ; `.md` inutilisable.
- Perplexity : headless fonctionne (Pro 17 $, Max 167 $, équivalent mensuel annuel).
- LMArena : headless bloqué par Cloudflare ; dataset HF officiel lisible.
- LiveBench : headless fonctionne ; CSV `/data/20261216/table.csv` lisible.

### Harness de diff (copie du script, pages simulées)
| Cas | Résultat | Lecture |
|---|---|---|
| A prix visible modifié | matériel | correct |
| B date seule dans footer collé | matériel | faux positif |
| C prix modifié dans JSON script | rien | faux négatif |
| D prix modifié dans noscript | rien | faux négatif |
| E $ vers € même nombre | matériel | correct |
| F soft 404 en 200 | matériel | correct |
| G palier « Ultra 300 per month » | matériel | correct |
| H changement au-delà du 120e signal | matériel | correct |
| I bannière promo avec montant | matériel | faux positif possible |
| J nouvelle redirection inter-domaine | matériel | correct |
| K 403 | matériel + erreur | correct |
| L mention taxes ajoutée | mineur | faux négatif possible |
| M relance après alerte | alerte disparue | perte d'alerte |

## Fichiers produits
- `reviews/reliability.md` (ce document)
- `reviews/patches/robust_extract.py` : prototype d'extraction robuste (noscript, export Markdown, charge RSC Kimi, contrôle de santé BLIND, devises observées). Non branché au script, non versionné.
