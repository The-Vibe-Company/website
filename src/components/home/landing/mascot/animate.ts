import { createRenderer } from "./renderer";

const clamp = (n: number) => Math.max(-1, Math.min(1, n));

/** Input wakes the renderer. A settled pose costs no frames, including while
 * the CSS float continues. The cutout remains in flow for layout and fallback. */
export function animateMascot(section: HTMLElement, stage: HTMLSpanElement, first: PointerEvent) {
  const canvas = document.createElement("canvas");
  // Cap even on Retina displays. Keep the 640:672 projection, using
  // multiples of 20 so both backing dimensions stay integral.
  const scale = Math.min(40, Math.ceil((stage.offsetWidth / 488) * 32 * window.devicePixelRatio));
  canvas.width = 20 * scale;
  canvas.height = 21 * scale;
  canvas.setAttribute("aria-hidden", "true");
  const model = createRenderer(canvas);
  if (!model) return;

  const { render, dispose: release } = model;
  let disposed = false;
  let frame = 0;
  let visible = false;
  let x = 0;
  let y = 0;
  let last = 0;
  let pointer: PointerEvent | null = first;
  let targetX = 0;
  let targetY = 0;
  let greeting = -Infinity;

  function schedule() {
    if (!disposed && !frame && visible && !document.hidden) frame = requestAnimationFrame(update);
  }

  function update(now: number) {
    frame = 0;
    const elapsed = now - last;
    if (elapsed < 1000 / 30 - 1) return schedule();
    last = now;
    if (pointer) {
      const rect = stage.getBoundingClientRect();
      targetX = clamp((pointer.clientX - rect.left - rect.width / 2) / rect.width);
      targetY = clamp((pointer.clientY - rect.top - rect.height * 0.38) / rect.width);
      pointer = null;
    }
    const ease = 1 - Math.exp(-Math.min(elapsed, 50) / 95);
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    const t = Math.max(0, Math.min(1, (now - greeting) / 1350));
    const lift = Math.sin(Math.PI * Math.min(1, t * 4, (1 - t) * 4) / 2);
    const wave = lift * (1 + 0.14 * Math.sin(t * Math.PI * 6));
    const blink = Math.max(0, 1 - Math.abs(t - 0.23) * 15);
    render(x, y, wave, blink);
    if (!canvas.isConnected) stage.prepend(canvas);
    if (t < 1 || Math.abs(targetX - x) + Math.abs(targetY - y) > 0.003) schedule();
  }

  function move(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    pointer = event;
    schedule();
  }

  function reset() {
    pointer = null;
    targetX = targetY = 0;
    schedule();
  }

  function greet() {
    if (performance.now() - greeting < 1600) return;
    greeting = performance.now();
    schedule();
  }

  function sync() {
    if (visible && !document.hidden) schedule();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(stage);
  section.addEventListener("pointermove", move);
  section.addEventListener("pointerleave", reset);
  stage.addEventListener("pointerenter", greet);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", dispose);
  if (stage.matches(":hover")) greet();

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    section.removeEventListener("pointermove", move);
    section.removeEventListener("pointerleave", reset);
    stage.removeEventListener("pointerenter", greet);
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("webglcontextlost", dispose);
    canvas.remove();
    release();
  }
  return dispose;
}
