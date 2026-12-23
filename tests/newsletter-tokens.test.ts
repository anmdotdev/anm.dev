import { expect, test } from 'bun:test'

import { ensureDb } from 'lib/db/client'
import { updateSubscriberStatus } from 'lib/newsletter/subscribers'
import {
  getConfirmationTokenRecord,
  issueConfirmationToken,
  markTokenUsed,
} from 'lib/newsletter/tokens'

const createPendingSubscriber = async (email: string): Promise<number> => {
  const db = await ensureDb()
  const result = await db.execute({
    sql: `INSERT INTO newsletter_subscribers (email, email_normalized, status)
      VALUES (?, ?, 'pending')`,
    args: [email, email],
  })
  return Number(result.lastInsertRowid)
}

test('a used confirmation link keeps working only while its subscriber is active', async () => {
  const email = 'reader@example.com'
  const token = await issueConfirmationToken(await createPendingSubscriber(email))

  const record = await getConfirmationTokenRecord(token)
  if (!record) {
    throw new Error('Expected a fresh token to resolve.')
  }
  await markTokenUsed(record.id)
  expect(await getConfirmationTokenRecord(token)).toBeNull()

  await updateSubscriberStatus(email, 'active')
  expect((await getConfirmationTokenRecord(token))?.subscriber.status).toBe('active')

  await updateSubscriberStatus(email, 'unsubscribed')
  expect(await getConfirmationTokenRecord(token)).toBeNull()
})
