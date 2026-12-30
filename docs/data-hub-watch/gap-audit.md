# Audit des trous et écarts du Data Hub (v2, 30 décembre 2026)

> Document historique. Les règles en vigueur sont dans [METHODOLOGY.md](METHODOLOGY.md) ; les retouches faites avant publication sont listées dans [REVIEW-opus.md](REVIEW-opus.md), section 8.

Date de vérification : 30 décembre 2026 (Europe/Paris, UTC+1).
Périmètre : les 9 jeux de données du Data Hub de www.thevibecompany.co (/fr/data et /en/data), vérifiés directement sur les sources primaires depuis une adresse IP en France et une autre aux États-Unis, plus Chrome headless (Playwright) pour Perplexity.
Aucune donnée publiée (`fr.json` / `en.json`) n'a été modifiée. Les correctifs proposés feront l'objet d'une autre PR, chaque chiffre vérifié est consigné dans [studies.csv](studies.csv) et chaque source écartée ou partiellement bloquée dans [rejected.md](rejected.md).

---

## 0. Correction critique de la v1 : double devise officielle (EUR France vs USD)

La v1 affirmait à tort qu'OpenAI publiait ses tarifs uniquement en USD même en France (parce que l'audit v1 avait lu les pages depuis une IP américaine). Une vérification directe depuis une IP française (30 décembre 2026) confirme l'affichage en euros :
- **OpenAI ChatGPT (France, EUR)** : `https://chatgpt.com/fr-FR/pricing/` et `https://help.openai.com/fr-fr/articles/9793128-about-chatgpt-pro-tiers` affichent **0 €** (Free), **8 €** (Go), **23 €** (Plus), **103 €** (Pro 100), **229 €** (Pro 200) et **510 €** (Pro 500) par mois (tarifs grand public France en euros, taxes non précisées par la source ; Business affiché à 21 € / 26 € Standard et 105 € / 130 € Premium sur `https://openai.com/business/pricing/`).
- **OpenAI Codex / US (USD)** : `https://developers.openai.com/codex/pricing/` (redirigé vers `https://learn.chatgpt.com/docs/pricing`) et les pages OpenAI vues depuis les États-Unis affichent **0 $**, **8 $**, **20 $**, **100 $** (Pro 100), **200 $** (Pro 200) et **500 $** (Pro 500) USD par mois.
- **Google AI Subscriptions (France EUR vs US USD)** : `https://gemini.google/subscriptions/` (servi en France) affiche AI Plus **4,99 €**, AI Pro **21,99 €**, AI Ultra **99,99 €** (5x) et **219,99 €** (20x) par mois ; la page US `https://gemini.google/us/subscriptions/?hl=en` affiche **$4.99**, **$19.99**, **$99.99** et **$199.99** par mois.
- **Mistral AI (EUR et USD HT)** : `https://mistral.ai/pricing/` expose dans son attribut `data-prices` les deux devises officielles hors taxes (TVA France 20 % activable) : Pro **14,99 € / $14.99**, Max **74,99 € / $74.99**, Team **24,99 € / $24.99** par utilisateur et par mois HT.

**Règle v2 appliquée aux patches :** la page FR publie le prix officiel affiché en France en EUR (avec mention TTC ou HT selon la source), la page EN publie le prix officiel en USD, et les deux URL primaires sont consignées dans `studies.csv`. Aucune conversion inventée.

---

## 1. Trous d'abonnements et d'offres vérifiés sur source primaire

