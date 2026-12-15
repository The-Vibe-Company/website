import { expect, test } from 'bun:test'
import { getContentByType } from './content-source'

// The crawl of 2026-12-15 listed /en/resources/skills/improve-agent-skills
// among the pages with <= 2 incoming internal links (a single contextual link),
// although several English articles about improving skills discuss exactly what
// it covers. It needs contextual links from article bodies so crawlers reach it
// from pages they already visit.
const TARGET = '/en/resources/skills/improve-agent-skills'
const MIN_INCOMING_LINKS = 4

// Markdown body link to the exact canonical path (not a longer slug, not an image).
const LINK = /(?<!!)\[[^\]\n]+\]\(\/en\/resources\/skills\/improve-agent-skills(?:[?#][^)\s]*)?\)/

test('improve-agent-skills skill page gets contextual incoming links from English articles', () => {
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
