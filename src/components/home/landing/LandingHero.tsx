"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { BOOKING_URL, bookingLocation } from "@/lib/booking";
import { captureEvent } from "@/lib/posthog";
import type { RunnerItem } from "@/lib/runner-worlds";
import { cn } from "@/lib/design-system";
import { Backers } from "../Backers";
import { FitText } from "../FitText";
import { MascotCutout } from "../MascotCutout";
import type { Origin } from "./SecretLevel";
import "./mascot/mascot.css";

/** The game needs a keyboard: a wide screen with a hovering pointer. */
const PLAY_MEDIA = "(min-width: 1024px) and (hover: hover)";

function subscribePlay(onChange: () => void): () => void {
  const query = window.matchMedia(PLAY_MEDIA);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const REDUCED_MEDIA = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MEDIA);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** The mascot's part in the easter egg: at rest, loading, leaping out, away while the
 *  level is open, landing back when it closes. */
type Mascot = "rest" | "loading" | "leap" | "away" | "land";

const LEAP_MS = 420;

/**
 * The approved hero, with only the mascot as its picture: the headline on
 * the ink, the pitch on the left, and the mascot on the right in its own
 * orange light, turning to follow the pointer. The paper
 * section that follows is its floor: the mascot is cut where the paper starts.
 *
 * The easter egg: on a desktop, the space bar (or a click on the mascot) makes
 * it jump, and the runner game opens out of it as a secret level.
 */
