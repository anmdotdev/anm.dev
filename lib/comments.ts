/** Shared by the comments API and its client, so the two cannot disagree. */
export const COMMENT_LIMITS = { content: 2000, name: 50 } as const

/**
 * Identifies the viewer so the API can flag their own comments. Sent as a
 * header because it doubles as the delete credential and URLs end up in logs.
 */
export const BLOG_USER_ID_HEADER = 'x-blog-user-id'

/**
 * The only comment shape that may leave the server. A commenter's email is
 * private, and their id is what authorizes deleting a comment, so both stay out.
 */
export interface PublicComment {
  author_name: string
  content: string
  created_at: string
  id: number
  is_owner: boolean
  parent_id: number | null
  slug: string
}

export interface CommentNode extends PublicComment {
  replies: CommentNode[]
}

export const buildCommentTree = (comments: PublicComment[]): CommentNode[] => {
  const map = new Map<number, CommentNode>()
  const roots: CommentNode[] = []

  for (const comment of comments) {
    map.set(comment.id, { ...comment, replies: [] })
  }

  for (const comment of comments) {
    const node = map.get(comment.id)
    if (!node) {
      continue
    }
    if (comment.parent_id && map.has(comment.parent_id)) {
      map.get(comment.parent_id)?.replies.push(node)
    } else {
      roots.push(node)
    }
  }

  return roots
}

/** The database stores UTC timestamps without a timezone suffix. */
export const formatRelativeTime = (dateStr: string): string => {
  const date = new Date(dateStr.endsWith('Z') ? dateStr : `${dateStr}Z`)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) {
    return 'just now'
  }
  if (diffMin < 60) {
    return `${diffMin}m ago`
  }
  if (diffHour < 24) {
    return `${diffHour}h ago`
  }
  if (diffDay < 30) {
    return `${diffDay}d ago`
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
