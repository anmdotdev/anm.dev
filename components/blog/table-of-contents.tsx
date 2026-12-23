'use client'

import { captureAnalyticsEvent, getArticleAnalyticsContext } from 'lib/analytics/client'
import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import type { Heading } from 'lib/blog/headings'
import { useEffect, useState } from 'react'

interface TableOfContentsProps {
  headings: Heading[]
  variant?: 'desktop' | 'mobile'
}

const DESKTOP_TOC_OFFSET = 60
const TOC_SCROLL_OFFSET = 32

const TocLinks = ({
  headings,
  activeId,
  onNavigate,
}: {
  headings: Heading[]
  activeId: string
  onNavigate: (heading: Heading) => void
}) => (
  <ul className="border-gray-lighter dark:border-dark-border space-y-0.5 border-l">
    {headings.map((heading) => {
      const isActive = activeId === heading.id
      return (
        <li key={heading.id}>
          <a
            className={`-ml-px block border-l-2 py-1 text-[12px] leading-snug transition-colors ${
              heading.level === 3 ? 'pl-5' : 'pl-3'
            } ${
              isActive
                ? 'dark:border-dark-text dark:text-dark-text border-black font-medium text-black'
                : 'text-gray dark:text-dark-text-muted dark:hover:text-dark-text border-transparent hover:text-black'
            }`}
            href={`#${heading.id}`}
            onClick={(e) => {
              e.preventDefault()
              onNavigate(heading)
            }}
          >
            {heading.text}
          </a>
        </li>
      )
    })}
  </ul>
)

const TableOfContents = ({ headings, variant = 'mobile' }: TableOfContentsProps) => {
  const [activeId, setActiveId] = useState<string>('')
  const [isOpen, setIsOpen] = useState(false)

  const navigate = (heading: Heading) => {
    const el = document.getElementById(heading.id)
    if (el) {
      const top = window.scrollY + el.getBoundingClientRect().top - TOC_SCROLL_OFFSET
      window.scrollTo({
        top: Math.max(top, 0),
        behavior: 'smooth',
      })
      setActiveId(heading.id)
      setIsOpen(false)
      captureAnalyticsEvent(ANALYTICS_EVENTS.blogTocHeadingSelected, {
        ...getArticleAnalyticsContext(document.querySelector('article')),
        heading_id: heading.id,
        heading_level: heading.level,
        heading_text: heading.text,
        toc_variant: variant,
      })
    }
  }

  // Observe headings for scroll-based highlighting
  useEffect(() => {
    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((element) => element !== null)

    if (elements.length === 0) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries.find((entry) => entry.isIntersecting)
        if (visibleEntry) {
          setActiveId(visibleEntry.target.id)
        }
      },
      {
        rootMargin: '-64px 0px -75% 0px',
        threshold: 0,
      },
    )

    for (const el of elements) {
      observer.observe(el)
    }

    return () => observer.disconnect()
  }, [headings])

  if (variant === 'desktop') {
    return (
      <nav
        aria-label="Table of contents"
        className="hidden self-start overflow-y-auto xl:sticky xl:block"
        style={{
          maxHeight: `calc(100vh - ${DESKTOP_TOC_OFFSET + 24}px)`,
          top: `${DESKTOP_TOC_OFFSET}px`,
        }}
      >
        <h2 className="text-gray-dark dark:text-dark-text-muted mb-3 text-[11px] font-semibold tracking-wider uppercase">
          On this page
        </h2>
        <TocLinks activeId={activeId} headings={headings} onNavigate={navigate} />
      </nav>
    )
  }

  return (
    <div className="border-gray-lighter dark:border-dark-border mb-8 rounded-lg border xl:hidden">
      <button
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
        onClick={() => {
          const nextOpen = !isOpen
          setIsOpen(nextOpen)
          captureAnalyticsEvent(ANALYTICS_EVENTS.blogTocToggled, {
            ...getArticleAnalyticsContext(document.querySelector('article')),
            is_open: nextOpen,
            toc_variant: variant,
          })
        }}
        type="button"
      >
        <span className="text-gray-dark dark:text-dark-text-muted text-[11px] font-semibold tracking-wider uppercase">
          On this page
        </span>
        <svg
          aria-hidden="true"
          className={`text-gray dark:text-dark-text-muted h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {isOpen ? (
        <div className="px-4 pb-3">
          <TocLinks activeId={activeId} headings={headings} onNavigate={navigate} />
        </div>
      ) : null}
    </div>
  )
}

export default TableOfContents