### 1.1 OpenAI ChatGPT Pro (3 paliers : Pro 100, Pro 200, Pro 500) et Codex
- **Pages concernées** : `prix-modeles-ia` (`prix-23`) et `coding-agents` (`coding-05`).
- **Trou** : les pages n'affichaient que « à partir de 100 $ par mois » sans les paliers Pro 200 et Pro 500, ni les tarifs EUR affichés en France. Il manquait aussi Codex Free (0 $) et Codex Go (8 $).
- **Valeurs vérifiées le 30/12/2026** :
  - FR (France, EUR) : **103 €, 229 € ou 510 € par mois** (Go 8 €, Plus 23 €). Sources : `https://help.openai.com/fr-fr/articles/9793128-about-chatgpt-pro-tiers`, `https://chatgpt.com/fr-FR/pricing/`.
  - EN (US, USD) : **$100, $200, or $500 per month** (Codex Free $0, Go $8, Plus $20). Sources : `https://developers.openai.com/codex/pricing/` (`https://learn.chatgpt.com/docs/pricing`), `https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers`.

### 1.2 Mistral Max (nouveau palier manquant)
- **Page concernée** : `prix-modeles-ia` (chapitre `abonnements`).
- **Trou** : seul Mistral Pro (14,99 $) et Team (24,99 $) figuraient sur la page ; **Mistral Max** était absent.
- **Valeurs vérifiées le 30/12/2026** : **74,99 € HT / mois** (FR, TVA France 20 % soit 89,99 € TTC sur la page avec bascule taxes) et **$74.99 / month excl. tax** (EN). Source : `https://mistral.ai/pricing/`.

### 1.3 Google AI Subscriptions (grilles EUR France vs USD US)
- **Page concernée** : `prix-modeles-ia` (`prix-27`, `prix-28`, `prix-29`).
- **Trou** : la page FR publiait uniquement les prix USD alors que Google affiche une grille officielle EUR différente en France.
- **Valeurs vérifiées le 30/12/2026** :
  - FR (France, EUR) : Plus **4,99 €**, Pro **21,99 €**, Ultra **99,99 €** (5x) / **219,99 €** (20x) par mois. Source : `https://gemini.google/subscriptions/`.
  - EN (US, USD) : Plus **$4.99**, Pro **$19.99**, Ultra **$99.99** / **$199.99** per month. Source : `https://gemini.google/us/subscriptions/?hl=en`.

### 1.4 Google Antigravity (absent de coding-agents)
- **Page concernée** : `coding-agents` (chapitres `prix-individuels` et `prix-equipes`).
- **Trou** : totalement absent du hub et du registre v1.
- **Valeurs vérifiées le 30/12/2026** : Individual **$0/month**, Google AI Pro **$19.99/month**, Google AI Ultra **from $99.99/month**, Gemini Team Standard **$20/seat/month** (annuel) ou **$25** (mensuel), Gemini Team Premium **$100/seat/month** (annuel) ou **$125** (mensuel), Gemini Enterprise **from $30/seat/month** (annuel). Source : `https://antigravity.google/pricing/`.

### 1.5 Perplexity Pro et Perplexity Max (vérifiés via Chrome headless)
- **Page concernée** : `prix-modeles-ia` (chapitre `abonnements`).
- **Trou** : en v1, `perplexity.ai/pro` retournait 403 en curl et n'était pas vérifié. En v2, Playwright + Chrome headless lit HTTP 200.
- **Valeurs vérifiées le 30/12/2026** : Perplexity Pro **$17 / month** (facturé annuellement, +$40 bonus Computer credits) ; Perplexity Max **$167 / month** (facturé annuellement, 10 000 crédits mensuels, +$350 bonus Computer credits). Source : `https://www.perplexity.ai/pro`. Note : les tarifs mensuels sans engagement annuel ne s'affichent pas sans interaction authentifiée et restent écartés.

### 1.6 xAI / The X Subscription et Grok Build (ex-Cursor)
- **Pages concernées** : `prix-modeles-ia` et `coding-agents`.
- **Valeurs vérifiées le 30/12/2026** : Plus **$8/mo** ($80/yr), Premium **$30/mo** ($300/yr), Super **$100/mo** ($1,000/yr), Ultra **$200/mo** ($2,000/yr), Teams **$30, $100 ou $200/siège/mois** (hors taxes). Sources : `https://docs.x.ai/x-subscription/pricing` (redirige vers `https://docs.grok.com/developers/x-subscription/pricing`) et `https://cursor.com/help/account-and-billing/pricing`.

