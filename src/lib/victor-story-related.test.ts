import { expect, test } from 'bun:test'
import { getContentByType, getRelatedContent } from './content-source'

// The crawl of 2026-12-16 listed 7 Victor's Story articles among the pages with
// <= 2 incoming internal links: every article of the series suggested the same
// 3 newest posts (D12, D11, D10), so the older days never got a sibling link.
// The "keep reading" block of a series article must follow the series instead:
// its nearest neighbours, next then previous.
const SERIES = 'victor-story'
const MIN_INCOMING_SERIES_LINKS = 2
// The opening day is the one exception: with 3 suggestions and ties going to
// the later day, only the day right after it is close enough to link back
// (D2 suggests D3, D1, D4). It gets that one link, never zero.
const MIN_INCOMING_SERIES_LINKS_FIRST_DAY = 1
// A classic French article, outside of any series.
const CLASSIC_SLUG = 'roi-ia'

const seriesArticles = getContentByType('article')
  .filter((article) => article.series === SERIES && article.seriesDay !== undefined)
  .sort((a, b) => a.seriesDay! - b.seriesDay!)

const relatedSlugs = (slug: string) => getRelatedContent('article', slug).map((item) => item.slug)

test("a Victor's Story article links to its previous and next article in the series", () => {
  expect(seriesArticles.length).toBeGreaterThan(3)

  const missing: string[] = []
  for (const article of seriesArticles) {
    const sameLanguage = seriesArticles.filter((other) => other.language === article.language)
    const previous = sameLanguage.filter((other) => other.seriesDay! < article.seriesDay!).at(-1)
    const next = sameLanguage.find((other) => other.seriesDay! > article.seriesDay!)
    const related = relatedSlugs(article.slug)
    for (const neighbour of [previous, next]) {
      if (neighbour && !related.includes(neighbour.slug)) {
        missing.push(
          `${article.slug} (D${article.seriesDay}) does not link to ${neighbour.slug} (D${neighbour.seriesDay}), got [${related.join(', ')}]`,
        )
      }
    }
  }
  expect(missing).toEqual([])
})

test("every Victor's Story article is suggested by at least 2 other articles of the series", () => {
  const minimumFor = (article: (typeof seriesArticles)[number]) =>
    article === seriesArticles[0] ? MIN_INCOMING_SERIES_LINKS_FIRST_DAY : MIN_INCOMING_SERIES_LINKS

  const underLinked = seriesArticles
    .map((article) => {
      const sources = seriesArticles
        .filter((other) => other.slug !== article.slug)
        .filter((other) => relatedSlugs(other.slug).includes(article.slug))
        .map((other) => other.slug)
      return { article, sources }
    })
    .filter(({ article, sources }) => sources.length < minimumFor(article))
    .map(
      ({ article, sources }) =>
        `${article.slug} (D${article.seriesDay}): ${sources.length} incoming series link(s) [${sources.join(', ')}], expected at least ${minimumFor(article)}`,
    )
  expect(underLinked).toEqual([])
})

test('a classic article still suggests the newest classic articles', () => {
  const related = getRelatedContent('article', CLASSIC_SLUG)
  expect(related.length).toBe(3)
  expect(related.filter((item) => item.series === SERIES).map((item) => item.slug)).toEqual([])

  const dates = related.map((item) => item.publishedAt)
  expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)))
})
