import 'server-only'

import { ensureDb } from 'lib/db/client'

import { generateToken, hashValue } from './crypto'
import type { NewsletterSubscriber, NewsletterSubscriberStatus } from './subscribers'
import { rowToSubscriber } from './subscribers'

const CONFIRM_TOKEN_TTL_HOURS = 24 * 7

type NewsletterTokenType = 'confirm' | 'manage' | 'unsubscribe'

interface NewsletterTokenLookupRow {
  subscriber_confirmed_at: string | null
  subscriber_created_at: string
  subscriber_email: string
  subscriber_email_normalized: string
  subscriber_id: number
  subscriber_resend_contact_id: string | null
  subscriber_source: string
  subscriber_status: NewsletterSubscriberStatus
  subscriber_suppression_reason: string | null
  subscriber_unsubscribed_at: string | null
  subscriber_updated_at: string
  token_expires_at: string
  token_hash: string
  token_id: number
  token_type: NewsletterTokenType
  token_used_at: string | null
}

interface NewsletterTokenRecord {
  expiresAt: string
  hash: string
  id: number
  subscriber: NewsletterSubscriber
  type: NewsletterTokenType
  usedAt: string | null
}

const tokenRowToRecord = (row: NewsletterTokenLookupRow): NewsletterTokenRecord => ({
  id: row.token_id,
  type: row.token_type,
  hash: row.token_hash,
  expiresAt: row.token_expires_at,
  usedAt: row.token_used_at,
  subscriber: rowToSubscriber({
    id: row.subscriber_id,
    email: row.subscriber_email,
    email_normalized: row.subscriber_email_normalized,
    source: row.subscriber_source,
    status: row.subscriber_status,
    resend_contact_id: row.subscriber_resend_contact_id,
    confirmed_at: row.subscriber_confirmed_at,
    unsubscribed_at: row.subscriber_unsubscribed_at,
    suppression_reason: row.subscriber_suppression_reason,
    created_at: row.subscriber_created_at,
    updated_at: row.subscriber_updated_at,
  }),
})

const createTokenExpiry = (hours: number): string => {
  const expiresAt = new Date()
  expiresAt.setHours(expiresAt.getHours() + hours)
  return expiresAt.toISOString()
}

export const issueConfirmationToken = async (subscriberId: number): Promise<string> => {
  const db = await ensureDb()
  const rawToken = generateToken()
  const tokenHash = hashValue(rawToken)

  await db.execute({
    sql: `UPDATE newsletter_tokens
      SET used_at = datetime('now')
      WHERE subscriber_id = ?
        AND type = 'confirm'
        AND used_at IS NULL`,
    args: [subscriberId],
  })

  await db.execute({
    sql: `INSERT INTO newsletter_tokens (subscriber_id, type, token_hash, expires_at)
      VALUES (?, 'confirm', ?, ?)`,
    args: [subscriberId, tokenHash, createTokenExpiry(CONFIRM_TOKEN_TTL_HOURS)],
  })

  return rawToken
}

/**
 * A used token still resolves while its subscriber is active, so opening the link twice (or after
 * a mail scanner did) reads as "already confirmed". It cannot re-subscribe someone who has left.
 */
export const getConfirmationTokenRecord = async (
  rawToken: string,
): Promise<NewsletterTokenRecord | null> => {
  const db = await ensureDb()
  const tokenHash = hashValue(rawToken)

  const result = await db.execute({
    sql: `SELECT
        t.id AS token_id,
        t.type AS token_type,
        t.token_hash,
        t.expires_at AS token_expires_at,
        t.used_at AS token_used_at,
        s.id AS subscriber_id,
        s.email AS subscriber_email,
        s.email_normalized AS subscriber_email_normalized,
        s.source AS subscriber_source,
        s.status AS subscriber_status,
        s.resend_contact_id AS subscriber_resend_contact_id,
        s.confirmed_at AS subscriber_confirmed_at,
        s.unsubscribed_at AS subscriber_unsubscribed_at,
        s.suppression_reason AS subscriber_suppression_reason,
        s.created_at AS subscriber_created_at,
        s.updated_at AS subscriber_updated_at
      FROM newsletter_tokens t
      INNER JOIN newsletter_subscribers s ON s.id = t.subscriber_id
      WHERE t.token_hash = ?
        AND t.type = 'confirm'
        AND (t.used_at IS NULL OR s.status = 'active')
        AND t.expires_at >= datetime('now')
      LIMIT 1`,
    args: [tokenHash],
  })

  const row = result.rows[0] as unknown as NewsletterTokenLookupRow | undefined
  return row ? tokenRowToRecord(row) : null
}

export const markTokenUsed = async (tokenId: number): Promise<void> => {
  const db = await ensureDb()
  await db.execute({
    sql: `UPDATE newsletter_tokens
      SET used_at = datetime('now')
      WHERE id = ?`,
    args: [tokenId],
  })
}
