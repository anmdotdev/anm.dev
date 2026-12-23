import type { AnalyticsProperties } from 'components/ui/link'
import Link from 'components/ui/link'
import { formatDate } from 'lib/blog/dates'
import type { BlogPost } from 'lib/blog/posts'

const BADGE_CLASS_NAME =
  'shrink-0 rounded px-1.5 py-0.5 font-medium text-[10px] uppercase leading-none'

interface PostListItemProps {
  analyticsProperties: AnalyticsProperties
  headingLevel: 'h2' | 'h3'
  post: BlogPost
}

const PostListItem = ({ analyticsProperties, headingLevel, post }: PostListItemProps) => {
  const HeadingTag = headingLevel

  return (
    <article>
      <Link
        analyticsProperties={{
          destination_path: `/blog/${post.slug}`,
          link_type: 'blog_post',
          page_category: 'blog',
          post_slug: post.slug,
          post_tags: post.tags.join(','),
          ...analyticsProperties,
        }}
        className="group/post !flex flex-col !items-start gap-1 py-4 !no-underline"
        href={`/blog/${post.slug}`}
        showIcon="never"
      >
        <HeadingTag className="dark:text-dark-text flex items-center gap-2 text-sm font-medium text-black group-hover/post:underline">
          {post.title}
          {post.draft ? (
            <span
              className={`${BADGE_CLASS_NAME} bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400`}
            >
              Draft
            </span>
          ) : null}
          {post.scheduled ? (
            <span
              className={`${BADGE_CLASS_NAME} bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400`}
            >
              Scheduled
            </span>
          ) : null}
        </HeadingTag>
        {post.summary ? (
          <span className="text-gray-dark dark:text-dark-text-secondary line-clamp-2 text-xs">
            {post.summary}
          </span>
        ) : null}
        <span className="text-gray dark:text-dark-text-muted text-xs tabular-nums">
          <time dateTime={post.dateTime}>{formatDate(post.date)}</time> · {post.readingTime}
        </span>
      </Link>
    </article>
  )
}

export default PostListItem
