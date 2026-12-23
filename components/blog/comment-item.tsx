'use client'

import type { CommentNode } from 'lib/comments'
import { formatRelativeTime } from 'lib/comments'
import { useState } from 'react'

import CommentForm from './comment-form'

interface CommentItemProps {
  comment: CommentNode
  depth: number
  onDelete: (id: number) => void
  onReplySubmit: () => void
  slug: string
}

const CommentItem = ({ comment, slug, depth, onReplySubmit, onDelete }: CommentItemProps) => {
  const [showReply, setShowReply] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleReplySubmit = () => {
    setShowReply(false)
    onReplySubmit()
  }

  const handleDelete = () => {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    onDelete(comment.id)
    setConfirmDelete(false)
  }

  return (
    <div
      className={
        depth > 0 ? 'border-gray-lighter dark:border-dark-border ml-6 border-l-2 pl-4 sm:ml-8' : ''
      }
    >
      <div className="py-3">
        <div className="mb-1 flex items-center gap-2">
          <span className="dark:text-dark-text text-xs font-medium text-black">
            {comment.author_name}
          </span>
          <time
            className="text-gray dark:text-dark-text-muted text-xs"
            dateTime={comment.created_at}
          >
            {formatRelativeTime(comment.created_at)}
          </time>
        </div>
        <p className="text-gray-darker dark:text-dark-text-secondary text-sm leading-relaxed whitespace-pre-wrap">
          {comment.content}
        </p>
        <div className="mt-1 flex items-center gap-3">
          {depth === 0 ? (
            <button
              aria-controls={`reply-form-${comment.id}`}
              aria-expanded={showReply}
              className="text-gray dark:text-dark-text-muted dark:hover:text-dark-text text-xs transition-colors hover:text-black"
              onClick={() => setShowReply(!showReply)}
              type="button"
            >
              {showReply ? 'Cancel' : 'Reply'}
            </button>
          ) : null}
          {comment.is_owner ? (
            <button
              className="text-gray hover:text-error-dark dark:text-dark-text-muted dark:hover:text-error-light text-xs transition-colors"
              onClick={handleDelete}
              type="button"
            >
              {confirmDelete ? 'Confirm delete' : 'Delete'}
            </button>
          ) : null}
          {confirmDelete ? (
            <button
              className="text-gray dark:text-dark-text-muted dark:hover:text-dark-text text-xs transition-colors hover:text-black"
              onClick={() => setConfirmDelete(false)}
              type="button"
            >
              Cancel
            </button>
          ) : null}
        </div>
        {showReply ? (
          <div className="mt-3" id={`reply-form-${comment.id}`}>
            <CommentForm
              autoFocus
              onCancel={() => setShowReply(false)}
              onSubmit={handleReplySubmit}
              parentId={comment.id}
              slug={slug}
            />
          </div>
        ) : null}
      </div>
      {comment.replies.length > 0 ? (
        <div>
          {comment.replies.map((reply) => (
            <CommentItem
              comment={reply}
              depth={depth + 1}
              key={reply.id}
              onDelete={onDelete}
              onReplySubmit={onReplySubmit}
              slug={slug}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

export default CommentItem
