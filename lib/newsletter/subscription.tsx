import 'server-only'

import NewsletterConfirmationEmail from 'emails/newsletter-confirmation'
import NewsletterWelcomeEmail from 'emails/newsletter-welcome'
import { getNewsletterSubscriberAnalyticsId } from 'lib/analytics/constants'
import { ensureDb } from 'lib/db/client'
import { getAbsoluteUrl } from 'lib/site'

import { getNewsletterConfig, isNewsletterConfigured } from './config'
import { hashValue } from './crypto'
import { getResendClient } from './resend-client'
import type { NewsletterSubscriber, NewsletterSubscriberRow } from './subscribers'
import {
  getSubscriberByNormalizedEmail,
  normalizeEmail,
  rowToSubscriber,
  updateSubscriberStatus,
} from './subscribers'
import { getConfirmationTokenRecord, issueConfirmationToken, markTokenUsed } from './tokens'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u

const MAX_SIGNUP_ATTEMPTS_PER_HOUR = 5

const RATE_LIMIT_WINDOW = '-1 hour'

const ALREADY_IN_SEGMENT_REGEX = /already.*segment/iu

/** Deliberately vague, so the form cannot be used to probe who is subscribed. */
export const SUBSCRIBE_ACKNOWLEDGEMENT =
  'If this email can receive updates, a confirmation link is on its way.'

interface SubscribeToNewsletterOptions {
  email: string
  ipAddress?: string | null
  source?: string
}

interface SubscribeToNewsletterResult {
  message: string
  subscriberAnalyticsId?: string
}

interface ConfirmNewsletterResult {
  source?: string
  status: 'already-confirmed' | 'confirmed' | 'invalid'
  subscriberAnalyticsId?: string
}

const isValidEmail = (email: string): boolean => EMAIL_REGEX.test(email)

const syncActiveSubscriberFromResend = async (
  subscriber: NewsletterSubscriber,
): Promise<NewsletterSubscriber> => {
  if (subscriber.status !== 'active') {
    return subscriber
  }

  const resend = getResendClient()
  const result = await resend.contacts.get(
    subscriber.resendContactId ? { id: subscriber.resendContactId } : { email: subscriber.email },
  )

  if (result.error?.name === 'not_found') {
    const updatedSubscriber = await updateSubscriberStatus(subscriber.email, 'unsubscribed')
    return updatedSubscriber ?? subscriber
  }

  if (result.error) {
    throw new Error(`Unable to verify newsletter contact status: ${result.error.message}`)
  }

  if (!result.data?.unsubscribed) {
    return subscriber
  }

  const updatedSubscriber = await updateSubscriberStatus(subscriber.email, 'unsubscribed', {
    occurredAt: new Date().toISOString(),
    resendContactId: result.data.id,
  })

  return updatedSubscriber ?? subscriber
}

const recordSignupAttempt = async (keyHash: string): Promise<void> => {
  const db = await ensureDb()
  await db.execute({
    sql: 'INSERT INTO newsletter_signup_attempts (key_hash) VALUES (?)',
    args: [keyHash],
  })
}

const countRecentSignupAttempts = async (keyHash: string): Promise<number> => {
  const db = await ensureDb()
  const result = await db.execute({
    sql: `SELECT COUNT(*) AS count
      FROM newsletter_signup_attempts
      WHERE key_hash = ?
        AND created_at >= datetime('now', ?)`,
    args: [keyHash, RATE_LIMIT_WINDOW],
  })

  return Number(result.rows[0]?.count ?? 0)
}

