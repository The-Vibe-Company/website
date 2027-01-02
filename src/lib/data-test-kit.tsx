import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";

import { DataPage } from "@/components/data/DataPages";
import { DataHub } from "@/components/data/Hub";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";
import { dataFor, type Stat } from "./data-hub";

/** Helpers shared by the Data Hub suites. */

export const locales = ["fr", "en"] as const;

/** What a page shows between the site header and the footer. */
export function body(slug: string, locale: string): ReactNode {
  const shell =
    slug === dataFor(locale).hub.slug
      ? DataHub({ locale })
      : DataPage({ locale, slug });
  return shell.props.children;
}

function page(node: ReactNode, locale: string) {
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "fr" ? fr : en}
      timeZone="Europe/Paris"
    >
      {node}
    </NextIntlClientProvider>
  );
}

export function render(node: ReactNode, locale = "fr") {
  return renderToStaticMarkup(page(node, locale));
}

/** The HTML as the server sends it, in the order it sends it. */
export async function stream(node: ReactNode, locale: string) {
  return new Response(
    await renderToReadableStream(page(node, locale)),
  ).text();
}

/** The first and the last year some rows give in `year`: the pages take theirs from the dates. */
export function spanOf(rows: Pick<Stat, "year">[]) {
  const years = rows.map(({ year }) => Number(year));
  return [Math.min(...years), Math.max(...years)] as const;
}

/** The same markup with its characters as a reader sees them. */
export function decoded(html: string) {
  return html
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&nbsp;", "\u00a0")
    .replaceAll("&amp;", "&");
}

/** One band of a page, by its id. */
export function band(html: string, id: string) {
  const [, section] = html.split(`<section id="${id}"`);
  if (!section) throw new Error(`No band ${id}`);
  // A plate may hold sections of its own: stop at the next band.
  return section.split('<section id="')[0];
}

const sheet = readFileSync(new URL("../components/data/data.css", import.meta.url), "utf8");
/** The colour of a tone on ink: a lab wears its own on the drawings that follow it over the years. */
export const colourOf = (tone: string) =>
  new RegExp(`\\.dh \\[data-tone="${tone}"\\] \\{\\s*--tone: ([^;]+);`).exec(sheet)?.[1];

/** Rows drawn as marks, once each, in one band or on the whole page. */
export function marks(html: string, id?: string) {
  const found = (id ? band(html, id) : html).matchAll(/data-mark="([^"]+)"/g);
  return [...new Set([...found].map((m) => m[1]))];
}

// The charts fetch their code on demand: once here, so that `render` finds it.
await Promise.all(
  [dataFor("fr").hub, ...dataFor("fr").datasets].map(({ slug }) =>
    stream(body(slug, "fr"), "fr"),
  ),
);
