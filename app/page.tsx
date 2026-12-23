import Intro from 'components/home/intro'
import OpenSourceProjects from 'components/home/open-source-projects'
import RecentPosts from 'components/home/recent-posts'
import JsonLd from 'components/ui/json-ld'
import { getBlogPosts } from 'lib/blog/posts'
import defaultMetadata from 'lib/default-metadata'
import { SITE_URL } from 'lib/site'
import {
  createBreadcrumbSchema,
  createSchema,
  PERSON_REFERENCE,
  WEBSITE_REFERENCE,
} from 'lib/structured-data'

const RECENT_POST_COUNT = 3

// Title, description and social metadata are inherited from the root layout.
export const revalidate = 300

const { '@context': _context, ...breadcrumb } = createBreadcrumbSchema()

const homeSchema = createSchema('WebPage', {
  '@id': `${SITE_URL}/#webpage`,
  about: PERSON_REFERENCE,
  breadcrumb,
  description: defaultMetadata.description,
  inLanguage: 'en-US',
  isPartOf: WEBSITE_REFERENCE,
  name: 'Anmol Mahatpurkar - Staff Software Engineer',
  url: SITE_URL,
})

const HomePage = () => {
  const recentPosts = getBlogPosts().slice(0, RECENT_POST_COUNT)

  return (
    <>
      <Intro />
      <OpenSourceProjects compactBottomSpacing={recentPosts.length > 0} />
      <RecentPosts posts={recentPosts} />
      <JsonLd data={homeSchema} />
    </>
  )
}

export default HomePage
