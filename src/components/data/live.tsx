"use client";
import {
  Activity,
  lazy,
  use,
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";

/*
 * The interactive parts of a dataset page. Everything is drawn in the HTML; a
 * band comes to life when the reader is about to reach it, and brings the code of
 * its charts then. Twenty charts never compete with the first screen.
 */

const GESTURES = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"];

const awake =
  typeof window === "undefined"
    ? undefined
    : new Promise<void>((wake) => {
        const rest = () =>
          "requestIdleCallback" in window
            ? requestIdleCallback(() => wake())
            : setTimeout(wake, 200);
        for (const gesture of GESTURES)
          addEventListener(gesture, () => wake(), { once: true, passive: true, capture: true });
        if (document.readyState === "complete") rest();
        else addEventListener("load", rest, { once: true });
        // A slow third party must not hold the charts back.
        setTimeout(wake, 3000);
      });

/**
 * Next draws the page again when the reader comes back to it, from a link inside
 * it or from another site. A band still asleep would be thrown away and drawn
 * anew: they all wake just before, which is why these listen in capture.
 */
const returning =
  typeof window === "undefined"
    ? undefined
    : new Promise<void>((wake) => {
        addEventListener("popstate", () => wake(), { once: true, capture: true });
        addEventListener(
          "pageshow",
          (event) => {
            if ((event as PageTransitionEvent).persisted) wake();
          },
          { capture: true },
        );
      });

/** How far off the screen a band starts to wake. */
const REACH = "33%";

/** The reader is about to see the element of this id. */
const reached = (id: string) =>
  new Promise<void>((wake) => {
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        watch.disconnect();
        wake();
      },
      { rootMargin: `${REACH} 0px` },
    );
    watch.observe(document.getElementById(id)!);
  });

/** One answer per band: React asks again each time it tries to wake it. */
const asleep = new Map<string, Promise<void>>();
function near(id: string) {
  if (!asleep.has(id))
    asleep.set(id, Promise.race([returning, awake!.then(() => reached(id))]));
  return asleep.get(id)!;
}

const still = () => () => {};

/** Whether this chart came drawn in the HTML, or was brought by a link. */
function useServed() {
  // React asks for the first answer only while it takes over the HTML. Kept, it
  // spares each chart a second rendering.
  const [answer] = useState(() => new Map<"served", boolean>());
  const keep = (served: boolean) => () => {
    if (!answer.has("served")) answer.set("served", served);
    return answer.get("served")!;
  };
  return useSyncExternalStore(still, keep(false), keep(true));
}

/** Asks the server for the page, drawings included. */
function Reload() {
  useEffect(() => location.reload(), []);
  return null;
}

/**
 * A component whose code comes later. `Activity` lets React wake each one on its
 * own. It keeps the markup in its place, where a large `Suspense` boundary is
 * sent after the footer and needs a script to be seen.
 */
function later<Props extends object>(load: () => Promise<ComponentType<Props>>) {
  const part = (lost: () => Promise<ComponentType>) =>
    lazy(async () => ({
      default: (await load().catch(lost)) as ComponentType<object>,
    }));
  // Without its code a served chart stays as drawn: no error, no hole in the
  // page. A page brought by a link has nothing drawn yet, and would never open.
  const Served = part(() => new Promise<never>(() => {}));
  const Brought = part(async () => Reload);
  return function Later(props: Props) {
    const Part = useServed() ? Served : Brought;
    return (
      <Activity>
        <Part {...props} />
      </Activity>
    );
  };
}

function Near({ id, children }: { id: string; children: ReactNode }) {
  // Brought by a link, a page has nothing drawn yet: it cannot wait.
  if (useServed() && typeof window !== "undefined") use(near(id));
  return children;
}

/**
 * Leaves a part of the page as the server drew it until the reader comes near the
 * element of this id. React then wakes it on its own, not the whole page at once.
 */
export function Wake({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Activity>
      <Near id={id}>{children}</Near>
    </Activity>
  );
}

export const Explorer = later(() => import("./Explorer").then((m) => m.Explorer));
export const Links = later(() => import("./Links").then((m) => m.Links));
export const Areas = later(() => import("./kit/Areas").then((m) => m.Areas));
export const Bill = later(() => import("./kit/Bill").then((m) => m.Bill));
export const Blend = later(() => import("./kit/Blend").then((m) => m.Blend));
export const Blocks = later(() => import("./kit/Blocks").then((m) => m.Blocks));
export const Calendar = later(() => import("./kit/Calendar").then((m) => m.Calendar));
export const Cloud = later(() => import("./kit/Cloud").then((m) => m.Cloud));
export const Facades = later(() => import("./kit/Facades").then((m) => m.Facades));
export const Frontier = later(() => import("./kit/Frontier").then((m) => m.Frontier));
export const Gates = later(() => import("./kit/Gates").then((m) => m.Gates));
export const History = later(() => import("./kit/History").then((m) => m.History));
export const Lanes = later(() => import("./kit/Lanes").then((m) => m.Lanes));
export const Matrix = later(() => import("./kit/Matrix").then((m) => m.Matrix));
export const Paths = later(() => import("./kit/Paths").then((m) => m.Paths));
export const Ranges = later(() => import("./kit/Ranges").then((m) => m.Ranges));
export const Rows = later(() => import("./kit/Rows").then((m) => m.Rows));
export const Scenario = later(() => import("./kit/Scenario").then((m) => m.Scenario));
export const Shares = later(() => import("./kit/Shares").then((m) => m.Shares));
export const Sizes = later(() => import("./kit/Sizes").then((m) => m.Sizes));
export const Slopes = later(() => import("./kit/Slopes").then((m) => m.Slopes));
export const Table = later(() => import("./kit/Table").then((m) => m.Table));
export const Units = later(() => import("./kit/Units").then((m) => m.Units));
export const Entries = later(() => import("./timeline/Entries").then((m) => m.Entries));
export const Filters = later(() => import("./timeline/Filters").then((m) => m.Filters));
