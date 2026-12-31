"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Chapter navigation with the reading position. The needle advances along the
 * list at the pace of the chapters, not of the page, so it always sits on the
 * chapter being read. The position goes straight to a CSS variable of the
 * needle: scrolling renders neither React nor the styles of the page.
 */
export function Rail({
  label,
  items,
}: {
  label: string;
  items: { id: string; nav: string }[];
}) {
  const list = useRef<HTMLOListElement>(null);
  const needle = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(items[0].id);

  // With the commit: switching language changes the bands and their ids, and the
  // observer of the former ones must be gone before the next frame.
  useLayoutEffect(() => {
    const bar = needle.current!;
    const body = bar.closest<HTMLElement>(".dh-body")!;
    let starts: number[] = [];
    let frame = 0;
    function paint() {
      frame = 0;
      const y = scrollY + innerHeight * 0.4;
      let i = 0;
      while (i < items.length - 1 && starts[i + 1] <= y) i++;
      const inside = (y - starts[i]) / (starts[i + 1] - starts[i]);
      const p = (i + Math.max(0, Math.min(1, inside))) / items.length;
      bar.style.setProperty("--p", p.toFixed(4));
      setCurrent(items[i].id);
    }
    function measure() {
      const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
      starts = items.map(({ id }) => top(document.getElementById(id)!));
      starts.push(top(body) + body.offsetHeight);
      bar.style.setProperty("--rail", list.current!.offsetHeight + "px");
      paint();
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(paint);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  // On the pill bar, keep the current chapter in view.
  useEffect(() => {
    const ol = list.current!;
    const pill = ol.querySelector<HTMLElement>("[aria-current]");
    if (!pill || ol.scrollWidth <= ol.clientWidth) return;
    ol.scrollTo({
      left: pill.offsetLeft - (ol.clientWidth - pill.offsetWidth) / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [current]);

  return (
    <>
      <nav className="dh-rail" aria-label={label}>
        <ol ref={list}>
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={"#" + item.id}
                aria-current={item.id === current ? "location" : undefined}
              >
                {item.nav}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {/* Outside the nav, whose colours invert over the bands. */}
      <div aria-hidden className="dh-needle">
        <span ref={needle} />
      </div>
    </>
  );
}
