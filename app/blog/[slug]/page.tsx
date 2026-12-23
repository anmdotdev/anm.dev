import ArticleEngagementTracker from 'components/analytics/article-engagement-tracker'
import Comments from 'components/blog/comments'
import PostFooterActions from 'components/blog/post-footer-actions'
import PostHeader from 'components/blog/post-header'
import { ReactionsProvider } from 'components/blog/reactions-provider'
import ReadingProgress from 'components/blog/reading-progress'
import RelatedPosts from 'components/blog/related-posts'
import SeriesNavigation from 'components/blog/series-navigation'
import StickyPostHeader from 'components/blog/sticky-post-header'
import TableOfContents from 'components/blog/table-of-contents'
import JsonLd from 'components/ui/json-ld'
import { extractHeadings } from 'lib/blog/headings'
import {
  getArticleModifiedTime,
  getBlogPost,
  getBlogPosts,
  getPostSeoDescription,
  getPostSocialDescription,
  getRelatedPosts,
  getSeriesPosts,
  SCHEDULED_CONTENT_PREVIEW_ENABLED,
} from 'lib/blog/posts'
import { renderMdx } from 'lib/blog/render-mdx'
import { createPageMetadata } from 'lib/metadata'
import { createArticleSchema, createBreadcrumbSchema } from 'lib/structured-data'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

export const revalidate = 300
export const dynamicParams = true

const MIN_HEADINGS_FOR_TOC = 3
const RELATED_POST_COUNT = 3

interface BlogPostPageProps {
  params: Promise<{ slug: string }>
}

export const generateStaticParams = () =>
  getBlogPosts({ includeScheduled: SCHEDULED_CONTENT_PREVIEW_ENABLED }).map(({ slug }) => ({
    slug,
  }))

export const generateMetadata = async ({ params }: BlogPostPageProps): Promise<Metadata> => {
  const { slug } = await params
  const post = getBlogPost(slug)

  if (!post) {
    return {}
  }

  const metadata = createPageMetadata({
    article: {
      modifiedTime: getArticleModifiedTime(post),
      publishedTime: post.dateTime,
      section: 'Frontend Engineering',
      tags: post.tags,
    },
    description: getPostSeoDescription(post),
    imageAlt: post.title,
    path: `/blog/${slug}`,
    socialDescription: getPostSocialDescription(post),
    title: post.title,
  })

  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: { 'text/markdown': `/api/blog/${slug}/raw` },
    },
    ...(post.scheduled ? { robots: { follow: false, index: false } } : {}),
  }
}

const BlogPostPage = async ({ params }: BlogPostPageProps) => {
  const { slug } = await params
  const post = getBlogPost(slug)

  if (!post) {
    notFound()
  }

  // A scheduled post is only ever seen as a preview, which may link to other scheduled posts.
  const queryOptions = { includeScheduled: post.scheduled }
  const relatedPosts = getRelatedPosts(slug, post.tags, RELATED_POST_COUNT, queryOptions)
  const seriesPosts = post.series ? getSeriesPosts(post.series, queryOptions) : []
  const headings = extractHeadings(post.content)
  const hasTableOfContents = headings.length >= MIN_HEADINGS_FOR_TOC
  const content = await renderMdx(post.content)

  return (
    <>
      <ReadingProgress />
      <ArticleEngagementTracker />
      <ReactionsProvider slug={slug}>
        <div className="border-gray-lighter dark:border-dark-border relative mx-auto mt-4 max-w-5xl border-t px-6 pt-10 pb-16">
          <article
            data-article-date={post.date}
            data-article-reading-time={post.readingTime}
            data-article-slug={slug}
            data-article-tags={post.tags.join(',')}
            data-article-type="blog-post"
            data-article-word-count={post.wordCount}
          >
            <StickyPostHeader slug={slug} title={post.title}>
              <PostHeader post={post} />
            </StickyPostHeader>

            <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_13rem] xl:items-start xl:gap-10">
              <div className="min-w-0">
                {hasTableOfContents ? (
                  <TableOfContents headings={headings} variant="mobile" />
                ) : null}

                <div className="prose">{content}</div>

                {seriesPosts.length > 0 ? (
                  <SeriesNavigation currentSlug={slug} posts={seriesPosts} />
                ) : null}

                <PostFooterActions slug={slug} title={post.title} />
                <Comments slug={slug} />

                {relatedPosts.length > 0 ? <RelatedPosts posts={relatedPosts} /> : null}
              </div>

              {hasTableOfContents ? (
                <TableOfContents headings={headings} variant="desktop" />
              ) : null}
            </div>
          </article>

          <JsonLd data={createArticleSchema(post)} />
          <JsonLd
            data={createBreadcrumbSchema(
              { name: 'Blog', path: '/blog' },
              { name: post.title, path: `/blog/${slug}` },
            )}
          />
        </div>
      </ReactionsProvider>
    </>
  )
}

export default BlogPostPage
