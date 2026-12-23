import Link from 'components/ui/link'
import { formatDate } from 'lib/blog/dates'
import type { BlogPost } from 'lib/blog/posts'

interface RelatedPostsProps {
  posts: BlogPost[]
}

const RelatedPosts = ({ posts }: RelatedPostsProps) => (
  <aside
    aria-label="Related posts"
    className="border-gray-lighter dark:border-dark-border mt-12 border-t pt-8 text-left"
  >
    <h2 className="dark:text-dark-text mb-4 text-sm font-semibold text-black">Related Posts</h2>
    <ul className="space-y-3 text-left">
      {posts.map((post) => (
        <li className="text-left" key={post.slug}>
          <Link
            analyticsProperties={{
              destination_path: `/blog/${post.slug}`,
              link_location: 'blog_post',
              link_section: 'related_posts',
              link_type: 'blog_post',
              post_slug: post.slug,
              post_tags: post.tags.join(','),
            }}
            className="!flex !w-full flex-col items-start gap-0.5 text-left text-sm no-underline hover:no-underline"
            href={`/blog/${post.slug}`}
            showIcon="never"
            style={{ alignItems: 'flex-start', textAlign: 'left', width: '100%' }}
          >
            <span className="dark:text-dark-text block w-full font-medium text-black">
              {post.title}
            </span>
            <span className="text-gray dark:text-dark-text-muted block w-full text-xs">
              {formatDate(post.date)} · {post.readingTime}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </aside>
)

export default RelatedPosts
