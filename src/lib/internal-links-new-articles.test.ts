import { expect, test } from 'bun:test'
import { getContentByType } from './content-source'

// Articles published on 2026-12-03 and 2026-12-04 that Search Console reported
// as unknown to Google. Each needs contextual incoming links from articles of
// the same language so crawlers reach it from pages they already visit.
const NEW_ARTICLES = [
  { locale: 'fr', slug: 'claude-code-installation' },
  { locale: 'en', slug: 'claude-code-installation-teams' },
  { locale: 'fr', slug: 'vibe-coding' },
  { locale: 'en', slug: 'vibe-coding-explained' },
] as const

const MIN_INCOMING_LINKS = 2

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

test('new articles get contextual incoming links from same-language articles', () => {
  const articles = getContentByType('article')
  const missing: string[] = []
  for (const { locale, slug } of NEW_ARTICLES) {
    const target = articles.find((article) => article.slug === slug)
    expect(target?.language).toBe(locale)
    // Markdown body link to the exact canonical path (not a longer slug, not an image).
    const link = new RegExp(
      `(?<!!)\\[[^\\]\\n]+\\]\\(/${locale}/resources/articles/${escapeRegExp(slug)}(?:[?#][^)\\s]*)?\\)`,
    )
    const sources = articles
      .filter((article) => article.slug !== slug && article.language === locale)
      .filter((article) => link.test(article.body))
      .map((article) => article.slug)
    if (sources.length < MIN_INCOMING_LINKS) {
      missing.push(`/${locale}/resources/articles/${slug}: ${sources.length} incoming link(s) [${sources.join(', ')}]`)
    }
  }
  expect(missing).toEqual([])
})
