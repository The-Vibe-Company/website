import { describe, expect, mock, test } from "bun:test";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";

import en from "../../../messages/en.json";
import fr from "../../../messages/fr.json";

// Analytics is irrelevant to the markup and must not load posthog-js here.
mock.module("@/lib/posthog", () => ({ captureEvent: () => {} }));

const { SkillAIInstaller } = await import("./SkillAIInstaller");

function render(locale: "fr" | "en") {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === "fr" ? fr : en} timeZone="Europe/Paris">
      <SkillAIInstaller
        context={{
          slug: "improve-agent-skills",
          title: "Improve Agent Skills",
          summary: "Summary",
          canonicalUrl: `https://www.thevibecompany.co/${locale}/resources/skills/improve-agent-skills`,
          kind: "native",
        }}
      />
    </NextIntlClientProvider>,
  );
}

describe("skill AI installer heading level", () => {
  for (const locale of ["fr", "en"] as const) {
    // The skill page renders this block right under its h1: an h3 here skips a level.
    test(`"ai-installer-heading" is an h2, not an h3 (${locale})`, () => {
      const html = render(locale);
      const headings = html.match(/<h[1-6][^>]*>/g) ?? [];
      expect(headings).toHaveLength(1);
      expect(headings[0]).toStartWith('<h2 id="ai-installer-heading"');
      // Explicit classes keep the look identical to the former h3.
      expect(headings[0]).toContain("m-0 mt-2 text-[26px] font-bold");
      const text = (locale === "fr" ? fr : en).resources.installWithAi;
      expect(html).toContain(`${text}</h2>`);
      expect(html).not.toContain("<h3");
    });
  }
});
