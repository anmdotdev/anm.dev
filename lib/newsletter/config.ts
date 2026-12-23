import 'server-only'

import { NEWSLETTER_FROM_NAME } from 'lib/site'

interface NewsletterSendConfig {
  adminSecret?: string
  apiKey: string
  cronSecret?: string
  fromEmail: string
  fromName: string
  replyToEmail: string
  segmentId: string
  webhookSecret?: string
}

export const isNewsletterConfigured = (): boolean =>
  Boolean(
    process.env.RESEND_API_KEY &&
      process.env.RESEND_FROM_EMAIL &&
      process.env.RESEND_REPLY_TO_EMAIL &&
      process.env.RESEND_NEWSLETTER_SEGMENT_ID,
  )

export const getNewsletterConfig = (): NewsletterSendConfig => {
  const apiKey = process.env.RESEND_API_KEY
  const fromEmail = process.env.RESEND_FROM_EMAIL
  const replyToEmail = process.env.RESEND_REPLY_TO_EMAIL
  const segmentId = process.env.RESEND_NEWSLETTER_SEGMENT_ID

  if (!(apiKey && fromEmail && replyToEmail && segmentId)) {
    throw new Error('Newsletter environment variables are not fully configured.')
  }

  return {
    apiKey,
    fromEmail,
    fromName: NEWSLETTER_FROM_NAME,
    replyToEmail,
    segmentId,
    webhookSecret: process.env.RESEND_WEBHOOK_SIGNING_SECRET,
    cronSecret: process.env.CRON_SECRET,
    adminSecret: process.env.NEWSLETTER_ADMIN_SECRET,
  }
}

export const getCronAuthorizationHeader = (): string => {
  const { cronSecret } = getNewsletterConfig()
  if (!cronSecret) {
    throw new Error('CRON_SECRET is not configured.')
  }

  return `Bearer ${cronSecret}`
}

export const getNewsletterAdminAuthorizationHeader = (): string => {
  const { adminSecret } = getNewsletterConfig()
  if (!adminSecret) {
    throw new Error('NEWSLETTER_ADMIN_SECRET is not configured.')
  }

  return `Bearer ${adminSecret}`
}
