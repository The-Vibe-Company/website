import { expect, test } from 'bun:test'
import { getContentByType } from './content-source'

// THE-2583: keep enough in-text links to weakly linked pages so Google finds them.
const articles = getContentByType('article')

function countLinking(pattern: RegExp, language?: string) {
  return articles.filter(
    (article) => (!language || article.language === language) && pattern.test(article.body),
  ).length
}

test('at least 3 FR articles link to /fr/portfolio/armada', () => {
  expect(countLinking(/\]\(\/fr\/portfolio\/armada[)#?]/, 'fr')).toBeGreaterThanOrEqual(3)
})

test('at least 3 FR articles link to /fr/portfolio/aeom', () => {
  expect(countLinking(/\]\(\/fr\/portfolio\/aeom[)#?]/, 'fr')).toBeGreaterThanOrEqual(3)
})

test('at least 2 articles link to the agent-ready checker', () => {
  expect(countLinking(/\]\(\/(?:fr|en)\/tools\/agent-ready[)#?]/)).toBeGreaterThanOrEqual(2)
})
