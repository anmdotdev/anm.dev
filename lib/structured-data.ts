import type { BlogPost } from './blog/posts'
import { getArticleModifiedTime, getPostSeoDescription } from './blog/posts'
import { AUTHOR_NAME, getAbsoluteUrl, SITE_URL } from './site'

const SCHEMA_CONTEXT = 'https://schema.org'

export type JsonLdObject = Record<string, unknown>

/** References to the full Person and WebSite nodes emitted once by the root layout. */
export const PERSON_REFERENCE = { '@id': `${SITE_URL}/#person`, '@type': 'Person' } as const
export const WEBSITE_REFERENCE = { '@id': `${SITE_URL}/#website`, '@type': 'WebSite' } as const

export const AUTHOR = { ...PERSON_REFERENCE, name: AUTHOR_NAME, url: SITE_URL } as const

export const createSchema = (type: string, properties: JsonLdObject): JsonLdObject => ({
  '@context': SCHEMA_CONTEXT,
  '@type': type,
  ...properties,
})

interface Breadcrumb {
  name: string
  path: string
}

/** The home page is always the first crumb. */
export const createBreadcrumbSchema = (...crumbs: Breadcrumb[]): JsonLdObject =>
  createSchema('BreadcrumbList', {
    itemListElement: [{ name: 'Home', path: '' }, ...crumbs].map(({ name, path }, index) => ({
      '@type': 'ListItem',
      item: path ? getAbsoluteUrl(path) : SITE_URL,
      name,
      position: index + 1,
    })),
  })

export const createArticleSchema = (post: BlogPost): JsonLdObject => {
  const url = getAbsoluteUrl(`/blog/${post.slug}`)
  const image = `${url}/opengraph-image`
  const series = post.series
    ? [
        {
          '@id': `${getAbsoluteUrl('/blog')}#series-${post.series}`,
          '@type': 'CreativeWorkSeries',
          name: post.seriesTitle || post.series,
          url: getAbsoluteUrl('/blog'),
        },
      ]
    : []

  return createSchema('BlogPosting', {
    '@id': `${url}#article`,
    articleSection: 'Frontend Engineering',
    author: AUTHOR,
    dateCreated: post.dateTime,
    dateModified: getArticleModifiedTime(post),
    datePublished: post.dateTime,
    description: getPostSeoDescription(post),
    headline: post.title,
    image,
    inLanguage: 'en-US',
    isPartOf: [WEBSITE_REFERENCE, ...series],
    keywords: post.tags,
    mainEntityOfPage: { '@id': url, '@type': 'WebPage' },
    ...(post.seriesOrder === undefined ? {} : { position: post.seriesOrder }),
    publisher: AUTHOR,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['article h1', 'article header', '.prose'],
    },
    thumbnailUrl: image,
    url,
    wordCount: post.wordCount,
  })
}
