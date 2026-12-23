import Link from 'components/ui/link'
import ThemeToggle from 'components/ui/theme-toggle'

const siteName = 'anmdotdev'

const navLinks = [
  { link: '/projects', text: 'Projects' },
  { link: '/journey', text: 'Journey' },
  { link: '/blog', text: 'Blog' },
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
      {navLinks.map(({ link, text }, index) => (
        <span className="flex items-center space-x-2 sm:space-x-3" key={link}>
          {index > 0 && (
            <span
              aria-hidden="true"
              className="text-gray-light dark:text-dark-text-muted max-[359px]:hidden"
            >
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
            className="dark:text-dark-text text-sm whitespace-nowrap text-black hover:underline max-[359px]:text-xs"
            href={link}
            showIcon="never"
          >
            {text}
          </Link>
        </span>
      ))}
      <span
        aria-hidden="true"
        className="text-gray-light dark:text-dark-text-muted max-[359px]:hidden"
      >
        ·
      </span>
      <ThemeToggle />
    </nav>
  </header>
)

export default Header
