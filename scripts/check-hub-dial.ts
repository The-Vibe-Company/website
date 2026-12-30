/**
 * Reads every figure of the Data Hub dial in Chrome, in French and in English,
 * from the smallest phone to a wide screen. Each one must be whole, inside the
 * disc:
 *
 *   ./scripts/dev-start.sh && bun run dial:check
 *
 *   1. the figure and its label are on screen, word for word as in the data;
 *   2. nothing cuts them: no clamped line, no ellipsis;
 *   3. their letters, and the link after them, stay inside the ring;
 *   4. no letter is smaller than `LEAST`.
 *
 * CI runs it on the build of the pull request. `DIAL_CHECK_URL` points it at
 * another server. Exits non-zero with the readings at fault.
 */
import { launch } from "chrome-launcher";
import puppeteer from "puppeteer-core";
import { LEAST } from "../src/lib/data-disc";
import { publicDataFor } from "../src/lib/data-hub";

const base = process.env.DIAL_CHECK_URL ?? "http://localhost:4200";
/** Phones, a tablet, then screens where the dial sits beside the title. */
const SCREENS = [
  [320, 568],
  [360, 640],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
];

/** Runs in the page: puts the dial on each figure in turn, and measures what shows. */
async function readings() {
  const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
  const [dial, core] = [find(".dh-orb-dial"), find(".dh-orb-core")];
  const press = (key: string) =>
    dial.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  const context = document.createElement("canvas").getContext("2d")!;
  const seen = [];
  for (let i = 0; i < Number(dial.getAttribute("aria-valuemax")); i++) {
    press(i ? "ArrowRight" : "Home");
    await new Promise((resolve) => setTimeout(resolve));
    const ring = find(".dh-orb-ring").getBoundingClientRect();
    const [x, y] = [ring.left + ring.width / 2, ring.top + ring.height / 2];
    const words: string[] = [];
    let [reach, least] = [0, Infinity];
    const box = (left: number, top: number, right: number, bottom: number) => {
      for (const dx of [left - x, right - x])
        for (const dy of [top - y, bottom - y]) reach = Math.max(reach, Math.hypot(dx, dy));
    };
    const texts = document.createTreeWalker(core, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const [text, parent] = [texts.currentNode.nodeValue!, texts.currentNode.parentElement!];
      const range = document.createRange();
      range.selectNodeContents(texts.currentNode);
      const lines = [...range.getClientRects()];
      if (!lines.length) continue; // Not displayed.
      if (!parent.closest("a")) words.push(text);
      const style = getComputedStyle(parent);
      least = Math.min(least, parseFloat(style.fontSize));
      // What the letters cover, not the taller box of the line.
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const ink = context.measureText(text);
      const tracking = Math.min(0, parseFloat(style.letterSpacing) || 0);
      for (const line of lines) {
        const foot = line.top + ink.fontBoundingBoxAscent;
        box(
          line.left,
          foot - ink.actualBoundingBoxAscent,
          line.right - tracking,
          foot + ink.actualBoundingBoxDescent,
        );
      }
    }
    for (const icon of core.querySelectorAll("svg"))
      for (const { left, top, right, bottom } of icon.getClientRects())
        box(left, top, right, bottom);
    const link = document.querySelector<HTMLAnchorElement>(".dh-orb a")!;
    seen.push({
      row: link.pathname + link.hash,
      text: words.join(" ").replace(/\s+/g, " "),
      least,
      room: ring.width / 2 - reach,
      disc: ring.width / 2,
      cut: [core, ...core.querySelectorAll("*")].some(
        (node) =>
          getComputedStyle(node).overflow !== "visible" &&
          (node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight),
      ),
    });
  }
  return seen;
}

const chrome = await launch({
  chromeFlags: ["--headless", "--no-sandbox", "--disable-dev-shm-usage"],
});
let faults = 0;
try {
  const browser = await puppeteer.connect({
    browserURL: `http://127.0.0.1:${chrome.port}`,
    defaultViewport: null,
  });
  for (const locale of ["fr", "en"]) {
    const { hub, datasets } = publicDataFor(locale);
    const rows = new Map(
      datasets.flatMap(({ slug, chapters }) =>
        chapters.flatMap(({ stats }) =>
          stats.map(({ id, figure, label }): [string, string] => [
            `${slug}#${id}`,
            `${figure} ${label}`.replace(/\s+/g, " "),
          ]),
        ),
      ),
    );
    for (const [width, height] of SCREENS) {
      const page = await browser.newPage();
      const phone = width < 1024;
      await page.setViewport({ width, height, isMobile: phone, hasTouch: phone });
      // Not a visitor: the analytics never hear of it.
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        if (new URL(request.url()).pathname.startsWith("/ingest")) void request.abort();
        else void request.continue();
      });
      await page.goto(base + hub.slug, { waitUntil: "load" });
      // The dial answers the keyboard once the page is hydrated.
      await page.waitForFunction(() => {
        const key = new KeyboardEvent("keydown", { key: "Home", bubbles: true });
        document.querySelector(".dh-orb-dial")!.dispatchEvent(key);
        return document.querySelector(".dh-orb[data-live]");
      });
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      const seen = await page.evaluate(readings);
      await page.close();

      const wrong = [...rows.keys()]
        .filter((row) => !seen.some((reading) => reading.row === row))
        .map((row) => `${row} is not on the dial`);
      for (const { row, text, least, room, cut } of seen) {
        if (text !== rows.get(row)) wrong.push(`${row} reads "${text}"`);
        if (cut) wrong.push(`${row} is cut`);
        if (room < 0) wrong.push(`${row} is ${(-room).toFixed(1)}px out of the disc`);
        if (least < LEAST) wrong.push(`${row} is set at ${least}px`);
      }
      const lowest = (of: "least" | "room") => Math.min(...seen.map((reading) => reading[of]));
      console.log(
        `${wrong.length ? "✗" : "✓"} ${locale} ${width}x${height}: ${seen.length} readings`,
        `in a disc of ${seen[0].disc.toFixed(1)}px,`,
        `letters from ${lowest("least")}px, ${lowest("room").toFixed(1)}px clear of the ring`,
      );
      for (const line of wrong.slice(0, 12)) console.log(`    ${line}`);
      if (wrong.length > 12) console.log(`    and ${wrong.length - 12} more`);
      faults += wrong.length;
    }
  }
} finally {
  chrome.kill();
}
if (faults) process.exit(1);
