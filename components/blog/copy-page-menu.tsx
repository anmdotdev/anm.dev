'use client'

import { captureAnalyticsEvent, getArticleAnalyticsContext } from 'lib/analytics/client'
import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'

const COPIED_RESET_DELAY_MS = 2000

const loadPanel = () => import('./copy-page-menu-panel')
const CopyPageMenuPanel = lazy(loadPanel)

interface CopyPageMenuProps {
  slug: string
  title: string
}

const CopyPageMenu = ({ slug, title }: CopyPageMenuProps) => {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) {
      return
    }

    const handleMouseDown = ({ target }: MouseEvent) => {
      if (target instanceof Node && !menuRef.current?.contains(target)) {
        close()
      }
    }
    const handleKeyDown = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') {
        close()
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [close, open])

  const showCopied = () => {
    setCopied(true)
    setTimeout(() => setCopied(false), COPIED_RESET_DELAY_MS)
  }

  const captureCopyAction = (
    action: string,
    format: string,
    properties?: Record<string, boolean>,
  ) =>
    captureAnalyticsEvent(ANALYTICS_EVENTS.blogCopyAction, {
      ...getArticleAnalyticsContext(document.querySelector('article')),
      copy_action: action,
      copy_format: format,
      ...properties,
    })

  const copyPageText = async () => {
    const article = document.querySelector('article')
    if (!article) {
      return
    }

    try {
      // biome-ignore lint/performance/useDomNodeTextContent: keeps line breaks and skips hidden text
      await navigator.clipboard.writeText(article.innerText)
      captureCopyAction('copy_page_text', 'plain_text')
      showCopied()
    } catch {
      // Clipboard access was denied, so there is nothing to confirm.
    }
    close()
  }

  const toggle = () => {
    captureCopyAction('toggle_menu', 'menu', { is_open: !open })
    setOpen(!open)
  }

  return (
    <div className="relative" ref={menuRef}>
      <div className="border-gray-lighter dark:border-dark-border dark:bg-dark-surface flex items-center overflow-hidden rounded-md border bg-white">
        <button
          className="border-gray-lighter hover:bg-gray-lightest dark:border-dark-border dark:text-dark-text dark:hover:bg-dark-surface-hover relative flex items-center gap-1.5 border-r px-3 py-1.5 text-xs font-medium text-black transition-colors"
          onClick={copyPageText}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
            />
          </svg>
          <span aria-live="polite" className="sr-only sm:not-sr-only">
            {copied ? 'Copied!' : 'Copy page'}
          </span>
        </button>
        <button
          aria-expanded={open}
          aria-label="More copy options"
          className="text-gray-dark hover:bg-gray-lightest dark:text-dark-text-muted dark:hover:bg-dark-surface-hover px-2 py-1.5 transition-colors"
          onClick={toggle}
          onFocus={loadPanel}
          onPointerEnter={loadPanel}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
          </svg>
        </button>
      </div>

      {open ? (
        <Suspense fallback={null}>
          <CopyPageMenuPanel onClose={close} onCopied={showCopied} slug={slug} title={title} />
        </Suspense>
      ) : null}
    </div>
  )
}

export default CopyPageMenu
