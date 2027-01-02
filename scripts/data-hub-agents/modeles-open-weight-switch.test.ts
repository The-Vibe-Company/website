import { expect, test } from "bun:test";
import { dataFor } from "../../src/lib/data-hub";
import { generateOpenWeightEditions, writeOrCheckOpenWeightEditions } from "./build-modeles-open-weight";
import { openWeightRules } from "./citation-rules/modeles-open-weight";

test("both served open-weight editions are current and replayed offline", () => {
  writeOrCheckOpenWeightEditions(true);
  const editions = generateOpenWeightEditions();
  for (const locale of ["fr", "en"] as const) {
    const served = dataFor(locale).datasets.find(item => item.slug === editions[locale].slug);
    expect(served?.chapters.flatMap(chapter => chapter.stats).map(({ id, figure, valueInput, valueOutput }) =>
      ({ id, figure, valueInput, valueOutput }))).toEqual(
      editions[locale].chapters.flatMap(chapter => chapter.stats).map(({ id, figure, valueInput, valueOutput }) =>
        ({ id, figure, valueInput, valueOutput })),
    );
  }
});

test.each([
  ["ow-16.large-4-license", "ow-16: missing text large-4-license"],
  ["ow-18.maas-million-usd", "ow-18: missing numeric maas-million-usd"],
  ["ow-22.speed", "ow-22: missing numeric speed"],
  ["ow-29.cached-off-peak", "ow-29: missing numeric cached-off-peak"],
])("generation fails when %s loses evidence", (key, message) => {
  expect(() => generateOpenWeightEditions(openWeightRules.filter(rule => rule.key !== key)))
    .toThrow(message);
});