const upsertPendingSubscriber = async (
  email: string,
  source: string,
): Promise<{
  shouldSendConfirmation: boolean
  subscriber: NewsletterSubscriber
}> => {
  const db = await ensureDb()
  const emailNormalized = normalizeEmail(email)
  let existing = await getSubscriberByNormalizedEmail(emailNormalized)

  if (!existing) {
    const insertResult = await db.execute({
      sql: `INSERT INTO newsletter_subscribers (
          email,
          email_normalized,
          source,
          status
        ) VALUES (?, ?, ?, 'pending')`,
      args: [email.trim(), emailNormalized, source],
    })

    const created = await db.execute({
      sql: 'SELECT * FROM newsletter_subscribers WHERE id = ? LIMIT 1',
      args: [Number(insertResult.lastInsertRowid)],
    })

    return {
      shouldSendConfirmation: true,
      subscriber: rowToSubscriber(created.rows[0] as unknown as NewsletterSubscriberRow),
    }
  }

  if (existing.status === 'active') {
    existing = await syncActiveSubscriberFromResend(existing)

    if (existing.status === 'active') {
      return {
        shouldSendConfirmation: false,
        subscriber: existing,
      }
    }
  }

  if (existing.status === 'bounced' || existing.status === 'complained') {
    return {
      shouldSendConfirmation: false,
      subscriber: existing,
    }
  }

  await db.execute({
    sql: `UPDATE newsletter_subscribers
      SET email = ?,
        source = ?,
        status = 'pending',
        unsubscribed_at = NULL,
        suppression_reason = NULL,
        updated_at = datetime('now')
      WHERE id = ?`,
    args: [email.trim(), source, existing.id],
  })

  const refreshed = await getSubscriberByNormalizedEmail(emailNormalized)
  if (!refreshed) {
    throw new Error('Unable to refresh newsletter subscriber after update.')
  }

  return {
    shouldSendConfirmation: true,
    subscriber: refreshed,
  }
}

const sendConfirmationEmail = async (email: string, token: string): Promise<void> => {
  const resend = getResendClient()
  const config = getNewsletterConfig()
  const confirmUrl = getAbsoluteUrl(`/newsletter/confirm?token=${token}`)

  const { error } = await resend.emails.send({
    from: `${config.fromName} <${config.fromEmail}>`,
    to: email,
    replyTo: config.replyToEmail,
    subject: 'Confirm your subscription to anmdotdev',
    react: <NewsletterConfirmationEmail confirmUrl={confirmUrl} />,
    headers: {
      'X-Entity-Ref-ID': `newsletter-confirm-${hashValue(email)}`,
    },
  })

  if (error) {
    throw new Error(`Unable to send confirmation email: ${error.message}`)
  }
}

const sendWelcomeEmail = async (email: string): Promise<void> => {
  const resend = getResendClient()
  const config = getNewsletterConfig()
  const blogUrl = getAbsoluteUrl('/blog')

  const { error } = await resend.emails.send({
    from: `${config.fromName} <${config.fromEmail}>`,
    to: email,
    replyTo: config.replyToEmail,
    subject: 'You are subscribed to anmdotdev',
    react: <NewsletterWelcomeEmail blogUrl={blogUrl} />,
    headers: {
      'X-Entity-Ref-ID': `newsletter-welcome-${hashValue(email)}`,
    },
  })

  if (error) {
    throw new Error(`Unable to send welcome email: ${error.message}`)
  }
}

const ensureContactIsInSegment = async (contactId: string | null, email: string): Promise<void> => {
  const resend = getResendClient()
  const { segmentId } = getNewsletterConfig()

  const { error } = await resend.contacts.segments.add(
    contactId ? { contactId, segmentId } : { email, segmentId },
  )

  if (error && !ALREADY_IN_SEGMENT_REGEX.test(error.message || '')) {
    throw new Error(`Unable to add contact to newsletter segment: ${error.message}`)
  }
}

