'use client'

import { getAnalyticsHeaders } from 'lib/analytics/client'
import { getBlogUser } from 'lib/blog-user'
import { BLOG_USER_ID_HEADER } from 'lib/comments'
import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

export type ReactionType = 'like' | 'dislike'

interface ReactionState {
  dislikes: number
  likes: number
  userDisliked: boolean
  views: number
}

interface ReactionsContextValue extends ReactionState {
  react: (type: ReactionType) => void
}

const LIKE_BATCH_DELAY_MS = 500
const INITIAL_STATE: ReactionState = { dislikes: 0, likes: 0, userDisliked: false, views: 0 }

const ReactionsContext = createContext<ReactionsContextValue | null>(null)
const recordedViews = new Set<string>()

/** Identifies one history entry, so reloads and back navigation do not count as new views. */
const getViewKey = (slug: string): string => {
  const historyState = window.history.state ?? {}
  let viewId = historyState.__anmBlogViewId as string | undefined

  if (!viewId) {
    viewId = crypto.randomUUID()
    window.history.replaceState(
      { ...historyState, __anmBlogViewId: viewId },
      '',
      window.location.href,
    )
  }

  return `${slug}:${viewId}`
}

const requestReactions = async (
  slug: string,
  body?: Record<string, number | string>,
): Promise<ReactionState | null> => {
  const url = `/api/blog/${slug}/reactions`
  const userId = getBlogUser().id

  try {
    const response = body
      ? await fetch(url, {
          body: JSON.stringify({ fingerprint: userId, ...body }),
          headers: { 'Content-Type': 'application/json', ...getAnalyticsHeaders() },
          // Lets a reaction finish sending even if the visitor leaves right after it.
          keepalive: true,
          method: 'POST',
        })
      : await fetch(url, { headers: { [BLOG_USER_ID_HEADER]: userId } })

    return response.ok ? ((await response.json()) as ReactionState) : null
  } catch {
    return null
  }
}

interface ReactionsProviderProps {
  children: ReactNode
  slug: string
}

export const ReactionsProvider = ({ slug, children }: ReactionsProviderProps) => {
  const [state, setState] = useState(INITIAL_STATE)
  const pendingLikes = useRef(0)
  const likeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  /** Shows the server's counts, plus any likes that have not been sent yet. */
  const sync = useCallback(
    async (body?: Record<string, number | string>): Promise<boolean> => {
      const next = await requestReactions(slug, body)
      if (next) {
        setState({ ...next, likes: next.likes + pendingLikes.current })
      }
      return next !== null
    },
    [slug],
  )

  const sendLikes = useCallback(async () => {
    const count = pendingLikes.current
    if (count === 0) {
      return
    }

    pendingLikes.current = 0
    if (!(await sync({ count, type: 'like' }))) {
      setState((current) => ({ ...current, likes: Math.max(current.likes - count, 0) }))
    }
  }, [sync])

  useEffect(() => {
    const loadReactions = async () => {
      const viewKey = getViewKey(slug)
      if (recordedViews.has(viewKey)) {
        await sync()
        return
      }

      // Recording a view also returns the counts, which saves a second request.
      recordedViews.add(viewKey)
      if (!(await sync({ type: 'view' }))) {
        recordedViews.delete(viewKey)
      }
    }

    loadReactions()
  }, [slug, sync])

  useEffect(() => {
    window.addEventListener('pagehide', sendLikes)

    return () => {
      window.removeEventListener('pagehide', sendLikes)
      if (likeTimer.current) {
        clearTimeout(likeTimer.current)
      }
      sendLikes()
    }
  }, [sendLikes])

  const react = useCallback(
    async (type: ReactionType) => {
      if (type === 'like') {
        pendingLikes.current += 1
        setState((current) => ({ ...current, likes: current.likes + 1 }))

        if (likeTimer.current) {
          clearTimeout(likeTimer.current)
        }
        likeTimer.current = setTimeout(sendLikes, LIKE_BATCH_DELAY_MS)
        return
      }

      const toggleDislike = () =>
        setState((current) => ({
          ...current,
          dislikes: Math.max(current.dislikes + (current.userDisliked ? -1 : 1), 0),
          userDisliked: !current.userDisliked,
        }))

      toggleDislike()
      if (!(await sync({ type: 'dislike' }))) {
        toggleDislike()
      }
    },
    [sendLikes, sync],
  )

  const value = useMemo(() => ({ ...state, react }), [state, react])

  return <ReactionsContext value={value}>{children}</ReactionsContext>
}

export const useReactions = (): ReactionsContextValue => {
  const context = useContext(ReactionsContext)
  if (!context) {
    throw new Error('Reactions must be used within ReactionsProvider')
  }
  return context
}
