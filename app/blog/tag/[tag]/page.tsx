import PostListItem from 'components/blog/post-list-item'
import JsonLd from 'components/ui/json-ld'
import Link from 'components/ui/link'
import type { BlogPost } from 'lib/blog/posts'
import { getBlogPosts } from 'lib/blog/posts'
import {
  getAllTags,
  getTagPath,
  getTagSlug,
  MIN_INDEXABLE_TAG_POSTS,
  resolveTag,
} from 'lib/blog/tags'
import { createPageMetadata } from 'lib/metadata'
import { AUTHOR_NAME, getAbsoluteUrl } from 'lib/site'
import {
  AUTHOR,
  createBreadcrumbSchema,
  createSchema,
  WEBSITE_REFERENCE,
} from 'lib/structured-data'
import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'

export const revalidate = 300
export const dynamicParams = true

interface TagPageProps {
  params: Promise<{ tag: string }>
}

const getPostsByTag = (tag: string): BlogPost[] =>
  getBlogPosts().filter((post) => post.tags.includes(tag))

export const generateStaticParams = () => getAllTags().map((tag) => ({ tag: getTagSlug(tag) }))

export const generateMetadata = async ({ params }: TagPageProps): Promise<Metadata> => {
  const { tag: tagParam } = await params
  const tag = resolveTag(decodeURIComponent(tagParam))

  if (!tag) {
    return {}
  }

  return {
    ...createPageMetadata({
      description: `Blog posts about ${tag} by ${AUTHOR_NAME} — frontend engineering, React, TypeScript, and more.`,
      imageAlt: `Articles tagged ${tag}`,
      path: getTagPath(tag),
      title: `Articles tagged "${tag}"`,
    }),
    robots: { follow: true, index: getPostsByTag(tag).length >= MIN_INDEXABLE_TAG_POSTS },
  }
}

const createTagSchema = (tag: string, posts: BlogPost[]) => {
  const url = getAbsoluteUrl(getTagPath(tag))

  return createSchema('CollectionPage', {
    '@id': `${url}#collection`,
    author: AUTHOR,
    description: `Blog posts about ${tag} by ${AUTHOR_NAME}.`,
    inLanguage: 'en-US',
    isPartOf: WEBSITE_REFERENCE,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: posts.map((post, index) => ({
        '@type': 'ListItem',
        item: {
          '@type': 'BlogPosting',
          datePublished: post.dateTime,
          description: post.summary,
          headline: post.title,
          url: getAbsoluteUrl(`/blog/${post.slug}`),
        },
        position: index + 1,
      })),
    },
    name: `Articles tagged "${tag}"`,
    url,
  })
}

const TagPage = async ({ params }: TagPageProps) => {
  const { tag: tagParam } = await params
  const tag = resolveTag(decodeURIComponent(tagParam))

  if (!tag) {
    notFound()
  }

  if (getTagSlug(tag) !== tagParam) {
    permanentRedirect(getTagPath(tag))
  }

  const posts = getPostsByTag(tag)

  return (
    <section className="mx-auto max-w-3xl px-6 pt-8 pb-16">
      <nav aria-label="Breadcrumb" className="text-gray dark:text-dark-text-muted mb-6 text-xs">
        <Link className="dark:hover:text-dark-text hover:text-black" href="/blog" showIcon="never">
          Blog
        </Link>
        <span aria-hidden="true" className="mx-1.5">
          /
        </span>
        <span className="dark:text-dark-text text-black">{tag}</span>
      </nav>

      <h1 className="dark:text-dark-text mb-2 text-2xl font-semibold text-black">Tag: {tag}</h1>
      <p className="text-gray-dark dark:text-dark-text-secondary mb-12 text-sm">
        {posts.length} {posts.length === 1 ? 'article' : 'articles'} tagged with "{tag}"
      </p>
      {posts.length < MIN_INDEXABLE_TAG_POSTS ? (
        <p className="text-gray dark:text-dark-text-muted mb-8 text-xs">
          This topic archive is intentionally kept out of search until it has more published
          articles.
        </p>
      ) : null}

      <div className="divide-gray-lighter dark:divide-dark-border divide-y">
        {posts.map((post) => (
          <PostListItem
            analyticsProperties={{
              current_tag: tag,
              link_location: 'blog_tag_page',
              link_section: 'tag_post_list',
              page_name: `blog:tag:${getTagSlug(tag)}`,
            }}
            headingLevel="h2"
            key={post.slug}
            post={post}
          />
        ))}
      </div>

      <JsonLd data={createTagSchema(tag, posts)} />
      <JsonLd
        data={createBreadcrumbSchema(
          { name: 'Blog', path: '/blog' },
          { name: tag, path: getTagPath(tag) },
        )}
      />
    </section>
  )
}

export default TagPage
