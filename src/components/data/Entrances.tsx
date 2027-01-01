"use client";
import { useEffect } from "react";

/**
 * Marks each plate the first time it enters the screen; the stylesheet then
 * sweeps it once. Plates already on screen, and readers who ask for less
 * motion, get the finished chart straight away. The observer reports every
 * plate once at the start: measuring them here would lay out the whole page.
 */
export function Entrances() {
  // A versioned comparison has parameters in its fragment. Bring its band
  // into view first, so that Wake can hydrate its controls and fetch the slice.
  useEffect(() => {
    const visit = () => {
      if (location.hash.startsWith("#enterprise-ai?"))
        document.getElementById("enterprise-ai")?.scrollIntoView({ block: "start" });
    };
    visit();
    addEventListener("hashchange", visit);
    return () => removeEventListener("hashchange", visit);
  }, []);
  useEffect(() => {
    // A deep link crosses sleeping bands before hydration. Leave their server
    // markup intact instead of animating every chart along the way.
    if (location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const waiting = new WeakSet<Element>();
    const seen = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) {
          waiting.add(target);
          continue;
        }
        if (waiting.has(target)) target.setAttribute("data-entered", "");
        seen.unobserve(target);
      }
    });
    for (const plate of document.querySelectorAll(".dh-fig-body, .dh-pre"))
      seen.observe(plate);
    return () => seen.disconnect();
  }, []);
  return null;
}
