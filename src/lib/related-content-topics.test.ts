import { expect, test } from 'bun:test'
import {
  getContentByType,
  getContentByTypeForLanguage,
  getRelatedContent,
  type ContentEntry,
  type ContentLanguage,
} from './content-source'

// The crawl of 2026-12-17 listed 13 sitemap pages with <= 2 incoming internal
// links: every classic article suggested the same 3 newest posts, whatever its
// topic, so older articles never got a "keep reading" link from a sibling (and
// /en/resources/articles/ai-music-with-an-artist even suggested a FR-only post).
// Related articles must follow shared topics first, then the reader's language,
// then recency.
const SERIES = 'victor-story'
const LANGUAGES: ContentLanguage[] = ['fr', 'en']
const MIN_LINKED_SHARE = 0.5
const AI_MUSIC_SLUG = 'ai-music-with-an-artist'

const isClassic = (item: ContentEntry) => item.series !== SERIES
const classicArticles = getContentByType('article').filter(isClassic)

const normalizedTopics = (item: ContentEntry) =>
  new Set((item.topics ?? []).map((topic) => topic.trim().toLowerCase()).filter(Boolean))

const sharedTopics = (a: ContentEntry, b: ContentEntry) => {
  const topics = normalizedTopics(a)
  return [...normalizedTopics(b)].filter((topic) => topics.has(topic)).length
}

const groupKey = (item: ContentEntry) => item.translationKey ?? item.id

/** Classic candidates for `article`: the language pool minus the article and its translation. */
const candidates = (article: ContentEntry) =>
  getContentByTypeForLanguage('article', article.language)
    .filter(isClassic)
    .filter((item) => groupKey(item) !== groupKey(article))

const related = (article: ContentEntry) => getRelatedContent('article', article.slug)

test('a classic article suggests articles sharing a topic when enough exist', () => {
  const offTopic: string[] = []
  for (const article of classicArticles) {
    if (normalizedTopics(article).size === 0) continue
    const onTopic = candidates(article).filter(
      (item) => item.language === article.language && sharedTopics(article, item) > 0,
    )
    if (onTopic.length < 3) continue
    const items = related(article)
    for (const item of items.filter((item) => sharedTopics(article, item) === 0)) {
      offTopic.push(
        `${article.id} suggests ${item.id} (no shared topic) while ${onTopic.length} same-language candidates share one, got [${items.map((i) => i.slug).join(', ')}]`,
      )
    }
  }
  expect(offTopic).toEqual([])
})

test('per language, at least half of classic articles are suggested by another classic article', () => {
  const linkedIds = new Set<string>()
  for (const article of classicArticles) {
    for (const item of related(article)) {
      if (groupKey(item) !== groupKey(article)) linkedIds.add(item.id)
    }
  }

  const failures: string[] = []
  for (const language of LANGUAGES) {
    const inLanguage = classicArticles.filter((article) => article.language === language)
    const linked = inLanguage.filter((article) => linkedIds.has(article.id))
    const share = linked.length / inLanguage.length
    // process.stdout rather than console: other suites load Next.js, which
    // patches console with an AsyncLocalStorage that bun does not provide.
    process.stdout.write(
      `[related-content] ${language}: ${linked.length}/${inLanguage.length} classic articles (${(share * 100).toFixed(1)} %) receive a related link\n`,
    )
    expect(inLanguage.length).toBeGreaterThan(0)
    if (share < MIN_LINKED_SHARE) {
      failures.push(
        `${language}: only ${(share * 100).toFixed(1)} % of classic articles receive a related link, expected at least ${MIN_LINKED_SHARE * 100} %`,
      )
    }
  }
  expect(failures).toEqual([])
})

test('a related item in another language never comes before an equally on-topic same-language candidate', () => {
  const misordered: string[] = []
  for (const article of classicArticles) {
    if (normalizedTopics(article).size === 0) continue
    const items = related(article)
    const sameLanguage = candidates(article).filter((item) => item.language === article.language)
    items.forEach((item, index) => {
      if (item.language === article.language) return
      const shared = sharedTopics(article, item)
      // Every same-language candidate at least as on-topic must already be listed before it.
      const skipped = sameLanguage.filter((candidate) => {
        const candidateShared = sharedTopics(article, candidate)
        if (candidateShared === 0 || candidateShared < shared) return false
        const position = items.findIndex((other) => other.id === candidate.id)
        return position === -1 || position > index
      })
      if (skipped.length > 0) {
        misordered.push(
          `${article.id}: ${item.id} (${item.language}, ${shared} shared topic(s)) is suggested before ${skipped.length} same-language candidate(s) at least as on-topic, e.g. ${skipped[0].id}`,
        )
      }
    })
  }
  expect(misordered).toEqual([])
})

test(`${AI_MUSIC_SLUG} suggests no French article when enough English candidates exist`, () => {
  const article = classicArticles.find((item) => item.slug === AI_MUSIC_SLUG)
  expect(article).toBeDefined()
  const englishCandidates = candidates(article!).filter((item) => item.language === 'en')
  expect(englishCandidates.length).toBeGreaterThanOrEqual(3)
  const items = related(article!)
  expect(items.length).toBe(3)
  expect(items.filter((item) => item.language !== 'en').map((item) => item.id)).toEqual([])
})
