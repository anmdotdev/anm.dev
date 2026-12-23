'use client'

import { getAnalyticsHeaders } from 'lib/analytics/client'
import { getBlogUser } from 'lib/blog-user'
import type { PublicComment } from 'lib/comments'
import { BLOG_USER_ID_HEADER, buildCommentTree } from 'lib/comments'
import { useFirstView } from 'lib/hooks/use-first-view'
import { useRef, useState } from 'react'

import CommentForm from './comment-form'
import CommentItem from './comment-item'

/** Starts loading comments a little before they scroll into view. */
const PRELOAD_MARGIN = '800px'

interface CommentsProps {
  slug: string
}

const Comments = ({ slug }: CommentsProps) => {
  const [comments, setComments] = useState<PublicComment[]>([])
  const [status, setStatus] = useState<'error' | 'idle' | 'ready'>('idle')
  const sectionRef = useRef<HTMLElement>(null)
  const url = `/api/blog/${slug}/comments`

  const loadComments = async () => {
    try {
      const response = await fetch(url, { headers: { [BLOG_USER_ID_HEADER]: getBlogUser().id } })
      if (!response.ok) {
        throw new Error(`Loading comments failed with status ${response.status}`)
      }

      const data = (await response.json()) as { comments: PublicComment[] }
      setComments(data.comments)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }

  const deleteComment = async (id: number) => {
    try {
      await fetch(url, {
        body: JSON.stringify({ fingerprint: getBlogUser().id, id }),
        headers: { 'Content-Type': 'application/json', ...getAnalyticsHeaders() },
        method: 'DELETE',
      })
    } catch {
      // The reload below shows that the comment is still there.
    }

    await loadComments()
  }

  useFirstView(sectionRef, loadComments, { rootMargin: PRELOAD_MARGIN })

  const tree = buildCommentTree(comments)

  return (
    <section
      className="border-gray-lighter dark:border-dark-border mt-10 border-t pt-8"
      ref={sectionRef}
    >
      <h2 className="dark:text-dark-text mb-6 text-sm font-semibold text-black">
        Discussion{' '}
        {comments.length > 0 ? (
          <span className="text-gray dark:text-dark-text-muted font-normal">
            ({comments.length})
          </span>
        ) : null}
      </h2>

      <CommentForm onSubmit={loadComments} slug={slug} />

      {status === 'error' ? (
        <p className="text-gray dark:text-dark-text-muted mt-6 text-center text-xs" role="alert">
          Comments could not be loaded.{' '}
          <button className="underline" onClick={loadComments} type="button">
            Try again
          </button>
        </p>
      ) : null}

      {status === 'ready' && tree.length === 0 ? (
        <p className="text-gray dark:text-dark-text-muted mt-6 text-center text-xs">
          No comments yet. Be the first to join the discussion.
        </p>
      ) : null}

      {tree.length > 0 ? (
        <div className="divide-gray-lighter dark:divide-dark-border mt-6 divide-y">
          {tree.map((comment) => (
            <CommentItem
              comment={comment}
              depth={0}
              key={comment.id}
              onDelete={deleteComment}
              onReplySubmit={loadComments}
              slug={slug}
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

export default Comments
