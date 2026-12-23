import { formatDate } from 'lib/blog/dates'
import { mdxToMarkdown } from 'lib/blog/markdown'
import { getBlogPost, getBlogPosts, SCHEDULED_CONTENT_PREVIEW_ENABLED } from 'lib/blog/posts'
import { getAbsoluteUrl } from 'lib/site'

export const revalidate = 300

interface RawRouteParams {
  params: Promise<{ slug: string }>
}

export const generateStaticParams = () =>
  getBlogPosts({ includeScheduled: SCHEDULED_CONTENT_PREVIEW_ENABLED }).map(({ slug }) => ({
    slug,
  }))

export const GET = async (_request: Request, { params }: RawRouteParams) => {
  const { slug } = await params
  const post = getBlogPost(slug)

  if (!post) {
    return new Response('Not found', { status: 404 })
  }

  const markdown = `# ${post.title}

> By Anmol Mahatpurkar | ${formatDate(post.date)} | ${post.readingTime}
> Tags: ${post.tags.join(', ')}
> Source: ${getAbsoluteUrl(`/blog/${slug}`)}

${post.summary ? `**${post.summary}**\n\n---\n` : ''}
${mdxToMarkdown(post.content)}`

  return new Response(markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      // Also served from /blog/{slug} through content negotiation.
      Vary: 'Accept',
      'X-Robots-Tag': 'noindex',
    },
  })
}
