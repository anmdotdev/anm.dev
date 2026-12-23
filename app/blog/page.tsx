import PostListItem from 'components/blog/post-list-item'
import NewsletterBlogSection from 'components/newsletter/blog-section'
import JsonLd from 'components/ui/json-ld'
import { formatMonthYear } from 'lib/blog/dates'
import type { BlogPost } from 'lib/blog/posts'
import { getArticleModifiedTime, getBlogPosts } from 'lib/blog/posts'
import { createPageMetadata } from 'lib/metadata'
import { isNewsletterConfigured } from 'lib/newsletter/config'
import { getAbsoluteUrl } from 'lib/site'
import {
  AUTHOR,
  createBreadcrumbSchema,
  createSchema,
  PERSON_REFERENCE,
  WEBSITE_REFERENCE,
} from 'lib/structured-data'
import { Suspense } from 'react'

export const revalidate = 300

const DESCRIPTION =
  'Thoughts on frontend engineering, TypeScript, React, developer tools, AI prompts, and building for the web.'

export const metadata = createPageMetadata({
  description: DESCRIPTION,
  imageAlt: 'Blog - frontend engineering, AI, and the web',
  path: '/blog',
  title: 'Blog - Anmol Mahatpurkar (@anmdotdev)',
})

const breadcrumbSchema = createBreadcrumbSchema({ name: 'Blog', path: '/blog' })

const createBlogSchema = (posts: BlogPost[]) => {
  const blogUrl = getAbsoluteUrl('/blog')

  return createSchema('Blog', {
    '@id': `${blogUrl}#blog`,
    author: AUTHOR,
    blogPost: posts.map((post) => ({
      '@id': `${blogUrl}/${post.slug}#article`,
      '@type': 'BlogPosting',
      author: PERSON_REFERENCE,
      dateModified: getArticleModifiedTime(post),
      datePublished: post.dateTime,
      description: post.summary,
      headline: post.title,
      image: `${blogUrl}/${post.slug}/opengraph-image`,
      inLanguage: 'en-US',
      keywords: post.tags,
      url: `${blogUrl}/${post.slug}`,
      wordCount: post.wordCount,
    })),
    description: DESCRIPTION,
    inLanguage: 'en-US',
    isPartOf: WEBSITE_REFERENCE,
    name: 'Blog - Anmol Mahatpurkar',
    url: blogUrl,
  })
}

/** Posts are already sorted by date, and Map preserves insertion order. */
const groupByMonth = (posts: BlogPost[]): Map<string, BlogPost[]> =>
  Map.groupBy(posts, (post) => formatMonthYear(post.date))

const BlogPage = () => {
  const posts = getBlogPosts()

  return (
    <section className="mx-auto max-w-3xl px-6 pt-8 pb-12 md:pb-12">
      <h1 className="dark:text-dark-text mb-2 text-2xl font-semibold text-black">Blog</h1>
      <p className="text-gray-dark dark:text-dark-text-secondary mb-12 text-sm">
        Writing about web dev, developer tools, and building in the modern AI era.
      </p>

      {posts.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <p className="text-gray-dark dark:text-dark-text-secondary text-sm">
            Coming soon. Stay tuned.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {Array.from(groupByMonth(posts), ([label, monthPosts]) => (
            <div key={label}>
              <h2 className="text-gray-dark dark:text-dark-text-muted mb-4 text-xs font-semibold tracking-wider uppercase">
                {label}
              </h2>
              <div className="divide-gray-lighter dark:divide-dark-border divide-y">
                {monthPosts.map((post) => (
                  <PostListItem
                    analyticsProperties={{
                      link_location: 'blog_index',
                      link_section: 'blog_post_list',
                      page_name: 'blog:index',
                    }}
                    headingLevel="h3"
                    key={post.slug}
                    post={post}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-8">
        <Suspense fallback={null}>
          <NewsletterBlogSection enabled={isNewsletterConfigured()} />
        </Suspense>
      </div>
      <JsonLd data={createBlogSchema(posts)} />
      <JsonLd data={breadcrumbSchema} />
    </section>
  )
}

export default BlogPage
