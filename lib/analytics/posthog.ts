import 'posthog-js/dist/posthog-recorder'
import 'posthog-js/dist/exception-autocapture'
import 'posthog-js/dist/dead-clicks-autocapture'
import 'posthog-js/dist/web-vitals'

import {
  AnalyticsExtensions,
  ErrorTrackingExtensions,
  SessionReplayExtensions,
} from 'posthog-js/dist/extension-bundles'
import type { PostHog } from 'posthog-js/dist/module.slim.no-external'
import posthog from 'posthog-js/dist/module.slim.no-external'

import { getPostHogBrowserApiHost } from './constants'

const DEFAULT_UI_HOST = 'https://us.posthog.com'

/**
 * Only ever import this file dynamically (see `client.ts`): the SDK is by far
 * the largest script on the site.
 *
 * The CSP blocks remote scripts, so whatever is in use has to be bundled here:
 * the side-effect imports hold the code that PostHog would otherwise download,
 * and `extensionClasses` enrolls the features. Feature flags, surveys and the
 * toolbar are unused, so they are left out.
 */
export const createPostHogClient = (apiKey: string): PostHog => {
  posthog.init(apiKey, {
    api_host: getPostHogBrowserApiHost(),
    autocapture: {
      capture_copied_text: false,
      dom_event_allowlist: ['click', 'change', 'submit'],
      element_allowlist: ['a', 'button', 'form', 'input', 'label', 'select', 'textarea'],
      element_attribute_ignorelist: ['aria-label', 'id', 'name', 'placeholder', 'title', 'value'],
    },
    capture_dead_clicks: true,
    capture_pageleave: true,
    capture_pageview: 'history_change',
    defaults: '2026-01-30',
    disable_session_recording: false,
    enable_recording_console_log: true,
    extensionClasses: {
      ...AnalyticsExtensions,
      ...ErrorTrackingExtensions,
      ...SessionReplayExtensions,
    },
    loaded: (client) => {
      if (process.env.NODE_ENV === 'development') {
        client.debug()
      }

      client.startExceptionAutocapture({
        capture_console_errors: true,
        capture_unhandled_errors: true,
        capture_unhandled_rejections: true,
      })
    },
    person_profiles: 'identified_only',
    session_recording: {
      blockSelector: '[data-ph-no-capture]',
      maskAllInputs: true,
      maskTextSelector: '[data-ph-mask-text]',
    },
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_UI_HOST ?? DEFAULT_UI_HOST,
  })

  return posthog
}
