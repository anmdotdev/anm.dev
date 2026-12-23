import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { getTrimmedString, readJsonObject } from 'lib/api/json-body'
import { createRequestTracker, getErrorMessage } from 'lib/api/request-tracker'
import { getBlogPost } from 'lib/blog/posts'
import { BLOG_USER_ID_HEADER, COMMENT_LIMITS } from 'lib/comments'
import { createComment, deleteComment, getComments } from 'lib/db/comments'
import { NextResponse } from 'next/server'

interface RouteParams {
  params: Promise<{ slug: string }>
}

interface CommentInput {
  authorEmail?: string
  authorName: string
  content: string
  fingerprint: string
  parentId: number | null
}

interface ValidationFailure {
  code: string
  error: string
  message: string
}

const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 })

const parseComment = (body: Record<string, unknown> | null): CommentInput => ({
  authorEmail: getTrimmedString(body?.authorEmail) || undefined,
  authorName: getTrimmedString(body?.authorName),
  content: getTrimmedString(body?.content),
  fingerprint: getTrimmedString(body?.fingerprint),
  parentId: Number.isInteger(body?.parentId) ? Number(body?.parentId) : null,
})

const validateComment = ({
  authorName,
  content,
  fingerprint,
}: CommentInput): ValidationFailure | null => {
  if (!(authorName && content && fingerprint)) {
    return {
      code: 'missing_required_fields',
      error: 'Missing required fields',
      message: 'Comment request failed because required fields were missing',
    }
  }

  if (authorName.length > COMMENT_LIMITS.name) {
    return {
      code: 'invalid_name_length',
      error: `Name must be 1-${COMMENT_LIMITS.name} characters`,
      message: 'Comment request failed because the author name length was invalid',
    }
  }

  if (content.length > COMMENT_LIMITS.content) {
    return {
      code: 'invalid_content_length',
      error: `Comment must be 1-${COMMENT_LIMITS.content} characters`,
      message: 'Comment request failed because the comment length was invalid',
    }
  }

  return null
}

export const GET = async (request: Request, { params }: RouteParams) => {
  const { slug } = await params

  if (!getBlogPost(slug)) {
    return notFound()
  }

  const comments = await getComments(slug, request.headers.get(BLOG_USER_ID_HEADER) ?? '')
  return NextResponse.json(
    { comments, count: comments.length },
    { headers: { 'Cache-Control': 'private, no-cache' } },
  )
}

export const POST = async (request: Request, { params }: RouteParams) => {
  const { slug } = await params
  const tracker = createRequestTracker(request, {
    attributes: { post_slug: slug },
    eventName: 'blog.comments.request.completed',
    properties: { page_category: 'blog', post_slug: slug },
  })

  try {
    if (!getBlogPost(slug)) {
      return notFound()
    }

    const input = parseComment(await readJsonObject(request))
    const isReply = input.parentId !== null
    const failure = validateComment(input)

    if (failure) {
      tracker.captureEvent(ANALYTICS_EVENTS.blogCommentSubmissionFailed, {
        error_message: failure.code,
        is_reply: isReply,
      })
      tracker.logCompletion({
        attributes: { is_reply: isReply },
        message: failure.message,
        outcome: 'validation_error',
        status: 400,
      })
      return NextResponse.json({ error: failure.error }, { status: 400 })
    }

    const comment = await createComment({ slug, ...input })
    const details = { has_email: Boolean(input.authorEmail), is_reply: isReply }

    tracker.captureEvent(ANALYTICS_EVENTS.blogCommentSubmitted, details)
    tracker.logCompletion({
      attributes: details,
      message: 'Comment request completed successfully',
      outcome: 'success',
      status: 201,
    })
    return NextResponse.json(comment, { status: 201 })
  } catch (error) {
    tracker.captureException(error, 'comment_post_api')
    tracker.logCompletion({
      attributes: { error_message: getErrorMessage(error, 'comment_post_failed') },
      message: 'Comment request failed unexpectedly',
      outcome: 'error',
      status: 500,
    })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export const DELETE = async (request: Request, { params }: RouteParams) => {
  const { slug } = await params
  const tracker = createRequestTracker(request, {
    attributes: { post_slug: slug },
    eventName: 'blog.comments.delete.request.completed',
    properties: { page_category: 'blog', post_slug: slug },
  })

  try {
    if (!getBlogPost(slug)) {
      return notFound()
    }

    const body = await readJsonObject(request)
    const id = Number(body?.id)
    const fingerprint = getTrimmedString(body?.fingerprint)

    if (!(Number.isInteger(id) && id > 0 && fingerprint)) {
      tracker.logCompletion({
        message: 'Comment delete request failed because the id or fingerprint was missing',
        outcome: 'validation_error',
        status: 400,
      })
      return NextResponse.json({ error: 'Missing id or fingerprint' }, { status: 400 })
    }

    if (!(await deleteComment(slug, id, fingerprint))) {
      tracker.logCompletion({
        message:
          'Comment delete request was rejected because the comment was not found or authorized',
        outcome: 'forbidden',
        status: 403,
      })
      return NextResponse.json({ error: 'Comment not found or not authorized' }, { status: 403 })
    }

    tracker.captureEvent(ANALYTICS_EVENTS.blogCommentDeleted)
    tracker.logCompletion({
      message: 'Comment delete request completed successfully',
      outcome: 'success',
      status: 200,
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    tracker.captureException(error, 'comment_delete_api')
    tracker.logCompletion({
      attributes: { error_message: getErrorMessage(error, 'comment_delete_failed') },
      message: 'Comment delete request failed unexpectedly',
      outcome: 'error',
      status: 500,
    })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
