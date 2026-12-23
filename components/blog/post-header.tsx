import Link from 'components/ui/link'
import { formatDate } from 'lib/blog/dates'
import type { BlogPost } from 'lib/blog/posts'
import { getTagPath } from 'lib/blog/tags'
import { AUTHOR_NAME } from 'lib/site'

import PostActions from './post-actions'

interface PostHeaderProps {
  post: BlogPost
}

const PostHeader = ({ post }: PostHeaderProps) => {
  const dateLabel = formatDate(post.date)
  const wasUpdated = Boolean(post.lastModified && post.lastModified !== post.date)

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Breadcrumb" className="text-gray dark:text-dark-text-muted text-xs">
          <Link
            analyticsProperties={{
              destination_path: '/blog',
              link_location: 'blog_post',
              link_section: 'breadcrumb',
              link_type: 'internal_navigation',
            }}
            className="dark:hover:text-dark-text hover:text-black"
            href="/blog"
            showIcon="never"
          >
            Blogs
          </Link>
          <span aria-hidden="true" className="mx-1.5">
            /
          </span>
          <span className="dark:text-dark-text text-black">{post.title}</span>
        </nav>
        <PostActions slug={post.slug} title={post.title} />
      </div>

      {post.draft ? (
        <div className="mb-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800/40 dark:bg-amber-900/20 dark:text-amber-400">
          This post is a draft and is only visible in development.
        </div>
      ) : null}
      {post.scheduled ? (
        <div className="mb-6 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:border-blue-800/40 dark:bg-blue-900/20 dark:text-blue-400">
          This post is scheduled for {dateLabel} and is currently visible as a preview.
        </div>
      ) : null}

      <header className="border-gray-lighter dark:border-dark-border border-b pb-8">
        <h1 className="dark:text-dark-text mb-3 text-2xl leading-tight font-semibold text-black">
          {post.title}
        </h1>
        <p className="text-gray-dark dark:text-dark-text-muted text-xs leading-relaxed">
          {wasUpdated ? (
            <>
              <span>Published </span>
              <time dateTime={post.dateTime}>{dateLabel}</time>
              <span aria-hidden="true" className="mx-2">
                ·
              </span>
              <span>Updated </span>
              <time dateTime={post.lastModifiedTime}>
                {formatDate(post.lastModified ?? post.date)}
              </time>
            </>
          ) : (
            <time dateTime={post.dateTime}>{dateLabel}</time>
          )}
          <span aria-hidden="true" className="mx-2">
            ·
          </span>
          <span>{post.readingTime}</span>
          {post.tags.length > 0 ? (
            <>
              <span aria-hidden="true" className="mx-2">
                ·
              </span>
              <span>
                {post.tags.map((tag, index) => (
                  <span key={tag}>
                    <Link
                      analyticsProperties={{
                        destination_path: getTagPath(tag),
                        link_location: 'blog_post',
                        link_section: 'post_tags',
                        link_type: 'blog_tag',
                        post_tag: tag,
                      }}
                      className="dark:hover:text-dark-text hover:text-black"
                      href={getTagPath(tag)}
                      prefetch={false}
                      showIcon="never"
                    >
                      {tag}
                    </Link>
                    {index < post.tags.length - 1 ? ', ' : null}
                  </span>
                ))}
              </span>
            </>
          ) : null}
          <span aria-hidden="true" className="mx-2">
            ·
          </span>
          <span>{AUTHOR_NAME}</span>
        </p>
      </header>
    </>
  )
}

export default PostHeader
