import 'server-only'
import type { BackendLogLevel } from 'lib/analytics/logs'
import { emitBackendLog, flushPostHogLogs } from 'lib/analytics/logs'
import {
  captureServerAnalyticsEvent,
  captureServerAnalyticsException,
  getPostHogDistinctId,
  getPostHogSessionId,
} from 'lib/analytics/server'
import { after } from 'next/server'

type Properties = Record<string, boolean | number | string | null | undefined>

interface RequestTrackerOptions {
  /** Attributes attached to every log line of this request. */
  attributes?: Properties
  /** Name of the structured log event, such as `search.request.completed`. */
  eventName: string
  /** Properties attached to every product analytics event of this request. */
  properties?: Properties
}

interface CompletedRequest {
  attributes?: Properties
  level?: BackendLogLevel
  message: string
  outcome: string
  status: number
}

const getDefaultLevel = (status: number): BackendLogLevel => {
  if (status >= 500) {
    return 'ERROR'
  }

  return status >= 400 ? 'WARN' : 'INFO'
}

export const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback

/**
 * Structured logging and analytics for a single API request. All delivery is
 * scheduled with `after()`, so a slow PostHog never delays the response.
 */
export const createRequestTracker = (
  request: Request,
  { attributes, eventName, properties }: RequestTrackerOptions,
) => {
  const startedAt = Date.now()
  const { pathname } = new URL(request.url)
  const distinctId = getPostHogDistinctId(request)
  const sessionId = getPostHogSessionId(request)
  const analyticsProperties = { $session_id: sessionId, request_path: pathname, ...properties }

  after(flushPostHogLogs)

  return {
    captureEvent: (event: string, eventProperties?: Properties, eventDistinctId = distinctId) => {
      after(() =>
        captureServerAnalyticsEvent({
          distinctId: eventDistinctId,
          event,
          properties: { ...analyticsProperties, ...eventProperties },
        }),
      )
    },
    captureException: (error: unknown, source: string) => {
      after(() =>
        captureServerAnalyticsException({
          distinctId,
          error,
          properties: { ...analyticsProperties, source },
        }),
      )
    },
    distinctId,
    logCompletion: ({ attributes: extra, level, message, outcome, status }: CompletedRequest) => {
      emitBackendLog({
        attributes: {
          duration_ms: Date.now() - startedAt,
          http_method: request.method,
          http_route: pathname,
          http_status_code: status,
          outcome,
          posthog_distinct_id: distinctId,
          posthog_session_id: sessionId,
          ...attributes,
          ...extra,
        },
        body: message,
        eventName,
        level: level ?? getDefaultLevel(status),
      })
    },
  }
}
