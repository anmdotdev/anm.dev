'use client'

import { captureAnalyticsEvent, getAnalyticsHeaders } from 'lib/analytics/client'
import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { getBlogUser, updateBlogUser } from 'lib/blog-user'
import { COMMENT_LIMITS } from 'lib/comments'
import { useEffect, useRef, useState } from 'react'

const SUBMIT_ERROR = 'Your comment could not be posted. Please try again.'

interface CommentFormProps {
  autoFocus?: boolean
  onCancel?: () => void
  onSubmit: () => void
  parentId?: number
  slug: string
}

const CommentForm = ({ slug, parentId, onSubmit, onCancel, autoFocus }: CommentFormProps) => {
  const [content, setContent] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [showEmail, setShowEmail] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const formId = parentId ?? 'root'
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const user = getBlogUser()
    setName(user.name)
    setEmail(user.email)
    if (user.email) {
      setShowEmail(true)
    }
  }, [])

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [autoFocus])

  const handleSubmit = async () => {
    if (!content.trim() || submitting) {
      return
    }
    setSubmitting(true)
    setError(null)

    const user = getBlogUser()
    const authorName = name.trim() || user.name
    updateBlogUser({ email: email.trim(), name: authorName })

    try {
      const response = await fetch(`/api/blog/${slug}/comments`, {
        body: JSON.stringify({
          authorEmail: email.trim() || undefined,
          authorName,
          content: content.trim(),
          fingerprint: user.id,
          parentId,
        }),
        headers: { 'Content-Type': 'application/json', ...getAnalyticsHeaders() },
        method: 'POST',
      })

      if (response.ok) {
        setContent('')
        onSubmit()
      } else {
        setError(SUBMIT_ERROR)
      }
    } catch {
      captureAnalyticsEvent(ANALYTICS_EVENTS.blogCommentSubmissionFailed, {
        error_message: 'network_error',
        is_reply: Boolean(parentId),
        post_slug: slug,
      })
      setError(SUBMIT_ERROR)
    }

    setSubmitting(false)
  }

  const submitLabel = parentId ? 'Reply' : 'Post comment'

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSubmit()
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label
          className="text-gray dark:text-dark-text-muted flex items-center gap-1.5 text-xs"
          htmlFor={`comment-name-${formId}`}
        >
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 3a4 4 0 100 8 4 4 0 000-8z"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
            />
          </svg>
          Posting as
        </label>
        <input
          autoComplete="nickname"
          className="border-gray-lighter placeholder:text-gray dark:border-dark-border dark:bg-dark-surface dark:text-dark-text dark:placeholder:text-dark-text-muted w-full rounded-md border bg-white px-3 py-1.5 text-xs text-black sm:w-48"
          data-ph-no-capture="true"
          id={`comment-name-${formId}`}
          maxLength={COMMENT_LIMITS.name}
          name="authorName"
          onChange={(e) => setName(e.target.value)}
          placeholder="Display name"
          type="text"
          value={name}
        />
        {showEmail ? (
          <>
            <label className="sr-only" htmlFor={`comment-email-${formId}`}>
              Email (optional)
            </label>
            <input
              autoComplete="email"
              className="border-gray-lighter placeholder:text-gray dark:border-dark-border dark:bg-dark-surface dark:text-dark-text dark:placeholder:text-dark-text-muted w-full rounded-md border bg-white px-3 py-1.5 text-xs text-black sm:w-56"
              data-ph-no-capture="true"
              id={`comment-email-${formId}`}
              name="authorEmail"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (optional, not displayed)"
              type="email"
              value={email}
            />
          </>
        ) : (
          <button
            aria-label="Add email address (optional)"
            className="text-gray dark:hover:text-dark-text shrink-0 text-xs hover:text-black"
            onClick={() => setShowEmail(true)}
            type="button"
          >
            + email
          </button>
        )}
      </div>

      <div>
        <label className="sr-only" htmlFor={`comment-content-${formId}`}>
          Comment
        </label>
        <textarea
          className="border-gray-lighter placeholder:text-gray focus:border-gray-light dark:border-dark-border dark:bg-dark-surface dark:text-dark-text dark:focus:border-dark-border-highlight dark:placeholder:text-dark-text-muted w-full resize-none rounded-lg border bg-white px-3 py-2 text-sm text-black focus:outline-none"
          data-ph-no-capture="true"
          id={`comment-content-${formId}`}
          maxLength={COMMENT_LIMITS.content}
          name="content"
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={parentId ? 'Write a reply...' : 'Join the discussion...'}
          ref={textareaRef}
          rows={parentId ? 2 : 3}
          value={content}
        />
        <div className="mt-1 flex items-center justify-between">
          <span className="text-gray dark:text-dark-text-muted text-xs">
            {content.length}/{COMMENT_LIMITS.content}
          </span>
          <div className="flex items-center gap-2">
            {onCancel ? (
              <button
                className="text-gray-dark dark:text-dark-text-muted dark:hover:text-dark-text rounded-md px-3 py-1.5 text-xs transition-colors hover:text-black"
                onClick={onCancel}
                type="button"
              >
                Cancel
              </button>
            ) : null}
            <button
              className="border-gray-lighter hover:bg-gray-lightest dark:border-dark-border dark:bg-dark-surface dark:text-dark-text dark:hover:bg-dark-surface-hover rounded-md border bg-white px-3 py-1.5 text-xs font-medium text-black transition-colors disabled:opacity-50"
              disabled={!content.trim() || submitting}
              onClick={handleSubmit}
              type="button"
            >
              {submitting ? 'Posting...' : submitLabel}
            </button>
          </div>
        </div>
        {error ? (
          <p className="text-error-dark dark:text-error-light mt-2 text-xs" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  )
}

export default CommentForm
