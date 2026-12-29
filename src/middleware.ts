import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "@/i18n/routing";
import { ENSEMBLE_PATH } from "@/lib/coup-de-pates-ensemble";
import { hasMarkdownRepresentation, prefersMarkdown } from "@/lib/agent-discovery";
import { parseArticleTranslations, translatedArticlePath } from "@/lib/article-translations";
import { legacyBareTarget } from "@/lib/legacy-redirects";
import { translatedSplitPath } from "@/lib/site";

const intlMiddleware = createMiddleware(routing);

// Inlined at build time from next.config.ts `env` (a literal property access,
// so the bundler can replace it).
const ARTICLE_TRANSLATIONS = parseArticleTranslations(process.env.ARTICLE_TRANSLATIONS);

// Pages that exist in French only. Every other variant of the URL (prefix-less
// or /en) resolves to the French one, whatever the visitor's cookie or country
// says, so a shared link always opens the page it promises.
const FRENCH_ONLY_PATHS = new Set<string>([ENSEMBLE_PATH]);

function hasLocalePrefix(pathname: string): boolean {
  return routing.locales.some(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`)
  );
}

function withoutLocalePrefix(pathname: string): string {
  for (const locale of routing.locales) {
    if (pathname === `/${locale}`) return "/";
    if (pathname.startsWith(`/${locale}/`)) return pathname.slice(locale.length + 1);
  }
  return pathname;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Global trailing slash redirects are disabled for legacy routes.
  if (/^\/(fr|en)\/data(?:\/[^/]+)?\/$/.test(pathname)) {
    const url = new URL(request.url);
    url.pathname = pathname.slice(0, -1);
    return NextResponse.redirect(url, 308);
  }

  // Separate route/cache entry for Markdown. Leave HTML, RSC navigation and
  // Server Actions on their existing next-intl/SSG paths.
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    !request.headers.has("rsc") &&
    hasMarkdownRepresentation(pathname) &&
    prefersMarkdown(request.headers.get("accept"))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = `/md${pathname === "/" ? "" : pathname}`;
    const response = NextResponse.rewrite(url);
    response.headers.set("Vary", "Accept");
    return response;
  }

  // French-only pages: one hop to the French URL, and no locale cookie written,
  // so the visitor's language choice for the rest of the site is left alone.
  const barePath = withoutLocalePrefix(pathname);
  if (FRENCH_ONLY_PATHS.has(barePath) && pathname !== `/fr${barePath}`) {
    const url = request.nextUrl.clone();
    url.pathname = `/fr${barePath}`;
    return NextResponse.redirect(url, 308);
  }

  // A URL without a language prefix: decide the language and redirect to it.
  // Order: the visitor's manual choice (cookie) first, then geolocation
  // (France -> fr, anywhere else -> en; unknown, e.g. localhost, stays fr).
  if (!hasLocalePrefix(pathname)) {
    const cookieLocale = request.cookies.get("NEXT_LOCALE")?.value;
    let locale: string = routing.defaultLocale;
    if (
      cookieLocale &&
      (routing.locales as readonly string[]).includes(cookieLocale)
    ) {
      locale = cookieLocale;
    } else {
      const country = request.headers.get("x-vercel-ip-country") ?? "";
      locale = country && country !== "FR" ? "en" : "fr";
    }

    const legacy = legacyBareTarget(pathname);
    if (legacy !== null) {
      const url = request.nextUrl.clone();
      url.pathname = legacy === "/" ? `/${locale}` : `/${locale}${legacy}`;
      const response = NextResponse.redirect(url, 308);
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set("Vary", "Cookie");
      return response;
    }

    // The bare homepage: a permanent redirect too, so crawlers consolidate the
    // root onto the language home. The target still depends on the cookie and
    // the country, so nobody may store it (same headers as below). Accept
    // stays in Vary: the root also negotiates Markdown (see above).
    if (pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = `/${locale}`;
      const response = NextResponse.redirect(url, 308);
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set("Vary", "Accept, Cookie");
      return response;
    }

    // Any other page: a permanent redirect, so crawlers carry the bare URL
    // (/contact, /privacy) over to the page. A translated segment goes
    // straight to that language's version (/privacy -> /fr/confidentialite),
    // not through a second redirect. The target still depends on the cookie
    // and the country, so nobody may store it: browsers cache a 308 for good
    // unless told otherwise.
    // A translated article goes straight to the slug of the version in that
    // language. Articles in one language only never get here: their
    // prefix-less URL is a config redirect to their own language.
    const url = request.nextUrl.clone();
    const localizedPath = translatedArticlePath(pathname, locale, ARTICLE_TRANSLATIONS);
    url.pathname = `/${locale}${translatedSplitPath(localizedPath, locale)}`;
    const response = NextResponse.redirect(url, 308);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Vary", "Cookie");
    return response;
  }

  // Prefixed URL: let next-intl handle routing and remember the locale in a
  // cookie. Canonical and alternate links are declared through Next Metadata.
  const response = intlMiddleware(request);
  if (hasMarkdownRepresentation(pathname)) {
    const vary = response.headers.get("Vary");
    response.headers.set("Vary", vary ? `${vary}, Accept` : "Accept");
  }
  return response;
}

export const config = {
  // Page routes only, not API, assets, PostHog proxy, or files with an extension.
  // The trailing `.*\.` exclusion is what keeps /brand/*.png out of the locale
  // redirect: those URLs are pasted in email signatures and must never 308.
  matcher: [
    "/((?!api|_next|ingest|mcp(?:/|$)|a2a(?:/|$)|md(?:/|$)|.*\\.).*)",
    // Removed-type URLs used to match config redirects even with file extensions.
    "/resources/:type(tools|tutorials|concepts|focus|learnings)/:path*",
  ],
};
