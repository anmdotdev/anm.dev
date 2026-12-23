'use client'

import type { AnalyticsProperties } from 'lib/analytics/client'
import {
  captureAnalyticsEvent,
  getArticleAnalyticsContext,
  getReferrerAnalyticsContext,
} from 'lib/analytics/client'
import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { subscribeToArticleProgress } from 'lib/article-progress'
import { useEffect } from 'react'

const ENGAGED_TIME_MILESTONES_SECONDS = [30, 60, 120]
const SCROLL_DEPTH_MILESTONES = [25, 50, 75, 90]
const COMPLETION_MIN_ENGAGED_SECONDS = 30
const COMPLETION_MIN_SCROLL_DEPTH = 90
const TICK_INTERVAL_MS = 1000

/** Reports each milestone once, in order, as the value climbs past it. */
const createMilestoneTracker = (
  milestones: readonly number[],
  onReached: (milestone: number) => void,
) => {
  const remaining = [...milestones]

  return (value: number) => {
    while (remaining.length > 0 && value >= remaining[0]) {
      onReached(remaining[0])
      remaining.shift()
    }
  }
}

/** Starts tracking the article on the page and returns a function that stops it. */
const trackArticleEngagement = (article: HTMLElement): (() => void) => {
  let engagedSeconds = 0
  let scrollDepth = 0
  let isCompleted = false

  const capture = (eventName: string, properties: AnalyticsProperties) =>
    captureAnalyticsEvent(eventName, { ...getArticleAnalyticsContext(article), ...properties })

  const reachEngagedTime = createMilestoneTracker(ENGAGED_TIME_MILESTONES_SECONDS, (milestone) =>
    capture(ANALYTICS_EVENTS.blogEngagedTimeReached, { engaged_seconds: milestone }),
  )
  const reachScrollDepth = createMilestoneTracker(SCROLL_DEPTH_MILESTONES, (milestone) =>
    capture(ANALYTICS_EVENTS.blogScrollDepthReached, { scroll_depth_percent: milestone }),
  )

  const updateCompletion = () => {
    const hasFinishedReading =
      scrollDepth >= COMPLETION_MIN_SCROLL_DEPTH && engagedSeconds >= COMPLETION_MIN_ENGAGED_SECONDS

    if (hasFinishedReading && !isCompleted) {
      isCompleted = true
      capture(ANALYTICS_EVENTS.blogArticleCompleted, {
        engaged_seconds: engagedSeconds,
        scroll_depth_percent: Math.round(scrollDepth),
      })
    }
  }

  capture(ANALYTICS_EVENTS.blogArticleViewed, getReferrerAnalyticsContext())

  const intervalId = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      engagedSeconds += TICK_INTERVAL_MS / 1000
      reachEngagedTime(engagedSeconds)
      updateCompletion()
    }
  }, TICK_INTERVAL_MS)

  const unsubscribe = subscribeToArticleProgress((percent) => {
    scrollDepth = percent
    reachScrollDepth(percent)
    updateCompletion()
  })

  return () => {
    window.clearInterval(intervalId)
    unsubscribe()
  }
}

const ArticleEngagementTracker = () => {
  useEffect(() => {
    const article = document.querySelector('article')
    return article ? trackArticleEngagement(article) : undefined
  }, [])

  return null
}

export default ArticleEngagementTracker
