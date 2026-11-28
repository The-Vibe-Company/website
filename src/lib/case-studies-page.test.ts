import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

import en from "../../messages/en.json";
import fr from "../../messages/fr.json";
import { keepPunctuationAttached } from "./french-spacing";
import { SITE_NAME } from "./site";

const PAGE_SOURCE = readFileSync(
  path.join(process.cwd(), "src/app/[locale]/case-studies/page.tsx"),
  "utf8",
);

describe("case-studies index page", () => {
  test("renders a single H1 aligned with metaTitle and keeps the slogan as a non-heading subline", () => {
    const h1Tags = PAGE_SOURCE.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) ?? [];
    expect(h1Tags).toHaveLength(1);
    expect(h1Tags[0]).toContain('display(t("metaTitle"))');
    expect(h1Tags[0]).not.toContain('t("titleLine1")');
    expect(h1Tags[0]).not.toContain('t("titleLine2")');

    const sloganBlock = PAGE_SOURCE.match(/<p\b[^>]*>[\s\S]*?t\("titleLine1"\)[\s\S]*?t\("titleLine2"\)[\s\S]*?<\/p>/);
    expect(sloganBlock).not.toBeNull();
  });

  test("FR and EN keyword titles match metaTitle and keep French colon attached without changing normalized text", () => {
    expect(fr.caseStudiesPage.metaTitle).toBe("Cas clients IA : projets en production");
    expect(en.caseStudiesPage.metaTitle).toBe("AI case studies: projects in production");

    const frDisplay = keepPunctuationAttached(fr.caseStudiesPage.metaTitle);
    expect(frDisplay).toContain("\u00a0:");
    expect(frDisplay.replace(/\s+/g, " ").trim()).toBe(fr.caseStudiesPage.metaTitle);

    for (const messages of [fr, en]) {
      const fullTitle = `${messages.caseStudiesPage.metaTitle} | ${SITE_NAME}`;
      expect([...fullTitle].length).toBeGreaterThanOrEqual(55);
      expect([...fullTitle].length).toBeLessThanOrEqual(60);
      expect(JSON.stringify(messages.caseStudiesPage)).not.toMatch(/[—–]/);
      expect(JSON.stringify(messages.caseStudiesPage)).not.toMatch(/Softway/i);
    }
  });
});
