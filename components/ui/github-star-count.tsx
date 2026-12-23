import Icon from 'components/ui/icon'
import Link from 'components/ui/link'
import { getGithubStars } from 'lib/projects'

interface GithubStarCountProps {
  githubOrgName: string
  githubRepoName: string
}

const GithubStarCount = async ({ githubOrgName, githubRepoName }: GithubStarCountProps) => {
  const githubStars = await getGithubStars(githubOrgName, githubRepoName)

  return (
    <Link
      analyticsProperties={{
        click_area: 'open_source_github_button',
        destination_path: `https://github.com/${githubOrgName}/${githubRepoName}`,
        link_category: 'github_repository',
        repo_name: githubRepoName,
        source_page: 'open_source',
      }}
      className="border-gray-lighter dark:border-dark-border dark:bg-dark-surface rounded-xs border bg-white text-xs"
      external
      href={`https://github.com/${githubOrgName}/${githubRepoName}`}
      showIcon="never"
    >
      <span className="bg-gray-lightest dark:bg-dark-surface dark:group-hover:bg-dark-surface-hover flex items-center space-x-2 p-1 px-2 group-hover:bg-white">
        <Icon className="dark:text-dark-text size-[18px] text-black" name="github" />
        <span className="dark:text-dark-text-secondary">Star on Github</span>
      </span>
      {githubStars ? (
        <span className="border-gray-lighter dark:border-dark-border dark:bg-dark-surface dark:text-dark-text-secondary flex items-center border-l bg-white p-1 px-2">
          {githubStars}
        </span>
      ) : null}
    </Link>
  )
}

export default GithubStarCount
