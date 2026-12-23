import ProjectCard from 'components/projects/project-card'
import JsonLd from 'components/ui/json-ld'
import { createPageMetadata } from 'lib/metadata'
import type { Project } from 'lib/projects'
import { getGithubUrl, isOpenSourceProject, PROJECTS } from 'lib/projects'
import { AUTHOR_NAME, getAbsoluteUrl } from 'lib/site'
import {
  AUTHOR,
  createBreadcrumbSchema,
  createSchema,
  WEBSITE_REFERENCE,
} from 'lib/structured-data'

// Only the GitHub star counts change between deploys.
export const revalidate = 86_400

const PATH = '/projects'
const DESCRIPTION =
  'Projects by Anmol Mahatpurkar — Sketchlands, open source React libraries, developer tools, and more.'
const PROGRAMMING_LANGUAGES = new Set(['JavaScript', 'TypeScript', 'HTML', 'CSS'])

export const metadata = createPageMetadata({
  description: DESCRIPTION,
  imageAlt: 'Projects',
  path: PATH,
  socialTitle: 'Projects - Anmol Mahatpurkar',
  title: 'Projects',
})

const createProjectSchema = (project: Project) => {
  const labels = project.tags.map(({ label }) => label)
  const details = {
    author: { '@type': 'Person', name: AUTHOR_NAME },
    description: project.description,
    keywords: labels.join(', '),
    name: project.name,
  }

  if (!isOpenSourceProject(project)) {
    return { '@type': 'CreativeWork', ...details, url: project.siteUrl }
  }

  const programmingLanguage = labels.filter((label) => PROGRAMMING_LANGUAGES.has(label))

  return {
    '@type': 'SoftwareSourceCode',
    ...details,
    codeRepository: getGithubUrl(project),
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
    itemListElement: PROJECTS.map((project, index) => ({
      '@type': 'ListItem',
      item: createProjectSchema(project),
      position: index + 1,
    })),
  },
  name: 'Projects by Anmol Mahatpurkar',
  url: getAbsoluteUrl(PATH),
})

const ProjectsPage = () => (
  <section className="mx-auto w-full max-w-3xl pt-4 pb-16">
    <h1 className="dark:text-dark-text mx-auto mb-2 w-full max-w-lg text-center text-lg font-semibold">
      My Projects
    </h1>
    <p className="text-gray-dark dark:text-dark-text-secondary mx-auto mb-8 max-w-2xl px-6 text-center text-sm leading-relaxed">
      A collection of products, React libraries, developer tools, and frontend experiments I have
      built. Each project reflects the kind of product engineering, design systems work, and tooling
      I care about.
    </p>

    {PROJECTS.map((project) => (
      <ProjectCard
        cardClickable
        className="border-gray-lighter dark:border-dark-border border-b py-6 last:border-b-0"
        headingLevel="h2"
        key={project.name}
        preloadImage={project.name === PROJECTS[0]?.name}
        project={project}
        showDemoButton
      />
    ))}

    <JsonLd data={projectsSchema} />
    <JsonLd data={createBreadcrumbSchema({ name: 'Projects', path: PATH })} />
  </section>
)

export default ProjectsPage