const syncSubscriberToResend = async (subscriber: NewsletterSubscriber): Promise<string> => {
  const resend = getResendClient()

  const updateResult = await resend.contacts.update(
    subscriber.resendContactId
      ? { id: subscriber.resendContactId, unsubscribed: false }
      : { email: subscriber.email, unsubscribed: false },
  )

  if (!(updateResult.error || !updateResult.data)) {
    await ensureContactIsInSegment(updateResult.data.id, subscriber.email)
    return updateResult.data.id
  }

  if (updateResult.error?.name !== 'not_found') {
    throw new Error(`Unable to update newsletter contact: ${updateResult.error.message}`)
  }

  const { segmentId } = getNewsletterConfig()
  const createResult = await resend.contacts.create({
    email: subscriber.email,
    unsubscribed: false,
    segments: [{ id: segmentId }],
  })

  if (createResult.error || !createResult.data) {
    throw new Error(`Unable to create newsletter contact: ${createResult.error?.message}`)
  }

  return createResult.data.id
}

export const subscribeToNewsletter = async ({
  email,
  ipAddress,
  source = 'website',
}: SubscribeToNewsletterOptions): Promise<SubscribeToNewsletterResult> => {
  if (!isNewsletterConfigured()) {
    throw new Error('Newsletter is not configured.')
  }

  const normalizedEmail = normalizeEmail(email)
  if (!isValidEmail(normalizedEmail)) {
    throw new Error('Please enter a valid email address.')
  }

  const attemptKeys = [
    hashValue(`email:${normalizedEmail}`),
    ...(ipAddress ? [hashValue(`ip:${ipAddress}`)] : []),
  ]

  const attemptCounts = await Promise.all(attemptKeys.map(countRecentSignupAttempts))
  if (attemptCounts.some((count) => count >= MAX_SIGNUP_ATTEMPTS_PER_HOUR)) {
    return { message: SUBSCRIBE_ACKNOWLEDGEMENT }
  }

  await Promise.all(attemptKeys.map(recordSignupAttempt))

  const { shouldSendConfirmation, subscriber } = await upsertPendingSubscriber(
    normalizedEmail,
    source,
  )

  if (shouldSendConfirmation) {
    const token = await issueConfirmationToken(subscriber.id)
    await sendConfirmationEmail(subscriber.email, token)
  }

  return {
    message: SUBSCRIBE_ACKNOWLEDGEMENT,
    subscriberAnalyticsId: getNewsletterSubscriberAnalyticsId(subscriber.id),
  }
}

export const confirmNewsletterSubscription = async (
  rawToken: string,
): Promise<ConfirmNewsletterResult> => {
  if (!(rawToken && isNewsletterConfigured())) {
    return { status: 'invalid' }
  }

  const tokenRecord = await getConfirmationTokenRecord(rawToken)
  if (!tokenRecord) {
    return { status: 'invalid' }
  }

  if (tokenRecord.subscriber.status === 'active') {
    await markTokenUsed(tokenRecord.id)
    return {
      status: 'already-confirmed',
      subscriberAnalyticsId: getNewsletterSubscriberAnalyticsId(tokenRecord.subscriber.id),
      source: tokenRecord.subscriber.source,
    }
  }

  const resendContactId = await syncSubscriberToResend(tokenRecord.subscriber)
  const db = await ensureDb()
  await db.execute({
    sql: `UPDATE newsletter_subscribers
      SET status = 'active',
        confirmed_at = COALESCE(confirmed_at, datetime('now')),
        unsubscribed_at = NULL,
        suppression_reason = NULL,
        resend_contact_id = ?,
        updated_at = datetime('now')
      WHERE id = ?`,
    args: [resendContactId, tokenRecord.subscriber.id],
  })
  await markTokenUsed(tokenRecord.id)

  try {
    await sendWelcomeEmail(tokenRecord.subscriber.email)
  } catch {
    // Confirmation should succeed even if the follow-up welcome email fails transiently.
  }

  return {
    status: 'confirmed',
    subscriberAnalyticsId: getNewsletterSubscriberAnalyticsId(tokenRecord.subscriber.id),
    source: tokenRecord.subscriber.source,
  }
}
