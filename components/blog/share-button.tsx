'use client'

import { captureAnalyticsEvent, getArticleAnalyticsContext } from 'lib/analytics/client'
import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { getAbsoluteUrl } from 'lib/site'
import { useEffect, useRef, useState } from 'react'

interface ShareButtonProps {
  label?: string
  slug: string
  title?: string
  visibleLabel?: 'always' | 'desktop'
}

type ShareFeedbackState = 'copied' | 'idle' | 'shared'

const FEEDBACK_RESET_DELAY_MS = 2000

const ShareButton = ({
  label = 'Share',
  slug,
  title,
  visibleLabel = 'desktop',
}: ShareButtonProps) => {
  const [feedback, setFeedback] = useState<ShareFeedbackState>('idle')
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const postUrl = getAbsoluteUrl(`/blog/${slug}`)

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    },
    [],
  )

  const setTransientFeedback = (nextFeedback: Exclude<ShareFeedbackState, 'idle'>) => {
    setFeedback(nextFeedback)

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = setTimeout(() => {
      setFeedback('idle')
      timeoutRef.current = null
    }, FEEDBACK_RESET_DELAY_MS)
  }

  const getShareAnalyticsProperties = (shareMethod: string, shareOutcome?: string) => ({
    ...getArticleAnalyticsContext(document.querySelector('article')),
    share_label: label,
    share_method: shareMethod,
    share_outcome: shareOutcome,
    visible_label: visibleLabel,
  })

  const copyUrl = async () => {
    await navigator.clipboard.writeText(postUrl)
    captureAnalyticsEvent(
      ANALYTICS_EVENTS.blogShareCompleted,
      getShareAnalyticsProperties('copy_link', 'copied'),
    )
    setTransientFeedback('copied')
  }

  const sharePost = async () => {
    captureAnalyticsEvent(
      ANALYTICS_EVENTS.blogShareRequested,
      getShareAnalyticsProperties(
        typeof navigator.share === 'function' ? 'web_share' : 'copy_link',
      ),
    )

    if (typeof navigator.share !== 'function') {
      await copyUrl()
      return
    }

    try {
      await navigator.share({
        title,
        url: postUrl,
      })
      captureAnalyticsEvent(
        ANALYTICS_EVENTS.blogShareCompleted,
        getShareAnalyticsProperties('web_share', 'shared'),
      )
      setTransientFeedback('shared')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }

      await copyUrl()
    }
  }

  let buttonText = label
  if (feedback === 'copied') {
    buttonText = 'Copied!'
  } else if (feedback === 'shared') {
    buttonText = 'Shared!'
  }

  const labelClassName = visibleLabel === 'always' ? '' : 'sr-only sm:not-sr-only'

  return (
    <button
      className="border-gray-lighter hover:bg-gray-lightest dark:border-dark-border dark:bg-dark-surface dark:text-dark-text dark:hover:bg-dark-surface-hover relative flex items-center gap-1.5 rounded-md border bg-white px-2 py-1.5 text-xs font-medium text-black transition-colors sm:px-3"
      onClick={sharePost}
      type="button"
    >
      {feedback === 'copied' || feedback === 'shared' ? (
        <svg
          aria-hidden="true"
          className="text-success-dark h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          className="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
          />
        </svg>
      )}
      <span aria-live="polite" className={labelClassName}>
        {buttonText}
      </span>
    </button>
  )
}

export default ShareButton
