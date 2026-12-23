'use client'

import Link from 'components/ui/link'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import PostActions from './post-actions'

interface StickyPostHeaderProps {
  children: ReactNode
  slug: string
  title: string
}

const FADE_DISTANCE = 72

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

const getDocumentTop = (element: HTMLElement): number => {
  const rect = element.getBoundingClientRect()
  return rect.top + window.scrollY
}

const StickyOverlayBreadcrumb = ({ title }: { title: string }) => (
  <nav
    aria-label="Breadcrumb"
    className="text-gray dark:text-dark-text-muted flex min-w-0 items-center gap-2 text-xs"
  >
    <Link
      analyticsProperties={{
        destination_path: '/',
        link_location: 'blog_post_overlay',
        link_section: 'breadcrumb',
        link_type: 'internal_navigation',
      }}
      aria-label="Go to homepage"
      className="border-gray-lighter dark:border-dark-border dark:hover:border-dark-text flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border transition-colors hover:border-black"
      href="/"
      showIcon="never"
    >
      <Image alt="" className="opacity-85 dark:invert" height={16} src="/icon.svg" width={16} />
    </Link>
    <Link
      analyticsProperties={{
        destination_path: '/blog',
        link_location: 'blog_post_overlay',
        link_section: 'breadcrumb',
        link_type: 'internal_navigation',
      }}
      className="dark:hover:text-dark-text hover:text-black"
      href="/blog"
      showIcon="never"
    >
      Blogs
    </Link>
    <span aria-hidden="true" className="text-gray-light dark:text-dark-text-muted">
      /
    </span>
    <span className="dark:text-dark-text truncate text-black">{title}</span>
  </nav>
)

const StickyPostHeader = ({ children, slug, title }: StickyPostHeaderProps) => {
  const headerRef = useRef<HTMLDivElement | null>(null)
  const frameRef = useRef<number | null>(null)
  const [headerMetrics, setHeaderMetrics] = useState({
    left: 0,
    start: 0,
    width: 0,
  })
  const [overlayProgress, setOverlayProgress] = useState(0)

  useEffect(() => {
    const header = headerRef.current
    if (!header) {
      return
    }

    const updateMetrics = () => {
      const rect = header.getBoundingClientRect()
      setHeaderMetrics({
        left: rect.left,
        start: getDocumentTop(header),
        width: rect.width,
      })
    }

    updateMetrics()

    const resizeObserver = new ResizeObserver(() => {
      updateMetrics()
    })

    resizeObserver.observe(header)
    window.addEventListener('resize', updateMetrics)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', updateMetrics)
    }
  }, [])

  useEffect(() => {
    const updateOverlayProgress = () => {
      const nextProgress = clamp((window.scrollY - headerMetrics.start) / FADE_DISTANCE, 0, 1)

      setOverlayProgress((current) =>
        Math.abs(current - nextProgress) < 0.01 ? current : nextProgress,
      )
    }

    const scheduleOverlayUpdate = () => {
      if (frameRef.current !== null) {
        return
      }

      frameRef.current = window.requestAnimationFrame(() => {
        frameRef.current = null
        updateOverlayProgress()
      })
    }

    updateOverlayProgress()
    window.addEventListener('scroll', scheduleOverlayUpdate, { passive: true })

    return () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current)
      }

      window.removeEventListener('scroll', scheduleOverlayUpdate)
    }
  }, [headerMetrics.start])

  const overlayVisible = overlayProgress > 0.01 && headerMetrics.width > 0

  return (
    <>
      {overlayVisible ? (
        <div
          className="border-gray-lighter bg-gray-lightest dark:border-dark-border dark:bg-dark-bg fixed top-0 z-30 border-b py-3 shadow-[0_1px_0_0_rgba(0,0,0,0.06)] dark:shadow-[0_1px_0_0_rgba(255,255,255,0.06)]"
          id="blog-post-header"
          inert={overlayProgress < 0.98}
          style={{
            left: `${headerMetrics.left}px`,
            opacity: overlayProgress,
            transform: `translateY(${(1 - overlayProgress) * -12}px)`,
            width: `${headerMetrics.width}px`,
          }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <StickyOverlayBreadcrumb title={title} />
            <PostActions slug={slug} title={title} />
          </div>
        </div>
      ) : null}

      <div className="mb-10" ref={headerRef}>
        {children}
      </div>
    </>
  )
}

export default StickyPostHeader