### 1.7 Offres Éducation (inventaire vérifié)
- **GitHub Copilot Student** : gratuit pour étudiants vérifiés (« Verified students have access to the GitHub Copilot Student plan »), `https://github.com/features/copilot/plans`.
- **ChatGPT Edu** : sur devis / pas de prix public affiché, `https://chatgpt.com/business/education/`.
- **Claude for Education (Higher Education / K-12)** : liens dédiés sur `https://claude.com/pricing`, sans tarif public individuel sur la grille principale.
- **Perplexity Education** : remise étudiante mentionnée en FAQ sur `https://www.perplexity.ai/pro`, sans montant public sur la carte.

---

## 2. Trous API et modèles frontières / open-weight

### 2.1 Prix API manquants sur `prix-modeles-ia`
- **MiniMax-M4** : **$0.80** entrée / **$3.10** sortie par million de tokens (cache read $0.05) ; **MiniMax-M4-Highspeed** : **$1.60** / **$6.20** (cache $0.10). Source : `https://platform.minimax.io/docs/pricing/overview`.
- **Mistral 5 Flash (preview)** : **$0.21** entrée / **$0.60** sortie par million de tokens (cache $0.025). Source : `https://mistral.ai/news/mistral-5/`.
- **Nouvelles pages API officiellement inscrites au registre v2** : Meta Model API (`https://dev.meta.ai/docs/pricing-rate-limits`), Alibaba Cloud Qwen (`https://www.alibabacloud.com/help/en/model-studio/model-pricing`), Z.ai GLM (`https://docs.z.ai/guides/overview/pricing`), Gemini Markdown (`https://aistudio.google.com/docs/pricing.md`), Kimi RSC (`https://platform.kimi.ai/docs/pricing/chat`).

### 2.2 Modèles open-weight manquants ou en watchlist (`modeles-open-weight` et `sorties-modeles-ia`)
Tous vérifiés sur l'API Hugging Face le 30/12/2026 et désormais capturés par le radar v2 :
- **Meta Muse Glimmer 1.5** (`meta-models/Muse-Glimmer-1.5-30B`) : 30B, Apache 2.0, créé le 2026-12-10, 2 470 likes, 106 653 téléchargements.
- **Amazon Ergo** (`Amazon-FMR/Ergo`) : `text-generation`, créé le 2026-11-23 (annoncé le 01/12/2026 sur `https://www.aboutamazon.com/amazon-ergo`), **3 470 likes**, 98 411 téléchargements, licence `other`.
- **Inkling 2 Mini** (`thinkingmachines/Inkling-2-Mini`) : `image-text-to-text`, créé le 2026-11-17 (annoncé le 20/11/2026 sur `https://thinkingmachines.ai/news/inkling-2-mini/`), **5 078 likes**, 453 258 téléchargements, licence **Apache 2.0**.
- **Aleph Alpha Bienenelfe 1 / 1.1** (`Aleph-Alpha/Bienenelfe-1`, `Bienenelfe-1.1`) : acteur souverain allemand pertinent pour `ia-souveraine`, licence **Apache 2.0**, 981 likes (v1, 2026-10-02) et 192 likes (v1.1, 2026-11-20). Source : `https://aleph-alpha.com/en/bienenelfe/`.
- **Z.ai GLM-5.4** (`zai-org/GLM-5.4`) : `text-generation`, créé le 2026-12-01, 1 389 likes, 23 342 téléchargements, licence `other` (maintenu dans le radar grâce à la fenêtre de 60 jours et au top 5 trending).
- **NVIDIA Nemotron-Labs-Cascade-3-30B-A3B** : 30B/3B actifs, 1 362 likes, licence `other` (watchlist).
