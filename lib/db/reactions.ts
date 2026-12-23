import 'server-only'

import { ensureDb } from './client'

export interface Reactions {
  dislikes: number
  likes: number
  /** Whether the visitor asking has an active dislike. */
  userDisliked: boolean
  views: number
}

export const getReactions = async (slug: string, fingerprint: string): Promise<Reactions> => {
  const db = await ensureDb()
  const { rows } = await db.execute({
    args: [slug, slug, slug, slug, fingerprint],
    sql: `SELECT
        (SELECT COUNT(*) FROM reactions WHERE slug = ? AND type = 'like') AS likes,
        (SELECT COUNT(*) FROM reactions WHERE slug = ? AND type = 'dislike') AS dislikes,
        (SELECT COUNT(*) FROM blog_views WHERE slug = ?) AS views,
        EXISTS (
          SELECT 1 FROM reactions WHERE slug = ? AND type = 'dislike' AND fingerprint = ?
        ) AS user_disliked`,
  })
  const [row] = rows

  return {
    dislikes: Number(row.dislikes),
    likes: Number(row.likes),
    userDisliked: Boolean(row.user_disliked),
    views: Number(row.views),
  }
}

export const addLikes = async (slug: string, fingerprint: string, count: number): Promise<void> => {
  const db = await ensureDb()
  await db.batch(
    Array.from({ length: count }, () => ({
      args: [slug, fingerprint],
      sql: "INSERT INTO reactions (slug, type, fingerprint) VALUES (?, 'like', ?)",
    })),
    'write',
  )
}

export const addView = async (slug: string): Promise<void> => {
  const db = await ensureDb()
  await db.execute({ args: [slug], sql: 'INSERT INTO blog_views (slug) VALUES (?)' })
}

export const toggleDislike = async (slug: string, fingerprint: string): Promise<void> => {
  const db = await ensureDb()
  const { rowsAffected } = await db.execute({
    args: [slug, fingerprint],
    sql: "DELETE FROM reactions WHERE slug = ? AND type = 'dislike' AND fingerprint = ?",
  })

  if (rowsAffected === 0) {
    await db.execute({
      args: [slug, fingerprint],
      sql: "INSERT INTO reactions (slug, type, fingerprint) VALUES (?, 'dislike', ?)",
    })
  }
}
