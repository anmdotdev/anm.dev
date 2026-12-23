import type { StaticImageData } from 'next/image'
import aashayDedhiaImage from 'public/images/aashay-dedhia.png'
import anmdotdevImage from 'public/images/anmdotdev.png'
import cogoToastImage from 'public/images/cogo-toast.png'

export interface IOpenSourceProject {
  demoUrl?: string
  description: string

  githubOrgName: string
  githubRepoName: string
  githubStars?: number
  image: StaticImageData

  name: string
  tags: { label: string; color: string }[]
}

export const OPEN_SOURCE_LAST_UPDATED = '2026-03-18'

export const OPEN_SOURCE_PROJECTS: IOpenSourceProject[] = [
  {
    image: cogoToastImage,
    name: 'CogoToast',
    description: 'A Beautiful, Zero Configuration, Plug and Play Toast Notifications Library',
    demoUrl: 'https://successtar.github.io/cogo-toast/',
    tags: [
      { label: 'NPM Library', color: 'gray' },
      { label: 'React', color: 'gray' },
      { label: 'TypeScript', color: 'gray' },
      { label: 'Rollup', color: 'gray' },
    ],
    githubOrgName: 'Cogoport',
    githubRepoName: 'cogo-toast',
  },
  {
    image: aashayDedhiaImage,
    name: 'Aashay Dedhia - Portfolio Website for a Designer Friend',
    description: 'A portfolio website developed in partnership with a UX UI designer friend.',
    demoUrl: 'https://aashaydedhia.vercel.app/',
    tags: [
      { label: 'React', color: 'gray' },
      { label: 'TypeScript', color: 'gray' },
      { label: 'Next.js', color: 'gray' },
      { label: 'TailwindCSS', color: 'gray' },
    ],
    githubOrgName: 'aashaydedhia01',
    githubRepoName: 'aashaydedhia',
  },
  {
    image: anmdotdevImage,
    name: 'anmdotdev - This Website',
    description:
      'My dev website. Feel free to use it as a template for your dev site. Would love credits on your site, if you do 😃',
    demoUrl: 'https://anm.dev',
    tags: [
      { label: 'React', color: 'gray' },
      { label: 'TypeScript', color: 'gray' },
      { label: 'Next.js', color: 'gray' },
      { label: 'TailwindCSS', color: 'gray' },
    ],
    githubOrgName: 'anmdotdev',
    githubRepoName: 'anmdotdev',
  },
]

const GITHUB_STARS_MAX_AGE_SECONDS = 86_400
const GITHUB_TIMEOUT_MS = 5000

/** Resolves to null when GitHub is unreachable or rate limits us, so the page still renders. */
export const getGithubStars = async (
  githubOrgName: string,
  githubRepoName: string,
): Promise<number | null> => {
  try {
    const response = await fetch(
      `https://api.github.com/repos/${githubOrgName}/${githubRepoName}`,
      {
        next: { revalidate: GITHUB_STARS_MAX_AGE_SECONDS },
        signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      },
    )

    if (!response.ok) {
      return null
    }

    const { stargazers_count: starCount } = (await response.json()) as { stargazers_count?: number }
    return starCount ?? null
  } catch {
    return null
  }
}
