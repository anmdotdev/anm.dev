import Timeline from 'components/journey/timeline'
import JsonLd from 'components/ui/json-ld'
import { createPageMetadata } from 'lib/metadata'
import { EXPERIENCE_YEARS_LABEL } from 'lib/profile'
import { getAbsoluteUrl } from 'lib/site'
import {
  AUTHOR,
  createBreadcrumbSchema,
  createSchema,
  WEBSITE_REFERENCE,
} from 'lib/structured-data'

// Only the "years of experience" label changes between deploys.
export const revalidate = 86_400

const PATH = '/journey'
const DESCRIPTION = `My professional journey — ${EXPERIENCE_YEARS_LABEL} of engineering, from game development to building AI products at a stealth startup.`

export const metadata = createPageMetadata({
  description: DESCRIPTION,
  imageAlt: 'Journey',
  path: PATH,
  socialTitle: 'Journey - Anmol Mahatpurkar',
  title: 'Journey',
})

const journeySchema = createSchema('ProfilePage', {
  '@id': `${getAbsoluteUrl(PATH)}#profile`,
  description: DESCRIPTION,
  inLanguage: 'en-US',
  isPartOf: WEBSITE_REFERENCE,
  mainEntity: {
    ...AUTHOR,
    jobTitle: 'Software Engineer',
    worksFor: { '@type': 'Organization', name: 'Stealth Startup' },
  },
  name: 'Professional Journey - Anmol Mahatpurkar',
  url: getAbsoluteUrl(PATH),
})

const JourneyPage = () => (
  <>
    <Timeline />
    <JsonLd data={journeySchema} />
    <JsonLd data={createBreadcrumbSchema({ name: 'Journey', path: PATH })} />
  </>
)

export default JourneyPage
