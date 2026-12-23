'use client'

import { captureAnalyticsEvent, getArticleAnalyticsContext } from 'lib/analytics/client'
import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { formatCompactCount } from 'lib/helpers'
import { useRef, useState } from 'react'
import type { ReactionType } from './reactions-provider'
import { useReactions } from './reactions-provider'

const ThumbsUpIcon = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M5 9v12H1V9zm4 12a2 2 0 0 1-2-2V9c0-.55.22-1.05.59-1.41L14.17 1l1.06 1.06c.27.27.44.64.44 1.05l-.03.32L14.69 8H21a2 2 0 0 1 2 2v2c0 .26-.05.5-.14.73l-3.02 7.05C19.54 20.5 18.83 21 18 21zm0-2h9.03L21 12v-2h-8.79l1.13-5.32L9 9.03z" />
  </svg>
)

const ThumbsDownIcon = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M19 15V3h4v12zM15 3a2 2 0 0 1 2 2v10c0 .55-.22 1.05-.59 1.41L9.83 23l-1.06-1.06c-.27-.27-.44-.64-.44-1.06l.03-.31l.95-4.57H3a2 2 0 0 1-2-2v-2c0-.26.05-.5.14-.73l3.02-7.05C4.46 3.5 5.17 3 6 3zm0 2H5.97L3 12v2h8.78l-1.13 5.32L15 14.97z" />
  </svg>
)

const EyeIcon = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
    <path
      d="M2 12s3.6-6 10-6s10 6 10 6s-3.6 6-10 6S2 12 2 12Z"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    />
    <circle cx="12" cy="12" fill="currentColor" r="3" />
  </svg>
)

const Reactions = () => {
  const { likes, dislikes, userDisliked, views, react } = useReactions()
  const [particleIds, setParticleIds] = useState<number[]>([])
  const nextParticleId = useRef(0)

  const spawnParticle = () => {
    const id = nextParticleId.current
    nextParticleId.current += 1
    setParticleIds((ids) => [...ids, id])
  }

  const removeParticle = (id: number) =>
    setParticleIds((ids) => ids.filter((other) => other !== id))

  const handleClick = (type: ReactionType) => {
    react(type)
    captureAnalyticsEvent(ANALYTICS_EVENTS.blogReactionClicked, {
      ...getArticleAnalyticsContext(document.querySelector('article')),
      reaction_state: type === 'dislike' && userDisliked ? 'removed' : 'applied',
      reaction_type: type,
    })
    if (type === 'like') {
      spawnParticle()
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <div
        className="border-gray-lighter dark:border-dark-border dark:bg-dark-surface flex items-center gap-1.5 rounded-md border bg-white px-2 py-1.5 text-xs"
        role="status"
      >
        <EyeIcon className="text-gray-dark dark:text-dark-text-muted h-3.5 w-3.5" />
        <span aria-live="polite" className="text-gray-dark dark:text-dark-text-muted">
          {formatCompactCount(views)}
          <span className="sr-only">{views === 1 ? ' view' : ' views'}</span>
        </span>
      </div>

      <div className="relative">
        <button
          className="border-gray-lighter hover:bg-gray-lightest dark:border-dark-border dark:bg-dark-surface dark:hover:bg-dark-surface-hover flex items-center gap-1.5 rounded-md border bg-white px-2 py-1.5 text-xs transition-colors active:scale-95"
          onClick={() => handleClick('like')}
          type="button"
        >
          <ThumbsUpIcon className="dark:text-dark-text h-3.5 w-3.5 text-black" />
          <span className="sr-only">Like this post</span>
          <span aria-live="polite" className="text-success-darker dark:text-success-light">
            {formatCompactCount(likes)}
          </span>
        </button>
        {particleIds.map((id) => (
          <span
            aria-hidden="true"
            className="text-success-dark dark:text-success-light pointer-events-none absolute left-1/2 -translate-x-1/2 animate-[float-up_0.7s_ease-out_forwards] text-xs font-medium"
            key={id}
            onAnimationEnd={() => removeParticle(id)}
            style={{ bottom: '100%' }}
          >
            +1
          </span>
        ))}
      </div>

      <button
        aria-pressed={userDisliked}
        className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-xs transition-colors active:scale-95 ${
          userDisliked
            ? 'border-error-lighter bg-error-lightest dark:border-[rgba(241,74,89,0.2)] dark:bg-[rgba(241,74,89,0.08)]'
            : 'border-gray-lighter hover:bg-gray-lightest dark:border-dark-border dark:bg-dark-surface dark:hover:bg-dark-surface-hover bg-white'
        }`}
        onClick={() => handleClick('dislike')}
        type="button"
      >
        <ThumbsDownIcon
          className={`h-3.5 w-3.5 ${userDisliked ? 'text-error-dark dark:text-error-light' : 'dark:text-dark-text text-black'}`}
        />
        <span className="sr-only">Dislike this post</span>
        <span aria-live="polite" className="text-error-darker dark:text-error-lighter">
          {formatCompactCount(dislikes)}
        </span>
      </button>
    </div>
  )
}

export default Reactions
