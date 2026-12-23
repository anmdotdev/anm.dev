import 'server-only'

import type { Row } from '@libsql/client'

import type { PublicComment } from '../comments'
import { ensureDb } from './client'

export interface NewComment {
  authorEmail?: string
  authorName: string
  content: string
  fingerprint: string
  parentId?: number | null
  slug: string
}

const PUBLIC_COLUMNS =
  'id, slug, parent_id, author_name, content, created_at, fingerprint = ? AS is_owner'

const toPublicComment = (row: Row): PublicComment => ({
  author_name: String(row.author_name),
  content: String(row.content),
  created_at: String(row.created_at),
  id: Number(row.id),
  is_owner: Boolean(row.is_owner),
  parent_id: row.parent_id === null ? null : Number(row.parent_id),
  slug: String(row.slug),
})

export const getComments = async (
  slug: string,
  viewerFingerprint = '',
): Promise<PublicComment[]> => {
  const db = await ensureDb()
  const { rows } = await db.execute({
    args: [viewerFingerprint, slug],
    sql: `SELECT ${PUBLIC_COLUMNS} FROM comments WHERE slug = ? ORDER BY created_at ASC, id ASC`,
  })
  return rows.map(toPublicComment)
}

/** Threads are one level deep: replying to a reply attaches to the top-level comment. */
const resolveParentId = async (slug: string, parentId?: number | null): Promise<number | null> => {
  if (!parentId) {
    return null
  }

  const db = await ensureDb()
  const { rows } = await db.execute({
    args: [parentId, slug],
    sql: 'SELECT COALESCE(parent_id, id) AS root_id FROM comments WHERE id = ? AND slug = ?',
  })
  const parent = rows.at(0)
  return parent ? Number(parent.root_id) : null
}

export const createComment = async (comment: NewComment): Promise<PublicComment> => {
  const db = await ensureDb()
  const parentId = await resolveParentId(comment.slug, comment.parentId)
  const { rows } = await db.execute({
    args: [
      comment.slug,
      parentId,
      comment.authorName,
      comment.authorEmail || null,
      comment.content,
      comment.fingerprint,
      comment.fingerprint,
    ],
    sql: `INSERT INTO comments (slug, parent_id, author_name, author_email, content, fingerprint)
      VALUES (?, ?, ?, ?, ?, ?)
      RETURNING ${PUBLIC_COLUMNS}`,
  })
  return toPublicComment(rows[0])
}

export const deleteComment = async (
  slug: string,
  id: number,
  fingerprint: string,
): Promise<boolean> => {
  const db = await ensureDb()
  const { rows } = await db.execute({
    args: [id, slug, fingerprint],
    sql: 'SELECT 1 FROM comments WHERE id = ? AND slug = ? AND fingerprint = ?',
  })

  if (rows.length === 0) {
    return false
  }

  // Replies reference their parent, so they have to go first.
  await db.batch(
    [
      { args: [id], sql: 'DELETE FROM comments WHERE parent_id = ?' },
      { args: [id], sql: 'DELETE FROM comments WHERE id = ?' },
    ],
    'write',
  )
  return true
}
