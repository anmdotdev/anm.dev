import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { createRequestTracker } from 'lib/api/request-tracker'
import { getBlogPosts } from 'lib/blog/posts'
import { getSearchTerms, searchPosts } from 'lib/blog/search'
import { getAbsoluteUrl } from 'lib/site'
import type { NextRequest } from 'next/server'

export const GET = (request: NextRequest) => {
  const tracker = createRequestTracker(request, {
    eventName: 'search.request.completed',
    properties: { page_category: 'website' },
  })
  const query = request.nextUrl.searchParams.get('q')?.trim().toLowerCase()

  if (!query) {
    tracker.logCompletion({
      message: 'Search request rejected because query parameter was missing',
      outcome: 'validation_error',
      status: 400,
    })
    return Response.json({ error: 'Missing query parameter "q"', results: [] }, { status: 400 })
  }

  const terms = getSearchTerms(query)
  const results = searchPosts(getBlogPosts(), terms).map(({ post, score }) => ({
    title: post.title,
    slug: post.slug,
    url: getAbsoluteUrl(`/blog/${post.slug}`),
    summary: post.summary,
    date: post.date,
    readingTime: post.readingTime,
    tags: post.tags,
    markdownUrl: getAbsoluteUrl(`/api/blog/${post.slug}/raw`),
    score,
  }))

  tracker.captureEvent(ANALYTICS_EVENTS.siteSearchPerformed, {
    has_results: results.length > 0,
    query_length: query.length,
    query_term_count: terms.length,
    results_count: results.length,
    search_surface: 'public_api',
  })
  tracker.logCompletion({
    attributes: { query_term_count: terms.length, results_count: results.length },
    message: 'Search request completed successfully',
    outcome: 'success',
    status: 200,
  })

  return Response.json(
    { query, count: results.length, results },
    // Results are identical for everyone, so the CDN can answer repeated queries.
    { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' } },
  )
}
