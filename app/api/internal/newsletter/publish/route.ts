import { getTrimmedString, readJsonObject } from 'lib/api/json-body'
import { createRequestTracker, getErrorMessage } from 'lib/api/request-tracker'
import { queueNewsletterCampaignForPost, runNewsletterPublishJob } from 'lib/newsletter/campaigns'
import { getNewsletterAdminAuthorizationHeader } from 'lib/newsletter/config'
import { toPublishLogAttributes } from 'lib/newsletter/publish-log'

export const POST = async (request: Request) => {
  const tracker = createRequestTracker(request, {
    eventName: 'newsletter.publish.internal.request.completed',
  })

  try {
    if (request.headers.get('authorization') !== getNewsletterAdminAuthorizationHeader()) {
      tracker.logCompletion({
        message: 'Internal newsletter publish request was rejected as unauthorized',
        outcome: 'unauthorized',
        status: 401,
      })
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await readJsonObject(request)
    const slug = getTrimmedString(body?.slug)
    const queuedCampaign = slug ? await queueNewsletterCampaignForPost(slug) : false
    const result = await runNewsletterPublishJob()

    tracker.logCompletion({
      attributes: {
        ...toPublishLogAttributes(result),
        queued_campaign: queuedCampaign,
        queued_slug: slug || undefined,
      },
      message: 'Internal newsletter publish request completed successfully',
      outcome: 'success',
      status: 200,
    })
    return Response.json({ queuedCampaign, ...result })
  } catch (error) {
    tracker.logCompletion({
      attributes: { error_message: getErrorMessage(error, 'publish_failed') },
      message: 'Internal newsletter publish request failed',
      outcome: 'error',
      status: 500,
    })
    return Response.json(
      { error: getErrorMessage(error, 'Unable to trigger newsletter publish.') },
      { status: 500 },
    )
  }
}
