import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { createRequestTracker, getErrorMessage } from 'lib/api/request-tracker'
import { confirmNewsletterSubscription } from 'lib/newsletter/subscription'
import { NextResponse } from 'next/server'

const REDIRECT_STATUS = 302

type RedirectStatus = 'already-confirmed' | 'confirm-error' | 'confirmed' | 'invalid-token'

const redirectToBlog = (request: Request, status: RedirectStatus) =>
  NextResponse.redirect(
    new URL(`/blog?newsletter=${status}#newsletter`, request.url),
    REDIRECT_STATUS,
  )

export const GET = async (request: Request) => {
  const token = new URL(request.url).searchParams.get('token')?.trim()
  const tracker = createRequestTracker(request, {
    attributes: { has_token: Boolean(token) },
    eventName: 'newsletter.confirm.request.completed',
  })

  const rejectToken = (reason: 'invalid' | 'missing') => {
    tracker.logCompletion({
      level: 'WARN',
      message: `Newsletter confirmation request redirected because token was ${reason}`,
      outcome: 'invalid_token',
      status: REDIRECT_STATUS,
    })
    return redirectToBlog(request, 'invalid-token')
  }

  if (!token) {
    return rejectToken('missing')
  }

  try {
    const result = await confirmNewsletterSubscription(token)

    if (result.status === 'invalid') {
      return rejectToken('invalid')
    }

    tracker.captureEvent(
      ANALYTICS_EVENTS.newsletterSignupConfirmed,
      {
        // Links the anonymous visitor to the subscriber identity.
        $anon_distinct_id: tracker.distinctId,
        confirmation_status: result.status,
        page_category: result.source?.startsWith('blog') ? 'blog' : 'website',
        signup_source: result.source,
      },
      result.subscriberAnalyticsId,
    )
    tracker.logCompletion({
      message:
        result.status === 'confirmed'
          ? 'Newsletter confirmation request completed successfully'
          : 'Newsletter confirmation request completed for an already confirmed subscriber',
      outcome: result.status === 'confirmed' ? 'confirmed' : 'already_confirmed',
      status: REDIRECT_STATUS,
    })
    return redirectToBlog(request, result.status)
  } catch (error) {
    tracker.logCompletion({
      attributes: { error_message: getErrorMessage(error, 'confirm_error') },
      level: 'ERROR',
      message: 'Newsletter confirmation request failed',
      outcome: 'error',
      status: REDIRECT_STATUS,
    })
    return redirectToBlog(request, 'confirm-error')
  }
}
