import Chips from 'components/ui/chips'
import GithubStarCount from 'components/ui/github-star-count'
import Icon from 'components/ui/icon'
import Link from 'components/ui/link'
import { classnames } from 'lib/helpers'
import type { Project } from 'lib/projects'
import { getGithubUrl, isOpenSourceProject } from 'lib/projects'
import Image from 'next/image'
import { Suspense } from 'react'

interface ProjectCardProps {
  cardClickable?: boolean
  className?: string
  headingLevel?: 'h2' | 'h3'
  preloadImage?: boolean
  project: Project
  showDemoButton?: boolean
}

const getProjectLinks = (project: Project) => {
  const { name } = project

  if (!isOpenSourceProject(project)) {
    return {
      buttonLabel: 'Visit Site',
      cardLabel: `Open ${name}`,
      cardUrl: project.siteUrl,
      siteUrl: project.siteUrl,
    }
  }

  return {
    buttonLabel: 'See Demo',
    cardLabel: project.demoUrl ? `Open ${name} demo` : `Open ${name} on GitHub`,
    cardUrl: project.demoUrl ?? getGithubUrl(project),
    siteUrl: project.demoUrl,
  }
}

const ProjectCard = ({
  className,
  project,
  headingLevel = 'h3',
  cardClickable = false,
  showDemoButton = false,
  preloadImage = false,
}: ProjectCardProps) => {
  const HeadingTag = headingLevel
  const { description, image, name, tags } = project
  const openSourceProject = isOpenSourceProject(project) ? project : null
  const { buttonLabel, cardLabel, cardUrl, siteUrl } = getProjectLinks(project)
  // The `open_source` analytics names predate this page and are kept so existing reports still match.
  const analyticsProperties = {
    is_demo_link: Boolean(siteUrl),
    link_category: 'open_source_project',
    project_name: name,
    repo_name: openSourceProject?.githubRepoName,
    source_page: 'open_source',
  }

  return (
    <article
      className={classnames(
        'group relative w-full rounded-lg transition-colors',
        cardClickable ? 'hover:bg-gray-lightest/60 dark:hover:bg-dark-surface' : '',
        className,
      )}
    >
      {cardClickable ? (
        <Link
          analyticsProperties={{
            ...analyticsProperties,
            click_area: 'open_source_card',
            destination_path: cardUrl,
          }}
          aria-label={cardLabel}
          className="dark:focus-visible:outline-dark-text absolute inset-0 z-0 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          external
          href={cardUrl}
          showIcon="never"
        >
          <span className="sr-only">{cardLabel}</span>
        </Link>
      ) : null}

      <div
        className={classnames(
          'flex w-full space-x-5 max-md:flex-col max-md:items-center max-md:space-x-0 max-md:space-y-5 max-md:px-6 max-md:text-center',
          cardClickable ? 'pointer-events-none relative z-10' : '',
        )}
      >
        <div className="flex-1">
          <Image
            alt={name}
            fetchPriority={preloadImage ? 'high' : undefined}
            height={250}
            preload={preloadImage}
            sizes="(max-width: 768px) calc(100vw - 3rem), 352px"
            src={image}
            width={400}
          />
        </div>
        <div className="flex-1 py-4">
          <HeadingTag className="dark:text-dark-text mb-3 text-lg font-semibold">{name}</HeadingTag>
          <p className="text-gray-dark dark:text-dark-text-secondary mb-4 text-sm">{description}</p>
          <Chips chips={tags} className="mb-4 text-sm" />
          <div className="pointer-events-auto relative z-20 mt-2 flex flex-wrap gap-3 max-md:justify-center">
            {showDemoButton && siteUrl ? (
              <Link
                analyticsProperties={{
                  ...analyticsProperties,
                  click_area: 'open_source_demo_button',
                  destination_path: siteUrl,
                }}
                className="border-gray-lighter bg-gray-lightest dark:border-dark-border dark:bg-dark-surface dark:text-dark-text-secondary rounded-xs border px-3 py-1 text-xs"
                external
                href={siteUrl}
                showIcon="never"
              >
                <Icon className="dark:text-dark-text mr-2 size-3.5 text-black" name="globe" />
                {buttonLabel}
              </Link>
            ) : null}
            {openSourceProject ? (
              <Suspense fallback={null}>
                <GithubStarCount
                  githubOrgName={openSourceProject.githubOrgName}
                  githubRepoName={openSourceProject.githubRepoName}
                />
              </Suspense>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  )
}

export default ProjectCard
