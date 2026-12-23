import 'server-only'

import { ensureDb } from 'lib/db/client'
import type { WebhookEventPayload } from 'resend'

import { getCampaignByBroadcastId } from './campaigns'
import { getNewsletterConfig } from './config'
import { getResendClient } from './resend-client'
import type { NewsletterSubscriber } from './subscribers'
import {
  getSubscriberByNormalizedEmail,
  normalizeEmail,
  updateSubscriberStatus,
} from './subscribers'

const getPayloadPrimaryEmail = (payload: WebhookEventPayload): string | undefined => {
  if ('to' in payload.data) {
    return payload.data.to[0]
  }

  if ('email' in payload.data && typeof payload.data.email === 'string') {
    return payload.data.email
  }

  return undefined
}

const getPayloadBroadcastId = (payload: WebhookEventPayload): string | undefined =>
  'broadcast_id' in payload.data ? payload.data.broadcast_id : undefined

const getPayloadMessageId = (payload: WebhookEventPayload): string | null =>
  'email_id' in payload.data ? payload.data.email_id : null

const updateSubscriberForWebhookPayload = (
  payload: WebhookEventPayload,
  primaryEmail: string | undefined,
): Promise<NewsletterSubscriber | null> => {
  if (payload.type === 'contact.created' || payload.type === 'contact.updated') {
    if (payload.data.unsubscribed) {
      return updateSubscriberStatus(payload.data.email, 'unsubscribed', {
        occurredAt: payload.created_at,
        resendContactId: payload.data.id,
      })
    }

    return updateSubscriberStatus(payload.data.email, 'active', {
      resendContactId: payload.data.id,
    })
  }

  if (payload.type === 'email.complained' && primaryEmail) {
    return updateSubscriberStatus(primaryEmail, 'complained', {
      occurredAt: payload.created_at,
      suppressionReason: 'Recipient marked the email as spam.',
    })
  }

  if (payload.type === 'email.bounced' && primaryEmail) {
    return updateSubscriberStatus(primaryEmail, 'bounced', {
      occurredAt: payload.created_at,
      suppressionReason: payload.data.bounce.message,
    })
  }

  return primaryEmail
    ? getSubscriberByNormalizedEmail(normalizeEmail(primaryEmail))
    : Promise.resolve(null)
}

export const handleResendWebhook = async (
  payload: WebhookEventPayload,
  providerEventId?: string,
): Promise<void> => {
  const primaryEmail = getPayloadPrimaryEmail(payload)
  const subscriber = await updateSubscriberForWebhookPayload(payload, primaryEmail)
  const campaign = await getCampaignByBroadcastId(getPayloadBroadcastId(payload))

  const db = await ensureDb()
  await db.execute({
    sql: `INSERT OR IGNORE INTO newsletter_events (
        subscriber_id,
        campaign_id,
        provider,
        provider_event_id,
        provider_message_id,
        event_type,
        payload_json,
        occurred_at
      ) VALUES (?, ?, 'resend', ?, ?, ?, ?, ?)`,
    args: [
      subscriber?.id ?? null,
      campaign?.id ?? null,
      providerEventId ?? null,
      getPayloadMessageId(payload),
      payload.type,
      JSON.stringify(payload),
      payload.created_at,
    ],
  })
}

export const verifyResendWebhook = (
  body: string,
  headers: {
    id: string | null
    signature: string | null
    timestamp: string | null
  },
): WebhookEventPayload => {
  const config = getNewsletterConfig()
  if (!config.webhookSecret) {
    throw new Error('Resend webhook secret is not configured.')
  }

  return getResendClient().webhooks.verify({
    payload: body,
    webhookSecret: config.webhookSecret,
    headers: {
      id: headers.id ?? '',
      timestamp: headers.timestamp ?? '',
      signature: headers.signature ?? '',
    },
  })
}
