import NewsletterSignupCard from 'components/newsletter/signup-card'
import Link from 'components/ui/link'
import { formatDate } from 'lib/blog/dates'
import type { BlogPost } from 'lib/blog/posts'
import { isNewsletterConfigured } from 'lib/newsletter/config'

interface RecentPostsProps {
  posts: BlogPost[]
}

const RecentPosts = ({ posts }: RecentPostsProps) => {
  if (posts.length === 0) {
    return null
  }

  const newsletterEnabled = isNewsletterConfigured()

  return (
    <section className="mx-auto w-full max-w-lg pt-2 pb-12 max-sm:px-6 sm:pb-10">
      <h2 className="dark:text-dark-text mb-6 text-lg font-semibold">My Recent Blogs</h2>

      <div className="space-y-5">
        {posts.map((post) => (
          <article
            className="border-gray-lighter dark:border-dark-border border-b pb-5 last:border-b-0 last:pb-0"
            key={post.slug}
          >
            <Link
              analyticsProperties={{
                click_area: 'home_recent_posts',
                destination_path: `/blog/${post.slug}`,
                link_category: 'blog_post',
                post_slug: post.slug,
                source_page: 'home',
              }}
              className="group !flex flex-col !items-start gap-1 !no-underline hover:!no-underline"
              href={`/blog/${post.slug}`}
              showIcon="never"
            >
              <h3 className="dark:text-dark-text text-base font-semibold text-black group-hover:underline">
                {post.title}
              </h3>
              {post.summary ? (
                <p className="text-gray-dark dark:text-dark-text-secondary text-sm">
                  {post.summary}
                </p>
              ) : null}
              <span className="text-gray dark:text-dark-text-muted text-xs">
                <time dateTime={post.dateTime}>{formatDate(post.date)}</time> · {post.readingTime}
              </span>
            </Link>
          </article>
        ))}
      </div>

      <Link
        analyticsProperties={{
          click_area: 'home_recent_posts',
          destination_path: '/blog',
          link_category: 'section_cta',
          source_page: 'home',
        }}
        className="dark:text-dark-text-secondary dark:hover:text-dark-text mt-6 inline-block text-sm underline hover:text-black"
        href="/blog"
      >
        Read more posts...
      </Link>

      <NewsletterSignupCard
        className="mt-8"
        description="Get an email when the next article goes live."
        enabled={newsletterEnabled}
        source="home-recent-posts"
        title="Follow the blog by email"
      />
    </section>
  )
}

export default RecentPosts
