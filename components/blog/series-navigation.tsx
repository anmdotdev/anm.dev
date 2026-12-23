import Link from 'components/ui/link'
import type { BlogPost } from 'lib/blog/posts'

interface SeriesNavigationProps {
  currentSlug: string
  posts: BlogPost[]
}

const SeriesNavigation = ({ currentSlug, posts }: SeriesNavigationProps) => {
  const currentIndex = posts.findIndex((post) => post.slug === currentSlug)
  if (currentIndex === -1) {
    return null
  }

  const nextPost = currentIndex < posts.length - 1 ? posts[currentIndex + 1] : null
  if (!nextPost) {
    return null
  }

  return (
    <aside
      aria-label="Next in this series"
      className="border-gray-lighter dark:border-dark-border mt-12 border-t pt-8"
    >
      <p className="dark:text-dark-text text-[0.9375rem] leading-[1.75] text-black">
        <span>Next in this series:</span>{' '}
        <Link
          analyticsProperties={{
            destination_path: `/blog/${nextPost.slug}`,
            link_location: 'blog_post',
            link_section: 'series_navigation',
            link_type: 'blog_post',
            post_slug: nextPost.slug,
            post_tags: nextPost.tags.join(','),
          }}
          className="text-link dark:text-dark-link font-medium"
          href={`/blog/${nextPost.slug}`}
          showIcon="never"
        >
          {nextPost.title}
        </Link>{' '}
        {nextPost.summary ? `— ${nextPost.summary}` : null}
      </p>
    </aside>
  )
}

export default SeriesNavigation
