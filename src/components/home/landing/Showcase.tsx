"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BrandSquare } from "@/components/BrandSquare";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/design-system";

/**
 * The homepage showcase: the kinds of product we build on the left, the
 * project that shows each one large on the right. Every picture is a real
 * capture; a project with nothing we can show is stood in for by its client's
 * logo. The stage moves on by itself, the bar under the active kind filling
 * while its project is shown (paused under the pointer, on focus, off screen
 * and for reduced motion); the arrows step through every project, a click on
 * a kind jumps to its first one. Copy and pictures come from the server
 * (Built.tsx), so this component reads no messages.
 */

export type ShowcaseVisual =
  | { kind: "phone"; src: string; width: number; height: number; framed: boolean }
  | { kind: "window"; src: string; width: number; height: number }
  | { kind: "logo"; logo: string };

export type ShowcaseSlide = {
  type: string;
  name: string;
  /** What was built, in one sentence: the line read first beside the stage. */
  title: string;
  caption: string;
  logo: string;
  /** Client logos are drawn in the band's ink; product icons keep their colours. */
  tone: boolean;
  href: string;
  visual: ShowcaseVisual;
};

export type ShowcaseKind = { key: string; title: string };

type Labels = { read: string; prev: string; next: string; carousel: string };

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function Visual({ visual, eager }: { visual: ShowcaseVisual; eager: boolean }) {
  const loading = eager ? "eager" : "lazy";
  if (visual.kind === "logo") {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={visual.logo} alt="" className="h-14 w-auto max-w-[50%] object-contain brightness-0 invert md:h-20" loading={loading} decoding="async" />
      </div>
    );
  }
  if (visual.kind === "window") {
    return (
      <div className="absolute bottom-[-6%] left-[7%] right-[-5%] top-[9%] overflow-hidden rounded-[6px] border border-white/10 bg-[#141415]">
        <Image
          src={visual.src}
          alt=""
          width={visual.width}
          height={visual.height}
          sizes="(min-width: 1024px) 55vw, 95vw"
          loading={loading}
          className="h-full w-full object-cover object-left-top"
        />
      </div>
    );
  }
  return (
    <div className="absolute inset-x-0 bottom-[7%] top-[7%] flex justify-center">
      <div
        className={cn(
          "relative h-full overflow-hidden",
          visual.framed && "rounded-[30px] border-[6px] border-[#2a2a2c] bg-black",
        )}
        style={{ aspectRatio: `${visual.width} / ${visual.height}` }}
      >
        <Image src={visual.src} alt="" fill sizes="340px" loading={loading} className="object-cover object-top" />
      </div>
    </div>
  );
}

export function Showcase({ kinds, slides, labels }: { kinds: ShowcaseKind[]; slides: ShowcaseSlide[]; labels: Labels }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  // Reduced motion until the browser says otherwise: the server renders a
  // still bar, never a moving one.
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => true);
  const rootRef = useRef<HTMLDivElement>(null);

  const slide = slides[index];
  const paused = hovered || focused || !inView;

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const go = (next: number) => setIndex((next + slides.length) % slides.length);

  // The project of the moment: what was built in one large sentence, then who
  // for. In the list beside the stage on a desktop, under the stage on a phone.
  const project = (
    <>
      <h3 className="m-0 max-w-[22em] text-balance text-[clamp(1.5rem,2vw,1.9rem)] font-bold leading-[1.08] tracking-[-0.035em] text-foreground">
        <Link href={slide.href} className="text-foreground no-underline transition-colors hover:text-soft-foreground">
          {slide.title}
        </Link>
      </h3>
      <div className="mt-4 flex items-center justify-between gap-4">
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-border bg-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.logo} alt="" className={cn("max-h-5 max-w-7 object-contain", slide.tone && "logo-tone")} loading="lazy" decoding="async" />
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold leading-[1.2] text-foreground">{slide.name}</span>
            <span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">{slide.caption}</span>
          </span>
        </span>
        <Link
          href={slide.href}
          className="shrink-0 font-mono text-[11px] uppercase tracking-[0.18em] text-foreground underline decoration-1 underline-offset-4 transition-colors hover:text-brand"
        >
          {labels.read} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </>
  );

  return (
    <div
      ref={rootRef}
      className={cn("grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-14", paused && "showcase-paused")}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <ul className="order-2 m-0 list-none self-start border-t border-border p-0 lg:order-1">
        {kinds.map((kind) => {
          const active = kind.key === slide.type;
          const first = slides.findIndex((s) => s.type === kind.key);
          return (
            <li key={kind.key} className="relative border-b border-border">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => go(first)}
                className={cn(
                  "block w-full py-3.5 text-left text-[clamp(1.15rem,1.45vw,1.35rem)] font-semibold leading-[1.2] tracking-[-0.02em] transition-colors",
                  active ? "text-foreground lg:pb-2" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active ? <BrandSquare /> : null}
                {kind.title}
              </button>
              {active ? <div className="hidden pb-5 lg:block">{project}</div> : null}
              {active ? (
                <span aria-hidden="true" className="absolute -bottom-px left-0 block h-[2px] w-full overflow-hidden">
                  {reduced ? (
                    <span className="block h-full w-full bg-brand" />
                  ) : (
                    <span key={index} className="showcase-progress block h-full w-full bg-brand" onAnimationEnd={() => go(index + 1)} />
                  )}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="order-1 lg:order-2">
        {/* As tall as the window allows under the nav and the heading, so the
            list, the stage and the project are always seen together. */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={labels.carousel}
          className="relative aspect-[4/3] overflow-hidden bg-foreground lg:aspect-auto lg:h-[clamp(26rem,calc(100svh-17rem),36rem)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(70% 60% at 50% 100%, rgb(242 115 19 / 0.28), rgb(242 115 19 / 0.07) 55%, transparent 85%)" }}
          />
          {slides.map((s, i) => (
            <div
              key={`${s.type}-${s.name}-${i}`}
              aria-hidden={i !== index}
              className={cn("absolute inset-0 transition-opacity duration-500", i === index ? "opacity-100" : "pointer-events-none opacity-0")}
            >
              <Visual visual={s.visual} eager={i === 0} />
            </div>
          ))}
          <button
            type="button"
            aria-label={labels.prev}
            onClick={() => go(index - 1)}
            className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[2px] bg-background text-foreground transition-colors hover:bg-card md:left-5"
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            aria-label={labels.next}
            onClick={() => go(index + 1)}
            className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[2px] bg-background text-foreground transition-colors hover:bg-card md:right-5"
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="pt-6 lg:hidden">{project}</div>
      </div>
    </div>
  );
}
