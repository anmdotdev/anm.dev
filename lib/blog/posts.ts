import fs from 'node:fs'
import path from 'node:path'

import matter from 'gray-matter'
import readingTime from 'reading-time'

import { isPublished, normalizeFrontmatterDate, toDateTime } from './dates'
import { mdxToPlainText } from './markdown'

const BLOG_DIR = path.join(process.cwd(), 'content', 'blog')
const MDX_EXTENSION = '.mdx'
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
const WHITESPACE_REGEX = /\s+/u
const IS_DEV = process.env.NODE_ENV === 'development'

export const SCHEDULED_CONTENT_PREVIEW_ENABLED =
  process.env.ENABLE_SCHEDULED_CONTENT_PREVIEW === 'true'

const SCHEDULED_CONTENT_VISIBLE = IS_DEV || SCHEDULED_CONTENT_PREVIEW_ENABLED

export interface BlogPost {
  content: string
  date: string
  dateTime: string
  draft: boolean
  lastModified?: string
  lastModifiedTime?: string
  newsletterDisabled: boolean
  plainText: string
  readingTime: string
  scheduled: boolean
  seoDescription?: string
  series?: string
  seriesOrder?: number
  seriesTitle?: string
  slug: string
  socialDescription?: string
  summary: string
  tags: string[]
  title: string
  wordCount: number
}

export interface BlogPostQueryOptions {
  includeDrafts?: boolean
  includeScheduled?: boolean
}

type ParsedPost = Omit<BlogPost, 'scheduled'>

interface CachedPost {
  mtimeMs: number
  post: ParsedPost
}

const toOptionalString = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : undefined

const parsePost = (slug: string, raw: string): ParsedPost => {
  const { data, content } = matter(raw)
  const date = normalizeFrontmatterDate(data.date)
  const lastModified = data.lastModified ? normalizeFrontmatterDate(data.lastModified) : undefined
  const plainText = mdxToPlainText(content)

  return {
    content,
    date,
    dateTime: toDateTime(date),
    draft: Boolean(data.draft),
    lastModified,
    lastModifiedTime: lastModified ? toDateTime(lastModified) : undefined,
    newsletterDisabled: Boolean(data.newsletterDisabled),
    plainText,
    readingTime: readingTime(plainText).text,
    seoDescription: toOptionalString(data.seoDescription),
    series: toOptionalString(data.series),
    seriesOrder: typeof data.seriesOrder === 'number' ? data.seriesOrder : undefined,
    seriesTitle: toOptionalString(data.seriesTitle),
    slug,
    socialDescription: toOptionalString(data.socialDescription),
    summary: toOptionalString(data.summary) ?? '',
    tags: Array.isArray(data.tags)
      ? data.tags.filter((tag): tag is string => typeof tag === 'string')
      : [],
    title: toOptionalString(data.title) ?? slug,
    wordCount: plainText.split(WHITESPACE_REGEX).filter(Boolean).length,
  }
}

// Parsing is keyed on mtime, so edits still show up immediately in development.
const postCache = new Map<string, CachedPost>()

const readPost = (slug: string): BlogPost | null => {
  // Slugs arrive from the URL. Anything else (such as "../") must never reach the filesystem.
  if (!SLUG_REGEX.test(slug)) {
    return null
  }

  const filePath = path.join(BLOG_DIR, `${slug}${MDX_EXTENSION}`)
  const stats = fs.statSync(filePath, { throwIfNoEntry: false })
  if (!stats) {
    return null
  }

  let cached = postCache.get(slug)
  if (cached?.mtimeMs !== stats.mtimeMs) {
    cached = { mtimeMs: stats.mtimeMs, post: parsePost(slug, fs.readFileSync(filePath, 'utf-8')) }
    postCache.set(slug, cached)
  }

  // `scheduled` depends on today's date, so it is derived on every read and never cached.
  return { ...cached.post, scheduled: !(cached.post.draft || isPublished(cached.post.date)) }
}

const getSlugs = (): string[] => {
  if (!fs.existsSync(BLOG_DIR)) {
    return []
  }

  return fs
    .readdirSync(BLOG_DIR)
    .filter((file) => file.endsWith(MDX_EXTENSION))
    .map((file) => file.slice(0, -MDX_EXTENSION.length))
}

const shouldIncludePost = (
  post: Pick<BlogPost, 'draft' | 'scheduled'>,
  { includeDrafts = IS_DEV, includeScheduled = IS_DEV }: BlogPostQueryOptions = {},
): boolean => {
  if (post.draft) {
    return includeDrafts
  }

  return post.scheduled ? includeScheduled : true
}

export const getBlogPosts = (options?: BlogPostQueryOptions): BlogPost[] =>
  getSlugs()
    .map(readPost)
    .filter((post): post is BlogPost => post !== null && shouldIncludePost(post, options))
    .sort((a, b) => b.date.localeCompare(a.date))

export const getBlogPost = (slug: string, options?: BlogPostQueryOptions): BlogPost | null => {
  const post = readPost(slug)
  const isVisible =
    post !== null &&
    shouldIncludePost(post, {
      includeDrafts: IS_DEV,
      includeScheduled: SCHEDULED_CONTENT_VISIBLE,
      ...options,
    })

  return isVisible ? post : null
}

export const getSeriesPosts = (series: string, options?: BlogPostQueryOptions): BlogPost[] =>
  getBlogPosts(options)
    .filter((post) => post.series === series)
    .sort((a, b) => {
      // Explicitly ordered posts come first, then everything else by date.
      const orderDifference =
        (a.seriesOrder ?? Number.MAX_SAFE_INTEGER) - (b.seriesOrder ?? Number.MAX_SAFE_INTEGER)
      const isExplicitlyOrdered = a.seriesOrder !== undefined || b.seriesOrder !== undefined

      return isExplicitlyOrdered ? orderDifference : a.date.localeCompare(b.date)
    })

export const getRelatedPosts = (
  currentSlug: string,
  currentTags: string[],
  limit = 3,
  options?: BlogPostQueryOptions,
): BlogPost[] =>
  getBlogPosts(options)
    .filter((post) => post.slug !== currentSlug)
    .map((post) => ({
      post,
      score: post.tags.filter((tag) => currentTags.includes(tag)).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ post }) => post)

export const getPostSeoDescription = (
  post: Pick<BlogPost, 'seoDescription' | 'summary' | 'title'>,
): string =>
  post.seoDescription || post.summary || `${post.title} - A blog post by Anmol Mahatpurkar`

export const getPostSocialDescription = (
  post: Pick<BlogPost, 'seoDescription' | 'socialDescription' | 'summary' | 'title'>,
): string => post.socialDescription || getPostSeoDescription(post)

export const getArticleModifiedTime = (
  post: Pick<BlogPost, 'dateTime' | 'lastModifiedTime'>,
): string => post.lastModifiedTime ?? post.dateTime
