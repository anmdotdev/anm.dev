import { createRequestTracker, getErrorMessage } from 'lib/api/request-tracker'
import { handleResendWebhook, verifyResendWebhook } from 'lib/newsletter/webhooks'

export const POST = async (request: Request) => {
  const webhookId = request.headers.get('svix-id')
  const tracker = createRequestTracker(request, {
    attributes: { email_provider: 'resend', webhook_id: webhookId },
    eventName: 'webhook.resend.request.completed',
  })

  try {
    const payload = verifyResendWebhook(await request.text(), {
      id: webhookId,
      signature: request.headers.get('svix-signature'),
      timestamp: request.headers.get('svix-timestamp'),
    })

    await handleResendWebhook(payload, webhookId ?? undefined)

    tracker.logCompletion({
      attributes: { webhook_event_type: payload.type },
      message: 'Resend webhook request completed successfully',
      outcome: 'success',
      status: 200,
    })
    return Response.json({ received: true })
  } catch (error) {
    tracker.logCompletion({
      attributes: { error_message: getErrorMessage(error, 'webhook_verification_failed') },
      level: 'ERROR',
      message: 'Resend webhook request failed',
      outcome: 'error',
      status: 400,
    })
    return Response.json(
      { error: getErrorMessage(error, 'Unable to verify webhook.') },
      { status: 400 },
    )
  }
}
