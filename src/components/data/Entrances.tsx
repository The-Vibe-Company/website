"use client";
import { useEffect } from "react";

/**
 * Marks each plate the first time it enters the screen; the stylesheet then
 * sweeps it once. Plates already on screen, and readers who ask for less
 * motion, get the finished chart straight away.
 */
export function Entrances() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-entered", "");
        seen.unobserve(target);
      }
    });
    for (const plate of document.querySelectorAll(".dh-fig-body, .dh-pre"))
      if (plate.getBoundingClientRect().top > innerHeight) seen.observe(plate);
    return () => seen.disconnect();
  }, []);
  return null;
}