export function LandingHero({ runnerItems }: { runnerItems: RunnerItem[] }) {
  const t = useTranslations("hero");
  const tFooter = useTranslations("footer");
  const en = useLocale() === "en";
  const reduceMotion = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED_MEDIA).matches, () => false);
  const sectionRef = useRef<HTMLElement>(null);
  const liftRef = useRef<HTMLDivElement>(null);
  const mascotRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLSpanElement>(null);

  const canPlay = useSyncExternalStore(subscribePlay, () => window.matchMedia(PLAY_MEDIA).matches, () => false);
  const [mascot, setMascotState] = useState<Mascot>("rest");
  const [SecretLevel, setSecretLevel] = useState<typeof import("./SecretLevel").SecretLevel>();
  const [origin, setOrigin] = useState<Origin>({ x: 0, y: 0, r: 0 });
  // Read by the key listener without re-subscribing it on every change.
  const mascotStateRef = useRef<Mascot>("rest");
  const setMascot = useCallback((next: Mascot) => {
    mascotStateRef.current = next;
    setMascotState(next);
  }, []);

  const play = useCallback(() => {
    if (mascotStateRef.current === "rest") setMascot("loading");
  }, [setMascot]);

  // Keep the mascot visible and cancellable until the overlay is ready.
  useEffect(() => {
    if (!canPlay || mascot !== "loading") return;
    let cancelled = false;
    import("./SecretLevel").then(
      ({ SecretLevel }) => {
        const el = mascotRef.current;
        if (cancelled || !el) return;
        const rect = el.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height * 0.4;
        const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        setOrigin({ x, y, r });
        setSecretLevel(() => SecretLevel);
        setMascot("leap");
        captureEvent("hero_secret_level_opened");
      },
      () => { if (!cancelled) setMascot("rest"); },
    );
    return () => { cancelled = true; };
  }, [canPlay, mascot, setMascot]);

  useEffect(() => {
    if (mascot !== "leap") return;
    const timer = window.setTimeout(() => setMascot("away"), reduceMotion ? 0 : LEAP_MS);
    return () => window.clearTimeout(timer);
  }, [mascot, reduceMotion, setMascot]);

  const closeLevel = useCallback(() => {
    setMascot(reduceMotion ? "rest" : "land");
    mascotRef.current?.focus({ preventScroll: true });
  }, [reduceMotion, setMascot]);

  // The space bar opens the level while the hero is the screen, unless the
  // reader is typing or sitting on a link or a button.
  useEffect(() => {
    if (!canPlay) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && mascotStateRef.current === "loading") {
        setMascot("rest");
        return;
      }
      if (event.code !== "Space" || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (mascotStateRef.current !== "rest") return;
      const section = sectionRef.current;
      if (!section || section.getBoundingClientRect().bottom < window.innerHeight * 0.5) return;
      const active = document.activeElement;
      if (active && active !== document.body && active.matches("input, textarea, select, button, a, [contenteditable]")) return;
      event.preventDefault();
      play();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (mascotStateRef.current !== "rest") setMascot("rest");
    };
  }, [canPlay, play, setMascot]);

  const showModel = canPlay && !reduceMotion && mascot !== "away" && mascot !== "land";

  // Keep the first paint identical to the lightweight service heroes. Only
  // a mouse inside the desktop hero pays for the 3D model.
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || !showModel) return;
    let dispose: (() => void) | undefined;
    let latest: PointerEvent | undefined;
    let loading = false;
    const leave = () => { latest = undefined; };
    const stop = () => {
      section.removeEventListener("pointermove", start);
      section.removeEventListener("pointerleave", leave);
      leave();
    };
    const start = async (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      latest = event;
      if (loading) return;
      loading = true;
      try {
        const { animateMascot } = await import("./mascot/animate");
        // The mouse may have left or the hero unmounted during the fetch.
        if (!latest) return;
        dispose = animateMascot(section, stage, latest);
      } catch {
        // Keep the cutout if the optional chunk is unavailable.
      } finally {
        loading = false;
      }
      stop();
    };
    section.addEventListener("pointermove", start);
    section.addEventListener("pointerleave", leave);
    return () => {
      stop();
      dispose?.();
    };
  }, [showModel]);

  // Scrolling away lifts the desktop mascot a touch slower than the page:
  // up to 12% of its height by the time the hero has left the screen. Written
  // straight to the element (no framer-motion, no re-render).
  useEffect(() => {
    const section = sectionRef.current;
    const el = liftRef.current;
    if (!section || !el) return;
    let frame = 0;
    // Starts as the server rendered it. Only a changed value is written, so a
    // resting mascot is never restyled (and never re-rastered).
    let current = el.style.transform;
    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const progress = rect.height > 0 ? Math.min(1, Math.max(0, -rect.top / rect.height)) : 0;
      const lift = reduceMotion ? 0 : -12 * progress;
      const next = lift === 0 ? "none" : `translateY(${lift}%)`;
      if (next === current) return;
      current = next;
      el.style.transform = next;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // First read on the next frame, not during hydration (no forced layout).
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [reduceMotion]);

  // The text rises in with a CSS animation (landing-rise, globals.css) rather
  // than framer-motion, so the server HTML paints it on its own instead of
  // waiting for the JavaScript to hydrate the hero. This sets each element's
  // offset and delay.
  const rise = (delay: number, y = 18) => ({ "--rise-y": `${y}px`, animationDelay: `${delay}s` }) as CSSProperties;

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-background">
      {/* The mascot's light: a low orange bloom in the corner it stands in. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-72 -right-48 h-[900px] w-[1100px]"
        style={{
          background:
            "radial-gradient(closest-side, rgb(242 115 19 / 0.24), rgb(242 115 19 / 0.07) 55%, transparent)",
        }}
      />

      <div className="relative mx-auto max-w-[90rem] px-6 md:px-10 lg:px-16">
        <p
          style={rise(0, 8)}
          className="m-0 inline-flex items-center gap-3 pt-12 font-mono text-[12px] uppercase tracking-[0.2em] text-soft-foreground lg:pt-[80px] landing-rise"
        >
          <span aria-hidden="true" className="h-2 w-2 bg-brand" />
          {tFooter("openToProjects")}
        </p>

        <h1 className="m-0 font-bold text-foreground">
          <span style={rise(0.06, 28)} className="mt-8 block leading-[0.86] [container-type:inline-size] lg:mt-10 landing-rise">
            <FitText trackingEm={-0.055} className="-ml-[0.04em] transition-none">
              {t("titleLine1")}
            </FitText>
          </span>
          <span
            style={rise(0.16)}
            className="relative z-20 mt-10 block max-w-[17ch] text-[clamp(1.6rem,2.5vw,2.25rem)] font-medium leading-[1.12] tracking-[-0.03em] lg:mt-[58px] landing-rise"
          >
            {t("titleLine2")}
          </span>
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
          <div style={rise(0.26)} className="relative z-20 pb-10 lg:pb-[72px] landing-rise">
            <p className="m-0 mt-6 max-w-[33rem] text-[17px] leading-[1.6] text-muted-foreground md:text-[19px]">{t("subtitle")}</p>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              <a
                href={BOOKING_URL}
                {...bookingLocation("hero")}
                onClick={() => captureEvent("discovery_call_clicked", { location: "hero" })}
                className="group inline-flex h-[52px] items-center gap-3 rounded-[2px] bg-foreground px-6 text-[15px] font-medium text-background shadow-[0_18px_60px_-18px_rgba(242,115,19,0.6)] transition-colors hover:bg-soft-foreground"
              >
                {t("bookCall")}
                <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </a>
              <a
                href="#offres"
                onClick={() => captureEvent("see_what_we_do_clicked")}
                className="text-[15px] font-medium text-foreground underline decoration-1 underline-offset-[7px] transition-colors hover:text-brand"
              >
                {t("seeWhatWeDo")}
              </a>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-t border-border pt-7">
              <Backers className="flex-wrap gap-x-10" />
              <span className="font-mono text-[12px] uppercase tracking-[0.18em] text-muted-foreground">{t("response")}</span>
            </div>
          </div>

          {/* Phones: the mascot under the pitch, cut by the floor. */}
          <div aria-hidden="true" className="relative h-[300px] lg:hidden">
            <MascotCutout variant="phone" />
          </div>

          {/* Desktop: the mascot stands in the right column and runs out of
              the section, cut at the chest by the floor. It is also the way
              into the secret level. */}
          {/* Its entrance is CSS (landing-mascot-enter, on `translate`), so it
              is drawn from the server HTML; the scroll lift is written to
              `transform` (see the effect above). */}
          <div ref={liftRef} style={{ transform: "none" }} className="landing-mascot-enter relative hidden lg:block">
            <div className="absolute -top-28 -right-6 w-[min(470px,36vw)] xl:-top-[132px] xl:right-[4%]">
              {canPlay ? (
                <button
                  ref={mascotRef}
                  type="button"
                  onClick={play}
                  aria-busy={mascot === "loading"}
                  aria-label={en ? "Play the hidden game" : "Jouer au jeu caché"}
                  className={cn(
                    "group/mascot landing-player relative block w-full cursor-pointer focus-visible:outline-none",
                    mascot === "loading" ? "cursor-progress" : mascot !== "rest" && `landing-${mascot}`,
                  )}
                  onAnimationEnd={(event) => {
                    if (event.target === event.currentTarget && mascotStateRef.current === "land") setMascot("rest");
                  }}
                >
                  <span ref={stageRef} className="landing-float relative block">
                    <MascotCutout variant="desktop" />
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-full top-[10%] whitespace-nowrap xl:top-[30%] pr-2 font-mono text-[11px] uppercase tracking-[0.2em] text-soft-foreground opacity-0 transition-opacity duration-300 group-hover/mascot:opacity-100 group-focus-visible/mascot:opacity-100"
                  >
                    [ {en ? "space" : "espace"} ] {en ? "play" : "jouer"}
                  </span>
                </button>
              ) : (
                <MascotCutout variant="desktop" />
              )}
            </div>
          </div>
        </div>
      </div>

      {canPlay && SecretLevel && <SecretLevel open={mascot === "away"} origin={origin} items={runnerItems} onClose={closeLevel} />}
    </section>
  );
}
