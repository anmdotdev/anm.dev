import OpenSourceProject from 'components/open-source/open-source-project'
import JsonLd from 'components/ui/json-ld'
import { createPageMetadata } from 'lib/metadata'
import type { IOpenSourceProject } from 'lib/projects'
import { OPEN_SOURCE_PROJECTS } from 'lib/projects'
import { AUTHOR_NAME, getAbsoluteUrl } from 'lib/site'
import {
  AUTHOR,
  createBreadcrumbSchema,
  createSchema,
  WEBSITE_REFERENCE,
} from 'lib/structured-data'

// Only the GitHub star counts change between deploys.
export const revalidate = 86_400

const PATH = '/open-source'
const DESCRIPTION =
  'Open source projects by Anmol Mahatpurkar — React libraries, developer tools, and more.'
const PROGRAMMING_LANGUAGES = new Set(['JavaScript', 'TypeScript', 'HTML', 'CSS'])

export const metadata = createPageMetadata({
  description: DESCRIPTION,
  imageAlt: 'Open source projects',
  path: PATH,
  socialTitle: 'Open Source Projects - Anmol Mahatpurkar',
  title: 'Open Source Projects',
})

const createProjectSchema = (project: IOpenSourceProject) => {
  const labels = project.tags.map(({ label }) => label)
  const programmingLanguage = labels.filter((label) => PROGRAMMING_LANGUAGES.has(label))

  return {
    '@type': 'SoftwareSourceCode',
    author: { '@type': 'Person', name: AUTHOR_NAME },
    codeRepository: `https://github.com/${project.githubOrgName}/${project.githubRepoName}`,
    description: project.description,
    keywords: labels.join(', '),
    name: project.name,
    ...(programmingLanguage.length > 0 ? { programmingLanguage } : {}),
  }
}

const projectsSchema = createSchema('CollectionPage', {
  '@id': `${getAbsoluteUrl(PATH)}#collection`,
  author: AUTHOR,
  description: DESCRIPTION,
  inLanguage: 'en-US',
  isPartOf: WEBSITE_REFERENCE,
  mainEntity: {
    '@type': 'ItemList',
    itemListElement: OPEN_SOURCE_PROJECTS.map((project, index) => ({
      '@type': 'ListItem',
      item: createProjectSchema(project),
      position: index + 1,
    })),
  },
  name: 'Open Source Projects by Anmol Mahatpurkar',
  url: getAbsoluteUrl(PATH),
})

const OpenSourcePage = () => (
  <section className="mx-auto w-full max-w-3xl pt-4 pb-16">
    <h1 className="dark:text-dark-text mx-auto mb-2 w-full max-w-lg text-center text-lg font-semibold">
      My Open Source Projects
    </h1>
    <p className="text-gray-dark dark:text-dark-text-secondary mx-auto mb-8 max-w-2xl px-6 text-center text-sm leading-relaxed">
      A collection of React libraries, developer tools, and frontend experiments I have built in
      public. Each project reflects the kind of product engineering, design systems work, and
      tooling I care about.
    </p>

    {OPEN_SOURCE_PROJECTS.map((project) => (
      <OpenSourceProject
        key={project.name}
        {...project}
        cardClickable
        className="border-gray-lighter dark:border-dark-border border-b py-6 last:border-b-0"
        headingLevel="h2"
        preloadImage={project.name === OPEN_SOURCE_PROJECTS[0]?.name}
        showDemoButton
      />
    ))}

    <JsonLd data={projectsSchema} />
    <JsonLd data={createBreadcrumbSchema({ name: 'Open Source', path: PATH })} />
  </section>
)

export default OpenSourcePage
