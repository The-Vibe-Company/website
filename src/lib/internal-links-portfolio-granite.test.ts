import { expect, test } from 'bun:test'
import { getContentByType } from './content-source'

// The crawl of 2026-12-14 listed /en/portfolio/granite with only 2 incoming
// internal links (hub + nav), although several English articles mention
// Granite. It needs contextual links from article bodies so crawlers reach it
// from pages they already visit.
const TARGET = '/en/portfolio/granite'
const MIN_INCOMING_LINKS = 3

// Markdown body link to the exact canonical path (not a longer slug, not an image).
const LINK = /(?<!!)\[[^\]\n]+\]\(\/en\/portfolio\/granite(?:[?#][^)\s]*)?\)/

test('granite portfolio page gets contextual incoming links from English articles', () => {
  const sources = getContentByType('article')
    .filter((article) => article.language === 'en')
    .filter((article) => LINK.test(article.body))
    .map((article) => article.slug)
  const missing =
    sources.length < MIN_INCOMING_LINKS
      ? [`${TARGET}: ${sources.length} incoming link(s) [${sources.join(', ')}], expected at least ${MIN_INCOMING_LINKS}`]
      : []
  expect(missing).toEqual([])
})
