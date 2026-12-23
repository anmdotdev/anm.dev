import Link from 'components/ui/link'
import ThemeToggle from 'components/ui/theme-toggle'

const siteName = 'anmdotdev'

const navLinks = [
  { link: '/open-source', shortText: 'OSS', text: 'Open Source' },
  { link: '/journey', shortText: 'Journey', text: 'Journey' },
  { link: '/blog', shortText: 'Blog', text: 'Blog' },
]

const Header = () => (
  <header className="mx-auto flex w-full max-w-lg items-center justify-between py-5 max-sm:px-4">
    <Link
      analyticsProperties={{
        click_area: 'header',
        destination_path: '/',
        link_category: 'brand',
        source_page: 'global',
      }}
      className="dark:text-dark-text shrink-0 text-lg font-semibold text-black"
      href="/"
    >
      {siteName}
    </Link>
    <nav aria-label="Main navigation" className="flex items-center space-x-2 sm:space-x-3">
      {navLinks.map(({ link, text, shortText }, index) => (
        <span className="flex items-center space-x-2 sm:space-x-3" key={link}>
          {index > 0 && (
            <span aria-hidden="true" className="text-gray-light dark:text-dark-text-muted">
              ·
            </span>
          )}
          <Link
            analyticsProperties={{
              click_area: 'header',
              destination_path: link,
              link_category: 'primary_navigation',
              source_page: 'global',
            }}
            className="dark:text-dark-text text-sm whitespace-nowrap text-black hover:underline"
            href={link}
            showIcon="never"
          >
            {shortText === text ? (
              text
            ) : (
              <>
                <span className="sm:hidden">{shortText}</span>
                <span className="hidden sm:inline">{text}</span>
              </>
            )}
          </Link>
        </span>
      ))}
      <span aria-hidden="true" className="text-gray-light dark:text-dark-text-muted">
        ·
      </span>
      <ThemeToggle />
    </nav>
  </header>
)

export default Header
