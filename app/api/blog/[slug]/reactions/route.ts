import { getTrimmedString, readJsonObject } from 'lib/api/json-body'
import { createRequestTracker, getErrorMessage } from 'lib/api/request-tracker'
import { getBlogPost } from 'lib/blog/posts'
import { BLOG_USER_ID_HEADER } from 'lib/comments'
import { addLikes, addView, getReactions, toggleDislike } from 'lib/db/reactions'
import { NextResponse } from 'next/server'

interface RouteParams {
  params: Promise<{ slug: string }>
}

const MAX_LIKES_PER_REQUEST = 50

/** The client groups rapid clicks into one request. A missing count means a single like. */
const parseLikeCount = (value: unknown): number =>
  Number.isInteger(value) ? Math.min(Math.max(Number(value), 1), MAX_LIKES_PER_REQUEST) : 1

const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 })

export const GET = async (request: Request, { params }: RouteParams) => {
  const { slug } = await params

  if (!getBlogPost(slug)) {
    return notFound()
  }

  const reactions = await getReactions(slug, request.headers.get(BLOG_USER_ID_HEADER) ?? '')
  return NextResponse.json(reactions, { headers: { 'Cache-Control': 'private, no-cache' } })
}

export const POST = async (request: Request, { params }: RouteParams) => {
  const { slug } = await params
  const tracker = createRequestTracker(request, {
    attributes: { post_slug: slug },
    eventName: 'blog.reactions.request.completed',
    properties: { page_category: 'blog', post_slug: slug },
  })

  try {
    if (!getBlogPost(slug)) {
      return notFound()
    }

    const body = await readJsonObject(request)
    const type = getTrimmedString(body?.type)
    const fingerprint = getTrimmedString(body?.fingerprint)

    const reject = (error: string, message: string) => {
      tracker.logCompletion({
        attributes: { reaction_type: type || undefined },
        message,
        outcome: 'validation_error',
        status: 400,
      })
      return NextResponse.json({ error }, { status: 400 })
    }

    if (!type) {
      return reject('Missing type', 'Reaction request failed because type was missing')
    }

    if (type === 'view') {
      await addView(slug)
      return NextResponse.json(await getReactions(slug, fingerprint))
    }

    if (!fingerprint) {
      return reject(
        'Missing fingerprint',
        'Reaction request failed because fingerprint was missing',
      )
    }

    if (type === 'like') {
      await addLikes(slug, fingerprint, parseLikeCount(body?.count))
      return NextResponse.json(await getReactions(slug, fingerprint))
    }

    if (type === 'dislike') {
      await toggleDislike(slug, fingerprint)
      return NextResponse.json(await getReactions(slug, fingerprint))
    }

    return reject(
      'Type must be "like", "dislike", or "view"',
      'Reaction request failed because the reaction type was invalid',
    )
  } catch (error) {
    tracker.captureException(error, 'reaction_post_api')
    tracker.logCompletion({
      attributes: { error_message: getErrorMessage(error, 'reaction_request_failed') },
      message: 'Reaction request failed unexpectedly',
      outcome: 'error',
      status: 500,
    })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
