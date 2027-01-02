import { test } from "bun:test";
import { writeOrCheckPricingEditions } from "./build-prix-modeles-ia";

test("pricing editions reproduce both legacy editions from offline evidence", () => {
  writeOrCheckPricingEditions(true);
});
