import type { BlogPost } from './posts'

const WHITESPACE_REGEX = /\s+/u
const SCORE_WEIGHTS = { content: 1, summary: 3, tag: 5, title: 10 } as const

export interface SearchResult {
  post: BlogPost
  score: number
}

export const getSearchTerms = (query: string): string[] =>
  query.trim().toLowerCase().split(WHITESPACE_REGEX).filter(Boolean)

export const searchPosts = (posts: BlogPost[], terms: string[]): SearchResult[] =>
  posts
    .map((post) => {
      const title = post.title.toLowerCase()
      const summary = post.summary.toLowerCase()
      const content = post.plainText.toLowerCase()
      const tags = post.tags.map((tag) => tag.toLowerCase())

      let score = 0
      for (const term of terms) {
        score += title.includes(term) ? SCORE_WEIGHTS.title : 0
        score += tags.some((tag) => tag.includes(term)) ? SCORE_WEIGHTS.tag : 0
        score += summary.includes(term) ? SCORE_WEIGHTS.summary : 0
        score += content.includes(term) ? SCORE_WEIGHTS.content : 0
      }

      return { post, score }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
