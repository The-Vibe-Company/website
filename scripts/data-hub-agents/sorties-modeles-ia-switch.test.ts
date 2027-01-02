import { expect, test } from "bun:test";
import fr from "../../src/generated/sorties-modeles-ia/fr.json";
import en from "../../src/generated/sorties-modeles-ia/en.json";
import { GET } from "../../src/app/api/data/[locale]/[file]/route";
import { DATASETS } from "../../src/lib/data-hub";
import { writeOrCheckReleaseEditions } from "./build-sorties-modeles-ia";

test("release editions reproduce both legacy editions from offline evidence", () => {
  writeOrCheckReleaseEditions(true);
});

for (const [locale, edition] of Object.entries({ fr, en })) {
  test(locale + " releases use the generated figures in the page and exports", async () => {
    const lang = locale === "fr" ? "fr" : "en";
    const generated = edition.chapters.map(chapter => chapter.stats).flat();
    const page = DATASETS["sorties-modeles-ia"][lang];
    const rows = page.chapters.flatMap(chapter => chapter.stats);
    const figures = generated.map(({ id, figure, valueInput, valueOutput }) => ({ id, figure, valueInput, valueOutput }));
    expect(rows.map(({ id, figure, valueInput, valueOutput }) => ({ id, figure, valueInput, valueOutput }))).toEqual(figures);

    const slug = edition.slug.split("/").at(-1);
    const request = new Request("http://localhost");
    const response = await GET(request, { params: Promise.resolve({ locale, file: slug + ".json" }) });
    expect(response.status).toBe(200);
    expect((await response.json()).chapters).toEqual(page.chapters);
  });
}

test("the site loader reads both generated files", () => {
  // Isolate the import cache so these in-memory mutations cannot affect other tests.
  const script = `
    import assert from "node:assert/strict";
    import fr from "./src/generated/sorties-modeles-ia/fr.json";
    import en from "./src/generated/sorties-modeles-ia/en.json";
    for (const edition of [fr, en]) edition.chapters[0].stats[0].figure = "Generated marker";
    const { DATASETS } = await import("./src/lib/data-hub");
    for (const locale of ["fr", "en"]) {
      const row = DATASETS["sorties-modeles-ia"][locale].chapters[0].stats[0];
      assert.equal(row.figure, "Generated marker");
    }
  `;
  const result = Bun.spawnSync([
    process.execPath, "--preload", "./scripts/data-hub-agents/no-network.preload.ts", "-e", script,
  ]);
  expect(result.stderr.toString()).toBe("");
  expect(result.exitCode).toBe(0);
});
