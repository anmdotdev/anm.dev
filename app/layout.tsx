import type { Metadata } from 'next'
import { JetBrains_Mono } from 'next/font/google'

import './globals.css'

import PostHogBootstrap from 'components/analytics/posthog-bootstrap'
import Shell from 'components/layout/shell'
import JsonLd from 'components/ui/json-ld'

import defaultMetadata from 'lib/default-metadata'
import { EXPERIENCE_YEARS_LABEL } from 'lib/profile'
import { getAbsoluteUrl, SITE_NAME, SITE_URL } from 'lib/site'
import { AUTHOR, createSchema, PERSON_REFERENCE, WEBSITE_REFERENCE } from 'lib/structured-data'
import { THEME_SCRIPT } from 'lib/theme'

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jetbrains-mono',
})

export const metadata: Metadata = defaultMetadata

interface IRootLayoutProps {
  children: React.ReactNode
}

const personSchema = createSchema('Person', {
  ...AUTHOR,
  image: getAbsoluteUrl('/images/profile.jpeg'),
  jobTitle: 'Staff Software Engineer',
  worksFor: {
    '@type': 'Organization',
    name: 'Stealth Startup',
  },
  sameAs: [
    'https://github.com/anmdotdev',
    'https://x.com/anmdotdev',
    'https://linkedin.com/in/anmolmahatpurkar',
  ],
  knowsAbout: [
    'React',
    'TypeScript',
    'JavaScript',
    'Design Systems',
    'Frontend Architecture',
    'Web Development',
    'AI-Assisted Development',
    'Prompt Engineering',
  ],
})

const websiteSchema = createSchema('WebSite', {
  ...WEBSITE_REFERENCE,
  description: `Staff Software Engineer with ${EXPERIENCE_YEARS_LABEL} of experience building web products, design systems, and frontend architecture with React and TypeScript.`,
  inLanguage: 'en-US',
  author: PERSON_REFERENCE,
  name: SITE_NAME,
  publisher: PERSON_REFERENCE,
  url: SITE_URL,
})

const RootLayout = ({ children }: IRootLayoutProps) => (
  <html className={jetbrainsMono.variable} lang="en" suppressHydrationWarning>
    <head>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static script to prevent theme flash */}
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <meta content="#6a35ff" name="theme-color" />
      <link
        href="/feed.xml"
        rel="alternate"
        title="Anmol Mahatpurkar - Blog"
        type="application/rss+xml"
      />
      <link
        href="/feed.json"
        rel="alternate"
        title="Anmol Mahatpurkar - Blog"
        type="application/feed+json"
      />
      <link href="https://github.com/anmdotdev" rel="me" />
      <link href="https://x.com/anmdotdev" rel="me" />
      <link href="https://linkedin.com/in/anmolmahatpurkar" rel="me" />
      <JsonLd data={personSchema} />
      <JsonLd data={websiteSchema} />
    </head>
    <body>
      <PostHogBootstrap />
      <Shell>{children}</Shell>
    </body>
  </html>
)

export default RootLayout
