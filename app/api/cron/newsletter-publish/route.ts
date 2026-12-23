import { createRequestTracker, getErrorMessage } from 'lib/api/request-tracker'
import { runNewsletterPublishJob } from 'lib/newsletter/campaigns'
import { getCronAuthorizationHeader } from 'lib/newsletter/config'
import { toPublishLogAttributes } from 'lib/newsletter/publish-log'

export const maxDuration = 60

export const GET = async (request: Request) => {
  const tracker = createRequestTracker(request, {
    eventName: 'newsletter.publish.cron.request.completed',
  })

  try {
    if (request.headers.get('authorization') !== getCronAuthorizationHeader()) {
      tracker.logCompletion({
        message: 'Newsletter cron request was rejected as unauthorized',
        outcome: 'unauthorized',
        status: 401,
      })
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await runNewsletterPublishJob()
    tracker.logCompletion({
      attributes: toPublishLogAttributes(result),
      message: 'Newsletter cron request completed successfully',
      outcome: 'success',
      status: 200,
    })
    return Response.json(result)
  } catch (error) {
    tracker.logCompletion({
      attributes: { error_message: getErrorMessage(error, 'cron_failed') },
      message: 'Newsletter cron request failed',
      outcome: 'error',
      status: 500,
    })
    return Response.json(
      { error: getErrorMessage(error, 'Unable to run newsletter cron.') },
      { status: 500 },
    )
  }
}
