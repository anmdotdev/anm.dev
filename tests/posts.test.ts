import { describe, expect, test } from 'bun:test'

import { formatDate, isPublished, normalizeFrontmatterDate } from 'lib/blog/dates'
import { getBlogPost, getBlogPosts } from 'lib/blog/posts'
import { getAllTags, getTagSlug, resolveTag } from 'lib/blog/tags'

describe('posts', () => {
  test.each(['../distribution/email', '..%2Fsecret', 'UPPER', '', 'a/b', 'nope'])(
    'does not resolve the slug %p',
    (slug) => {
      expect(getBlogPost(slug)).toBeNull()
    },
  )

  test('lists published posts, newest first', () => {
    const posts = getBlogPosts()
    const dates = posts.map(({ date }) => date)

    expect(posts.length).toBeGreaterThan(0)
    expect(dates).toEqual(dates.toSorted().toReversed())
    expect(posts.some(({ scheduled }) => scheduled)).toBe(false)
  })
})

describe('dates', () => {
  test('formats dates the same way in every timezone', () => {
    expect(formatDate('2026-03-01')).toBe('Mar 1, 2026')
    expect(normalizeFrontmatterDate(new Date('2026-03-01T00:00:00Z'))).toBe('2026-03-01')
  })

  test('publishes on the date itself, not before', () => {
    expect(isPublished('2000-01-01')).toBe(true)
    expect(isPublished('2999-01-01')).toBe(false)
  })
})

test('every tag can be found again by its slug', () => {
  for (const tag of getAllTags()) {
    expect(resolveTag(getTagSlug(tag))).toBe(tag)
  }
})
