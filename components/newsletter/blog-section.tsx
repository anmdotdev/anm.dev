'use client'

import { captureAnalyticsEvent } from 'lib/analytics/client'
import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

import NewsletterSignupCard from './signup-card'

interface NewsletterBlogSectionProps {
  enabled: boolean
}

const STATUS_COPY = {
  confirmed: {
    title: 'Subscription confirmed',
    message: 'Future posts will now land in your inbox.',
  },
  'already-confirmed': {
    title: 'Subscription already active',
    message: 'You are already subscribed and will keep receiving new post updates.',
  },
  'invalid-token': {
    title: 'Unable to confirm subscription',
    message: 'That confirmation link is invalid or has expired. Try subscribing again below.',
  },
  'confirm-error': {
    title: 'Unable to confirm subscription',
    message: 'Please try that confirmation link again, or subscribe again below.',
  },
} as const

const SUCCESS_STATES = new Set(['confirmed', 'already-confirmed'])

const SuccessIcon = () => (
  <span
    aria-hidden="true"
    className="border-success/30 text-success-darker inline-flex size-8 items-center justify-center rounded-full border bg-white"
  >
    <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 16 16">
      <path
        d="M4 8.2 6.5 10.7 12 5.3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  </span>
)

const NewsletterBlogSection = ({ enabled }: NewsletterBlogSectionProps) => {
  const searchParams = useSearchParams()
  const status = searchParams.get('newsletter')
  const statusCopy = status ? STATUS_COPY[status as keyof typeof STATUS_COPY] : null

  useEffect(() => {
    if (!(status && statusCopy)) {
      return
    }

    captureAnalyticsEvent(ANALYTICS_EVENTS.blogNewsletterStatusViewed, {
      newsletter_status: status,
      newsletter_status_type: SUCCESS_STATES.has(status) ? 'success' : 'error',
      page_category: 'blog',
      page_name: 'blog:index',
    })
  }, [status, statusCopy])

  if (status && statusCopy && SUCCESS_STATES.has(status)) {
    return (
      <section
        className="border-success/40 bg-success/10 rounded-2xl border p-5 shadow-sm sm:p-8"
        id="newsletter"
      >
        <div className="text-success-darker dark:text-success-light mb-3 flex items-center gap-3 text-[11px] font-semibold tracking-[0.16em] uppercase">
          <SuccessIcon />
          <span>Subscription Confirmed</span>
        </div>
        <h2 className="dark:text-dark-text text-2xl font-semibold text-black">
          {statusCopy.title}
        </h2>
        <p className="text-gray-dark dark:text-dark-text-secondary mt-2 text-base">
          {statusCopy.message}
        </p>
      </section>
    )
  }

  return (
    <div className="space-y-4" id="newsletter">
      {statusCopy ? (
        <div className="border-gray-lighter dark:border-dark-border dark:bg-dark-surface dark:text-dark-text rounded-xl border bg-white px-4 py-3 text-sm text-black">
          {statusCopy.message}
        </div>
      ) : null}
      <NewsletterSignupCard
        description="One short email when a new post goes live."
        enabled={enabled}
        source="blog-index"
        title="Get new posts by email"
      />
    </div>
  )
}

export default NewsletterBlogSection
