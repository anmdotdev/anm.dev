import type { IconName } from 'components/ui/icon'
import Icon from 'components/ui/icon'
import Link from 'components/ui/link'

interface FooterLink {
  icon: IconName
  link: string
  text: string
}

const links: FooterLink[] = [
  {
    icon: 'github',
    link: 'https://github.com/anmdotdev',
    text: 'Github',
  },
  {
    icon: 'x',
    link: 'https://x.com/anmdotdev',
    text: 'X (Twitter)',
  },
  {
    icon: 'linkedin',
    link: 'https://linkedin.com/in/anmolmahatpurkar',
    text: 'LinkedIn',
  },
  {
    icon: 'resume',
    link: '/resume-anmol-mahatpurkar.pdf',
    text: 'Resume',
  },
  {
    icon: 'email',
    link: 'mailto:hey@anm.dev',
    text: 'hey@anm.dev',
  },
  {
    icon: 'email',
    link: '/blog#newsletter',
    text: 'Blog Newsletter',
  },
]

const MAX_LINKS_PER_ROW = 2
const socialLinkRows = links.reduce<FooterLink[][]>((rows, link, index) => {
  const rowIndex = Math.floor(index / MAX_LINKS_PER_ROW)

  if (!rows[rowIndex]) {
    rows[rowIndex] = []
  }

  rows[rowIndex].push(link)
  return rows
}, [])

const Footer = () => (
  <footer className="border-gray-lighter dark:border-dark-border dark:bg-dark-surface w-full border-t bg-white max-md:text-center">
    <div className="mx-auto flex max-w-3xl space-x-8 pt-12 pb-16 max-sm:flex-col max-sm:space-y-6 max-sm:space-x-0 max-sm:px-6 md:px-6">
      <div className="flex-1">
        <h2 className="dark:text-dark-text mb-4 text-lg font-semibold">About</h2>
        <p className="text-gray-dark dark:text-dark-text-secondary text-sm">
          {`Welcome to my personal website! I'm Anmol Mahatpurkar, a staff software engineer from India 🇮🇳 currently building AI products at a stealth startup, and I love JavaScript and React.`}
        </p>
      </div>
      <div className="flex-1">
        <h2 className="dark:text-dark-text mb-4 text-lg font-semibold">Social</h2>
        <nav aria-label="Social links">
          <div className="space-y-2">
            {socialLinkRows.map((row) => (
              <ul
                className="flex flex-wrap gap-x-4 gap-y-2 p-0 max-md:justify-center"
                key={row.map(({ link }) => link).join('|')}
              >
                {row.map(({ icon, link, text }) => (
                  <li key={link}>
                    <Link
                      analyticsProperties={{
                        click_area: 'footer',
                        destination_path: link,
                        link_category: link.startsWith('mailto:') ? 'email' : 'social_or_resource',
                        link_label: text,
                        source_page: 'global',
                      }}
                      className="text-gray-dark dark:text-dark-text-secondary text-sm whitespace-nowrap"
                      external={link.startsWith('http') || link.startsWith('mailto:')}
                      href={link}
                      showIcon="never"
                    >
                      <Icon
                        className="dark:text-dark-text mr-2.5 size-4 shrink-0 text-black"
                        name={icon}
                      />
                      <span>{text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </nav>
      </div>
    </div>
  </footer>
)

export default Footer
