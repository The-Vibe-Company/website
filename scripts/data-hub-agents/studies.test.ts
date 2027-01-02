import { expect, test } from "bun:test";
import { batchBytes, readRevisions } from "../../src/lib/enterprise-series-store";
import { observationsDir } from "../../src/lib/observation-store";
import type { Publication } from "../../src/lib/observations";
import { scan, type Rows } from "./connector";
import { connectors } from "./studies";

// Pin both the source bytes and the editorial cross-checks. A newer study must
// not change the meaning of this test.
const first = readRevisions(observationsDir)[0];
const initial: Publication = JSON.parse(batchBytes(first, observationsDir));
function run(metric: string, change = (html: string) => html, edit?: (rows: Rows) => void) {
  const connector = connectors.find((c) => c.metric === metric)!;
  return scan(
    {
      ...connector,
      extract(ctx) {
        edit?.(ctx.rows);
        return connector.extract({ ...ctx, read: (url) => change(ctx.read(url)) });
      },
    },
    structuredClone(initial.context[connector.dataset] as Rows),
    initial.proofs,
  );
}

test("Gartner reads the forecast by market and reports both years in billions", () => {
  const { facts, holds, proofs } = run("gartner.ai_spending");
  expect(holds).toEqual([]);
  expect(facts).toHaveLength(20);
  expect(facts.find((f) => f.key === "total.2027")).toMatchObject({ value: 4050, related: ["cout-01"] });
  expect(facts.find((f) => f.key === "infrastructure.2026")?.value).toBe(1563);
  expect(Object.values(proofs)[0].replay).toContain("https://web.archive.org/");
  // Unreferenced cells come from the capture, never an editorial figure.
  const updated = run("gartner.ai_spending", (html) => html.replace(">35</p>", ">36</p>"));
  expect(updated.facts.find((f) => f.key === "ml.2027")?.value).toBe(36);
});

test("Commission counts each named site only once, grouped by country and site type", () => {
  const { facts, holds } = run("commission.ai_sites");
  expect(holds).toEqual([]);
  expect(facts).toHaveLength(29);
  expect(facts.find((f) => f.key === "factory.germany.2026")?.value).toBe(2);
  expect(facts.find((f) => f.key === "antenna.uk.2026")?.value).toBe(1);
  expect(facts.find((f) => f.key === "factory.france.2026")?.name[0]).toContain("AI2F");
  expect(facts.reduce((sum, f) => {
    if (typeof f.value !== "number") throw Error("Expected numeric site count");
    return sum + f.value;
  }, 0)).toBe(32);
});

test("Insee separates firms using AI from the reasons reported by non-users", () => {
  const adoption = run("insee.ai_adoption");
  const barriers = run("insee.ai_barriers");
  expect([...adoption.holds, ...barriers.holds]).toEqual([]);
  expect(adoption.facts).toHaveLength(42);
  expect(adoption.facts.filter((f) => f.key.startsWith("total.")).map((f) => f.value)).toEqual([6, 10, 18]);
  expect(adoption.facts.find((f) => f.key === "information.2025")?.value).toBe(59);
  expect(barriers.facts).toHaveLength(32);
  expect(barriers.facts.find((f) => f.key === "costs.total.2025")?.value).toBe(32);
  expect(barriers.facts.find((f) => f.key === "privacy.total.2025")?.value).toBe(38);
});

test("changed denominators, missing cells, ambiguous categories and incomplete site lists are held", () => {
  for (const [metric, before, after] of [
    ["gartner.ai_spending", "Billions of U.S. Dollars", "Millions of U.S. Dollars"],
    ["gartner.ai_spending", ">AI Services</p>", ">AI Software</p>"],
    ["gartner.ai_spending", ">1,563</p>", ">1,56</p>"],
    ["commission.ai_sites", "Currently, 19 AI Factories", "Currently, 20 AI Factories"],
    ["commission.ai_sites", "HEARTS (Switzerland)", "FAIMA (Switzerland)"],
    ["insee.ai_adoption", 'colspan="3" scope="col">France', 'colspan="4" scope="col">France'],
    ["insee.ai_adoption", ">2023</th>", ">2022</th>"],
    ["insee.ai_barriers", "et n’utilisant aucune technologie", "et utilisant une technologie"],
    ["insee.ai_barriers", ">71</td>", ">///</td>"],
    ["insee.ai_barriers", ">71</td>", ">101</td>"],
  ]) {
    const { facts, holds } = run(metric, (html) => html.replaceAll(before, after));
    expect(facts).toHaveLength(0);
    expect(holds[0]?.key).toBe("source");
  }
});

test("a disagreement in either translation quarantines the affected values", () => {
  const changed = run("gartner.ai_spending", undefined, (rows) => {
    rows.en.find((r) => r.id === "cout-14")!.label = "";
    rows.fr.find((r) => r.id === "cout-01")!.valueOutput = 0;
  });
  expect(changed.holds.map((h) => h.key).sort()).toEqual(["development.2026", "ml.2026", "total.2027"]);
  expect(changed.facts).toHaveLength(17);
  const mismatch = run("insee.ai_barriers", undefined, (rows) => {
    rows.en.find((r) => r.id === "adopt-23")!.valueOutput = 0;
  });
  expect(mismatch.holds[0].key).toBe("privacy.total.2025");
  expect(mismatch.facts).toHaveLength(31);
  const wrongUnit = run("gartner.ai_spending", undefined, (rows) => {
    rows.fr.find((r) => r.id === "cout-01")!.unit = "millions USD";
  });
  expect(wrongUnit.holds.map((h) => h.key)).toEqual(["total.2026", "total.2027"]);
  const sites = run("commission.ai_sites", undefined, (rows) => {
    rows.fr.find((r) => r.id === "souv-05")!.valueInput = 1;
  });
  expect(sites.holds).toHaveLength(16);
  expect(sites.holds.every((h) => h.key.startsWith("factory."))).toBe(true);
  expect(sites.facts).toHaveLength(13);
});
