#!/usr/bin/env bash
# Capture CI artifacts against the same production build as the dial check.
set -euo pipefail
out="${RUNNER_TEMP:?}/data-hub"
mkdir -p "$out"
export AGENT_BROWSER_EXECUTABLE_PATH="${AGENT_BROWSER_EXECUTABLE_PATH:-$(command -v google-chrome)}"
export AGENT_BROWSER_SESSION="data-hub-review"
browser() { bunx agent-browser@0.38.1 "$@"; }
trap 'browser close' EXIT
capture() {
  browser open "http://localhost:4200/$1"
  browser wait 2200
  browser screenshot "$out/$2.png"
}
browser set viewport 390 844
capture "en/data#observations" mobile-observations
capture "en/data/ai-model-pricing#prix-43" mobile-price
capture "fr/data/adoption-ia-entreprise#enterprise-ai" mobile-comparison
browser set viewport 1440 1100
capture "fr/data/benchmarks-modeles-ia#observations" desktop-observations
capture "en/data/enterprise-ai-adoption#enterprise-ai" desktop-comparison
browser open "http://localhost:4200/fr/data"
browser wait 1500
browser fill '.dh-find input' ChatGPT
browser eval 'document.querySelector(".dh-find input").scrollIntoView({block:"center"})'
browser wait 800
browser screenshot "$out/search.png"
