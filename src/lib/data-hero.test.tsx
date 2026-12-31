import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import { FLAGSHIPS } from "@/components/data/hero/flagships";
import { price } from "./data-format";
import { publicDataFor, type Stat } from "./data-hub";
import { reader } from "./data-reader";
import { body, decoded, locales, render } from "./data-test-kit";
import { emWidth, titleWidth } from "./em-width";

/*
 * The first screen of a dataset gives the title, the drawing and the key figure
 * a room each. The style sheet keeps the rooms apart; these tests keep the
 * drawing in its own, whatever the data become.
 */

/** Points a drawing reaches: ends of its lines, handles of its curves, tops of its arcs. */
function reached(svg: string) {
  const points: [number, number][] = [];
  for (const [, attributes] of svg.matchAll(/<path([^>]*)>/g)) {
    const [, down = "0"] = /translate\(0 ([\d.]+)\)/.exec(attributes) ?? [];
    const [, d] = / d="([^"]+)"/.exec(attributes)!;
    let [x, y] = [0, 0];
    const go = (toX: number, toY: number) => {
      [x, y] = [toX, toY];
      points.push([x, y + Number(down)]);
    };
    for (const [, command, rest] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
      const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
      const [fromX, fromY] = /[a-z]/.test(command) ? [x, y] : [0, 0];
      const draw: Record<string, () => void> = {
        m: () => go(fromX + n[0], fromY + n[1]),
        l: () => go(fromX + n[0], fromY + n[1]),
        h: () => go(fromX + n[0], y),
        v: () => go(x, fromY + n[0]),
        c: () => [0, 2, 4].forEach((i) => go(fromX + n[i], fromY + n[i + 1])),
        // Every arc is half an ellipse, over the line that joins its ends.
        a: () => {
          const [ends, height] = [fromY + n[6], n[1]];
          go(x, ends - height);
          go(fromX + n[5], ends);
        },
        z: () => {},
      };
      draw[command.toLowerCase()]();
    }
  }
  return points;
}

describe("the first screen of a dataset", () => {
  const { datasets } = publicDataFor("fr");

  test.each(datasets.map((data) => [data.slug, data] as const))(
    "%s keeps its drawing in its box, clear of the title",
    (_, data) => {
      const r = reader(data);
      const { art, at, tags = [] } = FLAGSHIPS[r.key](r);
      const points = reached(renderToStaticMarkup(<svg>{art}</svg>));
      expect(points.length).toBeGreaterThan(20);
      const all = [...points, [at.x, at.y], ...tags.map(({ x, y }) => [x, y])].flat();
      expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...all)).toBeLessThanOrEqual(1000);
    },
  );

  test("knows how wide its title is, on two lines at most", () => {
    expect(titleWidth("Data", 0)).toBe(emWidth("Data"));
    expect(titleWidth("Data", -0.05)).toBeCloseTo(emWidth("Data") - 0.2, 6);
    // Longer than six ems, it breaks where its two lines are the most even.
    expect(titleWidth("Sorties de modèles IA", 0)).toBe(
      Math.max(emWidth("Sorties de"), emWidth("modèles IA")),
    );
    // A single long word cannot break.
    expect(titleWidth("Anticonstitutionnellement", 0)).toBe(emWidth("Anticonstitutionnellement"));
  });

  test.each(locales)("coding agents open on the first key figure of their file (%s)", (locale) => {
    const data = publicDataFor(locale).datasets.find((d) => d.slug.endsWith("coding-agents"))!;
    const key = data.chapters
      .flatMap<Stat>((chapter) => chapter.stats)
      .find(({ id }) => data.top6.includes(id))!;
    const html = render(body(data.slug, locale), locale);
    const lead = decoded(html.split('<div class="dh-lead">')[1].split("</div>")[0]);
    const text = lead.replace(/<[^>]+>/g, "");
    expect(text).toStartWith(
      price(key.valueInput!, locale === "fr", { currency: "USD", min: 0 }),
    );
    expect(text).toContain(key.model);
    expect(lead).toContain(`href="#${key.id}"`);
  });
});
