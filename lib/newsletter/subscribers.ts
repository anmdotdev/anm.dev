import 'server-only'

import { ensureDb } from 'lib/db/client'

export type NewsletterSubscriberStatus =
  'active' | 'bounced' | 'complained' | 'pending' | 'unsubscribed'

export interface NewsletterSubscriberRow {
  confirmed_at: string | null
  created_at: string
  email: string
  email_normalized: string
  id: number
  resend_contact_id: string | null
  source: string
  status: NewsletterSubscriberStatus
  suppression_reason: string | null
  unsubscribed_at: string | null
  updated_at: string
}

export interface NewsletterSubscriber {
  confirmedAt: string | null
  createdAt: string
  email: string
  emailNormalized: string
  id: number
  resendContactId: string | null
  source: string
  status: NewsletterSubscriberStatus
  suppressionReason: string | null
  unsubscribedAt: string | null
  updatedAt: string
}

export const normalizeEmail = (email: string): string => email.trim().toLowerCase()

export const rowToSubscriber = (row: NewsletterSubscriberRow): NewsletterSubscriber => ({
  id: row.id,
  email: row.email,
  emailNormalized: row.email_normalized,
  source: row.source,
  status: row.status,
  resendContactId: row.resend_contact_id,
  confirmedAt: row.confirmed_at,
  unsubscribedAt: row.unsubscribed_at,
  suppressionReason: row.suppression_reason,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

export const getSubscriberByNormalizedEmail = async (
  emailNormalized: string,
): Promise<NewsletterSubscriber | null> => {
  const db = await ensureDb()
  const result = await db.execute({
    sql: 'SELECT * FROM newsletter_subscribers WHERE email_normalized = ? LIMIT 1',
    args: [emailNormalized],
  })
  const row = result.rows[0] as unknown as NewsletterSubscriberRow | undefined

  return row ? rowToSubscriber(row) : null
}

export const updateSubscriberStatus = async (
  email: string,
  status: NewsletterSubscriberStatus,
  options?: {
    occurredAt?: string
    resendContactId?: string
    suppressionReason?: string
  },
): Promise<NewsletterSubscriber | null> => {
  const normalizedEmail = normalizeEmail(email)
  const existing = await getSubscriberByNormalizedEmail(normalizedEmail)
  if (!existing) {
    return null
  }

  const db = await ensureDb()
  await db.execute({
    sql: `UPDATE newsletter_subscribers
      SET status = ?,
        unsubscribed_at = CASE WHEN ? = 'unsubscribed' THEN COALESCE(?, datetime('now')) ELSE unsubscribed_at END,
        suppression_reason = CASE
          WHEN ? IN ('bounced', 'complained') THEN ?
          WHEN ? = 'active' THEN NULL
          ELSE suppression_reason
        END,
        resend_contact_id = COALESCE(?, resend_contact_id),
        updated_at = datetime('now')
      WHERE id = ?`,
    args: [
      status,
      status,
      options?.occurredAt ?? null,
      status,
      options?.suppressionReason ?? null,
      status,
      options?.resendContactId ?? null,
      existing.id,
    ],
  })

  return getSubscriberByNormalizedEmail(normalizedEmail)
}
