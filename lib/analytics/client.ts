import type { PostHog } from 'posthog-js/dist/module.slim.no-external'

import { getAbsoluteUrl } from '../site'
import { READING_TIME_MINUTES_REGEX } from './constants'

type AnalyticsPrimitive = boolean | number | string

export type AnalyticsProperties = Record<string, AnalyticsPrimitive | null | undefined>

type AnalyticsAction = (client: PostHog) => void

/** Runs once the page has loaded and gone idle, or after this long if it never goes idle. */
const IDLE_TIMEOUT_MS = 2000

const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY
let isAnalyticsEnabled = Boolean(posthogKey && process.env.NEXT_PUBLIC_POSTHOG_HOST)

let client: PostHog | null = null
let hasStartedLoading = false
let pendingActions: AnalyticsAction[] = []

/** Runs the action now if the SDK is ready, otherwise as soon as it is. */
const withClient = (action: AnalyticsAction): void => {
  if (!isAnalyticsEnabled || typeof window === 'undefined') {
    return
  }

  if (client) {
    action(client)
  } else {
    pendingActions.push(action)
  }
}

const loadClient = async (): Promise<void> => {
  if (!posthogKey) {
    return
  }

  try {
    const { createPostHogClient } = await import('./posthog')
    const loadedClient = createPostHogClient(posthogKey)
    client = loadedClient

    for (const action of pendingActions) {
      action(loadedClient)
    }
  } catch {
    // Blocked or offline. Analytics is optional, so stop queueing and carry on without it.
    isAnalyticsEnabled = false
  }

  // From here on PostHog reports uncaught errors itself.
  window.removeEventListener('error', captureEarlyError)
  window.removeEventListener('unhandledrejection', captureEarlyError)

  pendingActions = []
}

const loadClientWhenIdle = (): void => {
  // Not every supported Safari version has requestIdleCallback.
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(loadClient, { timeout: IDLE_TIMEOUT_MS })
  } else {
    window.setTimeout(loadClient, IDLE_TIMEOUT_MS)
  }
}

/** Loads the SDK without competing with rendering or hydration. Safe to call repeatedly. */
export const startAnalytics = (): void => {
  if (!isAnalyticsEnabled || hasStartedLoading) {
    return
  }

  hasStartedLoading = true
  window.addEventListener('error', captureEarlyError)
  window.addEventListener('unhandledrejection', captureEarlyError)

  if (document.readyState === 'complete') {
    loadClientWhenIdle()
  } else {
    window.addEventListener('load', loadClientWhenIdle, { once: true })
  }
}

const withDefaults = (properties: AnalyticsProperties = {}): Record<string, AnalyticsPrimitive> => {
  const result: Record<string, AnalyticsPrimitive> = {
    environment: process.env.NODE_ENV ?? 'unknown',
  }

  for (const [key, value] of Object.entries(properties)) {
    if (value !== null && value !== undefined) {
      result[key] = value
    }
  }

  return result
}

export const captureAnalyticsEvent = (
  eventName: string,
  properties?: AnalyticsProperties,
): void => {
  if (client) {
    client.capture(eventName, withDefaults(properties))
    return
  }

  if (!isAnalyticsEnabled) {
    return
  }

  // A queued event has to describe the moment it happened, not the moment it is sent.
  const timestamp = new Date()
  const eventProperties = {
    ...withDefaults(properties),
    $current_url: window.location.href,
    $pathname: window.location.pathname,
  }
  withClient((posthog) => posthog.capture(eventName, eventProperties, { timestamp }))
}

export const captureAnalyticsException = (error: unknown, properties?: AnalyticsProperties): void =>
  withClient((posthog) => posthog.captureException(error, withDefaults(properties)))

/** PostHog reports uncaught errors itself, but only once it has loaded. */
function captureEarlyError(event: ErrorEvent | PromiseRejectionEvent): void {
  captureAnalyticsException('reason' in event ? event.reason : (event.error ?? event.message))
}

export const identifyAnalyticsUser = (
  distinctId: string,
  properties?: AnalyticsProperties,
): void => {
  if (distinctId) {
    withClient((posthog) => posthog.identify(distinctId, withDefaults(properties)))
  }
}

/** Ties server-side events to this visitor. Empty until the SDK has loaded. */
export const getAnalyticsHeaders = (): Record<string, string> => {
  const distinctId = client?.get_distinct_id()
  const sessionId = client?.get_session_id()

  return {
    ...(distinctId ? { 'x-posthog-distinct-id': distinctId } : {}),
    ...(sessionId ? { 'x-posthog-session-id': sessionId } : {}),
  }
}

const parseReadingTimeMinutes = (readingTime: string): number | undefined => {
  const match = readingTime.match(READING_TIME_MINUTES_REGEX)
  if (!match) {
    return undefined
  }

  return Number.parseInt(match[1], 10)
}

const getReferrerType = (referrerUrl: URL): string =>
  referrerUrl.origin === window.location.origin ? 'internal' : 'external'

export const getReferrerAnalyticsContext = (): AnalyticsProperties => {
  if (!(typeof document !== 'undefined' && document.referrer)) {
    return {}
  }

  try {
    const referrerUrl = new URL(document.referrer)
    return {
      referrer_domain: referrerUrl.hostname,
      referrer_path: referrerUrl.pathname,
      referrer_type: getReferrerType(referrerUrl),
    }
  } catch {
    return {}
  }
}

export const getPageCategoryFromSource = (source: string): string =>
  source.startsWith('blog') ? 'blog' : 'website'

export const getArticleAnalyticsContext = (article: HTMLElement | null): AnalyticsProperties => {
  if (!article) {
    return {}
  }

  const slug = article.dataset.articleSlug
  const readingTime = article.dataset.articleReadingTime
  const wordCount = article.dataset.articleWordCount

  return {
    article_path: slug ? `/blog/${slug}` : undefined,
    article_type: article.dataset.articleType,
    page_category: 'blog',
    page_name: slug ? `blog:${slug}` : undefined,
    post_slug: slug,
    post_tags: article.dataset.articleTags,
    post_url: slug ? getAbsoluteUrl(`/blog/${slug}`) : undefined,
    reading_time: readingTime,
    reading_time_minutes: readingTime ? parseReadingTimeMinutes(readingTime) : undefined,
    word_count: wordCount ? Number.parseInt(wordCount, 10) : undefined,
  }
}
