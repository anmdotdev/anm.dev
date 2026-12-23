import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { getTrimmedString, readJsonObject } from 'lib/api/json-body'
import { createRequestTracker, getErrorMessage } from 'lib/api/request-tracker'
import { SUBSCRIBE_ACKNOWLEDGEMENT, subscribeToNewsletter } from 'lib/newsletter/subscription'

const DEFAULT_SOURCE = 'website'

const getRequestIpAddress = (request: Request): string | null => {
  const forwardedFor = request.headers.get('x-forwarded-for')
  return forwardedFor
    ? (forwardedFor.split(',')[0]?.trim() ?? null)
    : request.headers.get('x-real-ip')
}

export const POST = async (request: Request) => {
  const body = await readJsonObject(request)
  const source = getTrimmedString(body?.source) || DEFAULT_SOURCE
  const tracker = createRequestTracker(request, {
    attributes: { signup_source: source },
    eventName: 'newsletter.subscribe.request.completed',
    properties: {
      page_category: source.startsWith('blog') ? 'blog' : 'website',
      signup_source: source,
    },
  })

  const reject = (code: string, error: string, message: string) => {
    tracker.captureEvent(ANALYTICS_EVENTS.newsletterSignupFailed, { error_message: code })
    tracker.logCompletion({ message, outcome: 'validation_error', status: 400 })
    return Response.json({ error }, { status: 400 })
  }

  if (!body) {
    return reject(
      'invalid_request_body',
      'Invalid request body.',
      'Newsletter subscribe request failed because the request body was invalid',
    )
  }

  // Honeypot: real visitors never see this field, so answer bots as if it worked.
  if (getTrimmedString(body.company)) {
    tracker.logCompletion({
      level: 'WARN',
      message: 'Newsletter subscribe request matched honeypot validation',
      outcome: 'bot_blocked',
      status: 200,
    })
    return Response.json({ message: SUBSCRIBE_ACKNOWLEDGEMENT })
  }

  const email = getTrimmedString(body.email)
  if (!email) {
    return reject(
      'email_required',
      'Email is required.',
      'Newsletter subscribe request failed because email was missing',
    )
  }

  try {
    const result = await subscribeToNewsletter({
      email,
      ipAddress: getRequestIpAddress(request),
      source,
    })

    tracker.captureEvent(ANALYTICS_EVENTS.newsletterSignupSucceeded, {
      signup_status: 'pending_confirmation',
    })
    tracker.logCompletion({
      message: 'Newsletter subscribe request completed successfully',
      outcome: 'success',
      status: 200,
    })
    return Response.json(result)
  } catch (error) {
    const errorMessage = getErrorMessage(error, 'subscribe_failed')
    tracker.captureEvent(ANALYTICS_EVENTS.newsletterSignupFailed, { error_message: errorMessage })
    tracker.logCompletion({
      attributes: { error_message: errorMessage },
      level: 'ERROR',
      message: 'Newsletter subscribe request failed',
      outcome: 'error',
      status: 400,
    })
    return Response.json(
      { error: getErrorMessage(error, 'Unable to subscribe right now.') },
      { status: 400 },
    )
  }
}
