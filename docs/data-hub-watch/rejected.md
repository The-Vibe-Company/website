# Sources écartées ou remplacées (30 décembre 2026)

Liste vivante : ajouter ici chaque adresse testée puis écartée, avec la raison et la date.

## Bloquées ou vides pour un script

| Adresse | Constat | Solution retenue |
|---|---|---|
| `https://www.perplexity.ai/pro` | HTTP 403 sans navigateur | Lue avec Chrome. Prix Pro et Max affichés pour une facturation annuelle seulement. Les prix sans engagement (200 $ par mois selon des tiers) ne sont pas affichés et restent écartés |
| `https://lmarena.ai/leaderboard` | HTTP 403, même avec Chrome | Jeu de données officiel `lmarena-ai/leaderboard-dataset` sur Hugging Face |
| `https://cyber.gouv.fr/produits-services-qualifies` | Page anti-bot de 212 octets servie en HTTP 200 | Date du catalogue PDF officiel de l'ANSSI. La liste des qualifications est lue à la main |
| `https://platform.kimi.ai/docs/pricing/chat.md` | HTTP 200, mais tableau vide | Données de la page `https://platform.kimi.ai/docs/pricing/chat` |
| `https://api.github.com/repos/...` (Codex, OpenCode, Cline, Aider) | HTTP 403 sans authentification | Nombre d'étoiles lu sur les pages publiques. Les flux de versions sont abandonnés : trop de préversions |
| `https://x.ai/news` | HTTP 403 | Notes de version de l'API xAI, plus une lecture humaine mensuelle |
| `https://chatgpt.com/business/education/` | HTTP 200, aucun prix public | Page suivie chaque mois, sans prix |

## Écartées comme sources de prix

- `https://www.perplexity.ai/help-center/en/articles/11187416-which-perplexity-subscription-plan-is-right-for-you` : pas de réponse dans le délai.
- Agrégateurs tiers : `https://benchlm.ai/chatgpt/pricing-plans`, `https://www.toolcolumn.com/tools/chatgpt`, `https://aiplans.today/plan/openai/chatgpt-pro/`, `https://limitdex.com/cursor-usage-limits`, `https://trackaiprices.com/en/tool/cursor`, `https://getplancheck.com/tools/cursor/`, `https://anotherwrapper.com/tools/llm-pricing/minimax-m4/qwen4-max`.

## Écartées du registre

- Hugging Face, modèles les plus aimés de tous les temps : presque uniquement des modèles anciens, aucune nouveauté de plus que les tendances.
- `https://ec.europa.eu/eurostat/statistics-explained/` : page parfois en maintenance avec un code HTTP 200. Remplacée par l'API de données d'Eurostat.
