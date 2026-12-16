#!/usr/bin/env bash
# Run against ./scripts/dev-start.sh with agent-browser and WebGL2-capable Chrome.
set -euo pipefail

export AGENT_BROWSER_SESSION="mascot-check-$$"
out="$PWD/.context/mascot"
mkdir -p "$out"
init=$(mktemp --suffix=.js)
trap 'agent-browser close >/dev/null; rm -f "$init"' EXIT
base="http://localhost:${CONDUCTOR_PORT:-${PORT:-4200}}"

# Headless Chrome can report no hovering pointer. Preserve the actual width
# breakpoint and exercise the real pointer handlers and WebGL renderer.
cat > "$init" <<'JS'
const media = window.matchMedia.bind(window);
window.matchMedia = query => media(query.replace("(hover: hover)", "(min-width: 1px)"));
const draw = WebGL2RenderingContext.prototype.drawElements;
window.mascotDraws = 0;
WebGL2RenderingContext.prototype.drawElements = function (...args) {
  if (this.canvas.closest(".landing-player")) window.mascotDraws++;
  return draw.apply(this, args);
};
JS

agent-browser --init-script "$init" open "$base/fr"
agent-browser set viewport 1440 900
agent-browser wait '.landing-player'
agent-browser wait 1400
agent-browser mouse move 370 485
agent-browser wait --fn 'window.mascotDraws > 0'
agent-browser wait 700
agent-browser screenshot "$out/desktop.png"
agent-browser eval 'window.idleDraws = window.mascotDraws'
agent-browser wait 400
agent-browser eval 'if (window.mascotDraws !== window.idleDraws) throw Error("Renderer did not settle")'
agent-browser mouse move 1120 600
agent-browser wait 550
agent-browser screenshot "$out/wave.png"
agent-browser click '.landing-player'
agent-browser wait '[role=dialog] canvas'
agent-browser wait 1100
agent-browser screenshot "$out/game.png"
agent-browser press Escape
agent-browser wait --fn '!document.querySelector("[role=dialog],.landing-land,.landing-away")'
agent-browser mouse move 680 460
agent-browser wait '.landing-player canvas'
agent-browser eval 'document.querySelector(".landing-player canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()'
agent-browser wait --fn '!document.querySelector(".landing-player canvas") && getComputedStyle(document.querySelector(".landing-player img")).opacity === "1"'
agent-browser set viewport 390 844
agent-browser open "$base/en"
agent-browser wait 1500
agent-browser mouse move 220 650
agent-browser wait 400
agent-browser eval 'if (document.querySelector(".landing-player") || window.mascotDraws || document.documentElement.scrollWidth > innerWidth) throw Error("Mobile regression")'
agent-browser screenshot "$out/mobile.png"
