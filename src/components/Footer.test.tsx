import { describe, expect, mock, test } from "bun:test";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";

import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

// The locale-aware Link needs Next's router; a plain anchor is enough here.
// Bun keeps a module mock for the files that run after this one, so the rest
// of the module stays real.
const navigation = { ...(await import("@/i18n/navigation")) };
mock.module("@/i18n/navigation", () => ({
  ...navigation,
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

const { Footer } = await import("./Footer");

function render(locale: "fr" | "en") {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={locale === "fr" ? fr : en} timeZone="Europe/Paris">
      <Footer />
    </NextIntlClientProvider>,
  );
}

describe("footer Google favorites button", () => {
  for (const locale of ["fr", "en"] as const) {
    test(`renders the official button in the page language (${locale})`, () => {
      const html = render(locale);
      const buttons = html.match(/<div google-add-preferred-source-btn=""[^>]*>/g) ?? [];
      expect(buttons).toHaveLength(1);
      expect(buttons[0]).toContain('data-theme="dark"');
      expect(buttons[0]).toContain(`data-lang="${locale}"`);
      // Space reserved for the widget so it paints without a layout shift.
      expect(html).toMatch(/<div class="flex h-10 [^"]*min-w-\[\d+px\]"><div google-add-preferred-source-btn/);
    });
  }
});

for (const locale of ["fr", "en"] as const) {
  test(`footer links to the Data Hub and live datasets (${locale})`, async () => {
    const html = render(locale);
    const pages = locale === "fr"
      ? (await import("../../content/data/hub.fr.json")).default.pages
      : (await import("../../content/data/hub.en.json")).default.pages;
    expect(pages).toHaveLength(9);
    expect(html).toContain('href="/data"');
    for (const page of pages)
      expect(html).toContain(`href="${page.url.slice(3)}"`);
    expect(html).not.toMatch(/[\u2013\u2014]/);
  });
}
