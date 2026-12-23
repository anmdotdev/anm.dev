'use client'

import { captureAnalyticsEvent } from 'lib/analytics/client'
import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { readStorage, writeStorage } from 'lib/browser-storage'
import { THEME_STORAGE_KEY } from 'lib/theme'
import { useEffect, useState } from 'react'

const TRANSITION_MS = 200

/** The "dark" class on <html> is the only source of truth. CSS picks the icon from it. */
const applyTheme = (isDark: boolean): void => {
  const { classList } = document.documentElement
  classList.add('theme-transition')
  classList.toggle('dark', isDark)
  setTimeout(() => classList.remove('theme-transition'), TRANSITION_MS)
}

const ThemeToggle = () => {
  const [announcement, setAnnouncement] = useState('')

  // Follows the system theme until the visitor picks one.
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = ({ matches }: MediaQueryListEvent) => {
      if (!readStorage(THEME_STORAGE_KEY)) {
        applyTheme(matches)
      }
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const toggle = () => {
    const wasDark = document.documentElement.classList.contains('dark')
    const [previousTheme, nextTheme] = wasDark ? ['dark', 'light'] : ['light', 'dark']

    applyTheme(!wasDark)
    writeStorage(THEME_STORAGE_KEY, nextTheme)
    setAnnouncement(wasDark ? 'Light mode enabled' : 'Dark mode enabled')
    captureAnalyticsEvent(ANALYTICS_EVENTS.themeToggled, {
      from_theme: previousTheme,
      theme_source: 'manual_toggle',
      to_theme: nextTheme,
    })
  }

  return (
    <div>
      <button
        aria-label="Toggle dark mode"
        className="hover:bg-gray-lighter dark:text-dark-text dark:hover:bg-dark-border flex h-8 w-8 items-center justify-center rounded-md text-black transition-colors"
        onClick={toggle}
        type="button"
      >
        <svg
          aria-hidden="true"
          className="hidden h-4 w-4 dark:block"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <svg
          aria-hidden="true"
          className="h-4 w-4 dark:hidden"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  )
}

export default ThemeToggle
