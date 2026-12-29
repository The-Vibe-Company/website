"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/design-system";
import { ProjectBlocks, type ProjectBlocksKey } from "./ProjectBlocks";

/**
 * "What we've built": five ink panels side by side, one per kind of product.
 * One is always open and shows every project of its kind, as a list and as
 * their real captures; the others wait as narrow strips with their title set
 * vertically, and open on a click. On a phone the panels stack and the open
 * one unfolds under its title. The AI work has no screen to show: it is drawn
 * in blocks, like the offers above (ProjectBlocks.tsx), on tiles as large as
 * the captures. Copy and pictures come from the server (Built.tsx), so this
 * component reads no messages.
 */

export type WorkVisual =
  | { kind: "phone"; src: string; width: number; height: number; framed: boolean }
  | { kind: "window"; src: string; width: number; height: number }
  | { kind: "blocks"; project: ProjectBlocksKey; logo: string };

export type WorkProject = {
  key: string;
  name: string;
  /** What was built, in one sentence. */
  title: string;
  caption: string;
  href: string;
  visual: WorkVisual;
};

export type WorkKind = { key: string; title: string; projects: WorkProject[] };

const WINDOW = "rounded-[8px] border border-white/10 shadow-[0_30px_70px_-20px_rgb(0_0_0/0.9)]";

/** Where each project's picture stands in the open panel. */
const PLACES: Record<string, string> = {
  monkaApp: "left-[7%] top-[9%] w-[42%]",
  ensemble: "left-[52%] top-[20%] w-[42%]",
  lifeline: "-bottom-[6%] left-[6%] -right-[45%] top-[14%]",
  catalogue: "left-[6%] right-[5%] top-[8%] h-[38%]",
  afp: "bottom-[8%] left-[6%] h-[44%] w-[43.5%]",
  zapa: "bottom-[8%] right-[5%] h-[44%] w-[43.5%]",
  theodo: "bottom-[12%] left-[6%] right-[6%] top-[12%]",
  skillpack: "left-[10%] right-[4%] top-[7%] z-[1] h-[46%]",
  aeom: "left-[28%] -right-[22%] top-[25%] z-[2] h-[46%]",
  quivr: "-bottom-[4%] left-[5%] -right-[8%] top-[47%] z-[3]",
};

/** The picture a closed strip lets through, by kind. */
const PEEKS: Record<string, string> = { mobile: "ensemble", business: "lifeline", ai: "catalogue", skills: "theodo", saas: "quivr" };

function Picture({ visual, eager }: { visual: WorkVisual; eager: boolean }) {
  const loading = eager ? "eager" : "lazy";
  if (visual.kind === "blocks") {
    return (
      <>
        <span className={cn("absolute inset-x-[3%] top-[4%] block", visual.project === "catalogue" ? "bottom-[4%]" : "bottom-[14%]")}>
          <ProjectBlocks project={visual.project} />
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={visual.logo} alt="" loading={loading} decoding="async" className="absolute bottom-[5%] left-[5%] h-[clamp(0.8rem,7%,1.5rem)] w-auto brightness-0" />
      </>
    );
  }
  return (
    <Image
      src={visual.src}
      alt=""
      width={visual.width}
      height={visual.height}
      loading={loading}
      sizes={visual.kind === "phone" ? "(min-width: 1024px) 16vw, 42vw" : "(min-width: 1024px) 46vw, 95vw"}
      className="h-full w-full object-cover object-left-top"
    />
  );
}

