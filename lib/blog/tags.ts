import { getBlogPosts } from './posts'

export const MIN_INDEXABLE_TAG_POSTS = 2

export const getTagSlug = (tag: string): string =>
  tag
    .trim()
    .toLowerCase()
    .replace(/&/gu, ' and ')
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/gu, '')

export const getTagPath = (tag: string): string => `/blog/tag/${getTagSlug(tag)}`

const getTagCounts = (): Map<string, number> => {
  const counts = new Map<string, number>()

  for (const tag of getBlogPosts().flatMap((post) => post.tags)) {
    counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }

  return counts
}

export const getAllTags = (): string[] =>
  [...getTagCounts().keys()].sort((a, b) => a.localeCompare(b))

export const getIndexableTags = (): string[] => {
  const counts = getTagCounts()
  return getAllTags().filter((tag) => (counts.get(tag) ?? 0) >= MIN_INDEXABLE_TAG_POSTS)
}

export const resolveTag = (tagOrSlug: string): string | null => {
  const normalized = tagOrSlug.trim().toLowerCase()

  return (
    getAllTags().find(
      (tag) => tag.toLowerCase() === normalized || getTagSlug(tag) === normalized,
    ) ?? null
  )
}