export function WorkPanels({ kinds }: { kinds: WorkKind[] }) {
  const [open, setOpen] = useState(kinds[0]?.key);
  // The project under the pointer or the focus: its picture stays lit.
  const [pointed, setPointed] = useState<string | null>(null);
  const [near, setNear] = useState(false);
  const rootRef = useRef<HTMLUListElement>(null);
  const clicked = useRef<{ panel: HTMLElement; top: number } | null>(null);

  // The closed panels hide their captures from the browser's own lazy loading:
  // fetch them as the section comes close, so a panel never opens empty.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "300px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // On a phone, the panel folding above would push the one just opened off
  // screen: keep its title where the finger is.
  useLayoutEffect(() => {
    if (!clicked.current) return;
    const { panel, top } = clicked.current;
    clicked.current = null;
    const shift = panel.getBoundingClientRect().top - top;
    if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
  }, [open]);

  return (
    <div className="[container-type:inline-size]">
      <ul
        ref={rootRef}
        className="m-0 flex list-none flex-col gap-2 p-0 [overflow-anchor:none] lg:h-[clamp(27rem,calc(100svh-15rem),37rem)] lg:flex-row"
      >
        {kinds.map((kind) => {
          const on = kind.key === open;
          const id = `realisations-${kind.key}`;
          const peek = kind.projects.find((p) => p.key === PEEKS[kind.key])?.visual;
          return (
            <li
              key={kind.key}
              className={cn(
                "group/panel relative overflow-hidden bg-foreground text-background lg:min-w-0 lg:basis-0 lg:duration-700 lg:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:lg:transition-[flex-grow]",
                on ? "lg:grow-[9]" : "lg:grow",
              )}
            >
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-0 transition-opacity duration-700",
                  on ? "opacity-100" : "opacity-60 group-hover/panel:opacity-100",
                )}
                style={{ background: "radial-gradient(80% 60% at 70% 105%, rgb(242 115 19 / 0.5), rgb(242 115 19 / 0.12) 55%, transparent 85%)" }}
              />
              {peek ? (
                <div
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-0 hidden transition-opacity duration-500 lg:block",
                    on ? "opacity-0" : "opacity-25 group-hover/panel:opacity-45",
                  )}
                >
                  {peek.kind === "blocks" ? (
                    <div className="absolute inset-0 bg-[#e8e5dd] grayscale [&_g]:animate-none!">
                      <ProjectBlocks project={peek.project} cover />
                    </div>
                  ) : (
                    <Image src={peek.src} alt="" fill sizes="600px" className="object-cover object-center grayscale" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-foreground via-foreground/40 to-transparent" />
                </div>
              ) : null}

              <h3 className="m-0">
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls={id}
                  aria-disabled={on || undefined}
                  onClick={(event) => {
                    if (on) return;
                    const panel = event.currentTarget.closest("li");
                    if (panel) clicked.current = { panel, top: panel.getBoundingClientRect().top };
                    setPointed(null);
                    setOpen(kind.key);
                  }}
                  className={cn(
                    "z-10 flex w-full text-left font-bold focus-visible:outline-background! focus-visible:-outline-offset-4!",
                    on
                      ? "relative cursor-default px-6 pb-5 pt-6 text-[clamp(2rem,3.3vw,3.1rem)] leading-[0.96] tracking-[-0.045em] lg:absolute lg:left-0 lg:top-0 lg:w-[30cqw] lg:pb-3 lg:pl-9 lg:pr-0 lg:pt-9"
                      : "relative min-h-[4.5rem] items-center justify-between gap-4 px-6 text-[1.25rem] leading-[1.2] tracking-[-0.03em] lg:absolute lg:inset-0 lg:items-end lg:justify-center lg:px-0 lg:pb-8 lg:text-[1.45rem]",
                  )}
                >
                  <span
                    key={on ? "open" : "closed"}
                    className={cn("work-panel-in", on ? "text-balance" : "lg:rotate-180 lg:whitespace-nowrap lg:[writing-mode:vertical-rl]")}
                  >
                    {kind.title}
                  </span>
                  {on ? null : (
                    <span aria-hidden="true" className="text-[22px] text-brand lg:absolute lg:top-6">
                      +
                    </span>
                  )}
                </button>
              </h3>

              {/* Set in container units, so nothing reflows while the panel widens. */}
              <div
                id={id}
                inert={!on}
                className={cn(
                  "relative md:max-lg:grid-cols-2 lg:pointer-events-none lg:absolute lg:inset-0 motion-safe:lg:transition-opacity",
                  on ? "md:max-lg:grid lg:opacity-100 lg:delay-200 lg:duration-700" : "max-lg:hidden lg:opacity-0 lg:duration-150",
                )}
              >
                <ul className="m-0 list-none px-6 py-0 lg:absolute lg:bottom-0 lg:left-0 lg:w-[30cqw] lg:pb-7 lg:pl-9 lg:pr-0">
                  {kind.projects.map((project) => (
                    <li key={project.key} className="border-t border-background/20">
                      <Link
                        href={project.href}
                        onPointerEnter={(event) => event.pointerType === "mouse" && setPointed(project.key)}
                        onPointerLeave={() => setPointed(null)}
                        onFocus={() => setPointed(project.key)}
                        onBlur={() => setPointed(null)}
                        className={cn(
                          "group/link flex items-start justify-between gap-4 py-3.5 text-background no-underline focus-visible:outline-background!",
                          on && "lg:pointer-events-auto",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block text-balance text-[17px] font-semibold leading-[1.2] tracking-[-0.02em] lg:text-[15px] xl:text-[17px]">
                            {project.title}
                          </span>
                          <span className="mt-1 block text-balance text-[14px] leading-[1.35] text-background/65 lg:text-[13px] xl:text-[14px]">
                            {project.name} · {project.caption}
                          </span>
                        </span>
                        <span aria-hidden="true" className="text-[18px] leading-[1.2] transition-colors group-hover/link:text-brand group-focus-visible/link:text-brand">
                          →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>

                {/* The pictures lead to the same pages as the list: a larger
                    target for the pointer, nothing more for a screen reader. */}
                <div
                  aria-hidden="true"
                  className="relative h-[21rem] overflow-hidden md:max-lg:h-[24rem] lg:absolute lg:inset-y-0 lg:left-[31cqw] lg:h-auto lg:w-[36.5cqw] lg:overflow-visible"
                >
                  {kind.projects.map(({ key, href, visual }) => (
                    <Link
                      key={key}
                      href={href}
                      tabIndex={-1}
                      onPointerEnter={(event) => event.pointerType === "mouse" && setPointed(key)}
                      onPointerLeave={() => setPointed(null)}
                      className={cn(
                        "absolute block overflow-hidden transition-[filter] duration-300",
                        on && "lg:pointer-events-auto",
                        pointed && pointed !== key && "brightness-[0.45]",
                        visual.kind === "window" && WINDOW,
                        visual.kind === "blocks" && "rounded-[8px] bg-[#e8e5dd]",
                        visual.kind === "phone" && visual.framed && "rounded-[34px] border-[6px] border-[#2a2a2c] bg-black",
                        PLACES[key],
                      )}
                      style={{
                        aspectRatio: visual.kind === "phone" ? `${visual.width} / ${visual.height}` : undefined,
                        zIndex: pointed === key ? 4 : undefined,
                      }}
                    >
                      <Picture visual={visual} eager={near} />
                    </Link>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
