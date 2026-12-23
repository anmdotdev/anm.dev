import 'server-only'

import { render, toPlainText } from '@react-email/render'
import NewsletterPostPublishedEmail from 'emails/newsletter-post-published'
import type { BlogPost } from 'lib/blog/posts'
import { getBlogPost, getBlogPosts } from 'lib/blog/posts'
import type { BlogEmailTextBlock } from 'lib/blog-distribution'
import { getRequiredBlogEmailDistribution } from 'lib/blog-distribution'
import { ensureDb } from 'lib/db/client'
import { getAbsoluteUrl } from 'lib/site'

import { getNewsletterConfig, isNewsletterConfigured } from './config'
import { getResendClient } from './resend-client'

const MAX_PREVIEW_LENGTH = 140

const SITE_TIME_ZONE = 'Asia/Kolkata'

type NewsletterCampaignKind = 'post_published'

type NewsletterCampaignStatus = 'failed' | 'pending' | 'sending' | 'sent'

interface NewsletterCampaignRow {
  created_at: string
  failure_reason: string | null
  id: number
  kind: NewsletterCampaignKind
  post_date: string
  post_slug: string
  post_title: string
  preview_text: string
  resend_broadcast_id: string | null
  sent_at: string | null
  status: NewsletterCampaignStatus
  subject: string
  updated_at: string
}

interface NewsletterCampaign {
  createdAt: string
  failureReason: string | null
  id: number
  kind: NewsletterCampaignKind
  postDate: string
  postSlug: string
  postTitle: string
  previewText: string
  resendBroadcastId: string | null
  sentAt: string | null
  status: NewsletterCampaignStatus
  subject: string
  updatedAt: string
}

interface NewsletterPostContent {
  body: BlogEmailTextBlock[]
  preview: string
  subject: string
  summary: string
}

export interface NewsletterPublishJobResult {
  createdCampaigns: number
  failedCampaigns: number
  sentCampaigns: number
  skippedPosts: number
  totalPublishedPosts: number
}

const truncate = (value: string, length: number): string => {
  const normalized = value.replace(/\s+/gu, ' ').trim()
  if (normalized.length <= length) {
    return normalized
  }

  return `${normalized.slice(0, Math.max(length - 1, 1)).trimEnd()}…`
}

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Unknown newsletter error.'

const rowToCampaign = (row: NewsletterCampaignRow): NewsletterCampaign => ({
  id: row.id,
  kind: row.kind,
  postSlug: row.post_slug,
  postTitle: row.post_title,
  postDate: row.post_date,
  subject: row.subject,
  previewText: row.preview_text,
  status: row.status,
  resendBroadcastId: row.resend_broadcast_id,
  sentAt: row.sent_at,
  failureReason: row.failure_reason,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const formatPostDate = (date: string): string =>
  new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: SITE_TIME_ZONE,
  }).format(new Date(`${date}T00:00:00+05:30`))

const buildPostContent = (post: BlogPost): NewsletterPostContent => {
  const distribution = getRequiredBlogEmailDistribution(post)
  const preview = truncate(distribution.preview, MAX_PREVIEW_LENGTH)

  return {
    body: distribution.body,
    preview,
    subject: distribution.subject,
    summary: distribution.summary,
  }
}

export const queueNewsletterCampaignForPost = async (postSlug: string): Promise<boolean> => {
  const post = getBlogPost(postSlug)
  if (!(post && !post.newsletterDisabled)) {
    return false
  }

  const { preview, subject } = buildPostContent(post)
  const db = await ensureDb()
  const result = await db.execute({
    sql: `INSERT OR IGNORE INTO newsletter_campaigns (
        kind,
        post_slug,
        post_title,
        post_date,
        subject,
        preview_text,
        status
      ) VALUES ('post_published', ?, ?, ?, ?, ?, 'pending')`,
    args: [post.slug, post.title, post.date, subject, preview],
  })

  return result.rowsAffected > 0
}

const listCampaignsToProcess = async (): Promise<NewsletterCampaign[]> => {
  const db = await ensureDb()
  const result = await db.execute({
    sql: `SELECT *
      FROM newsletter_campaigns
      WHERE status IN ('pending', 'failed')
      ORDER BY post_date ASC`,
  })

  return result.rows.map((row) => rowToCampaign(row as unknown as NewsletterCampaignRow))
}

const claimCampaign = async (campaignId: number): Promise<boolean> => {
  const db = await ensureDb()
  const result = await db.execute({
    sql: `UPDATE newsletter_campaigns
      SET status = 'sending',
        failure_reason = NULL,
        updated_at = datetime('now')
      WHERE id = ?
        AND status IN ('pending', 'failed')`,
    args: [campaignId],
  })

  return result.rowsAffected > 0
}

const markCampaignSent = async (campaignId: number, broadcastId: string): Promise<void> => {
  const db = await ensureDb()
  await db.execute({
    sql: `UPDATE newsletter_campaigns
      SET status = 'sent',
        resend_broadcast_id = ?,
        sent_at = datetime('now'),
        updated_at = datetime('now')
      WHERE id = ?`,
    args: [broadcastId, campaignId],
  })
}

const markCampaignFailed = async (campaignId: number, reason: string): Promise<void> => {
  const db = await ensureDb()
  await db.execute({
    sql: `UPDATE newsletter_campaigns
      SET status = 'failed',
        failure_reason = ?,
        updated_at = datetime('now')
      WHERE id = ?`,
    args: [reason, campaignId],
  })
}

const sendCampaign = async (campaign: NewsletterCampaign): Promise<boolean> => {
  try {
    const post = getBlogPost(campaign.postSlug)
    if (!(post && !post.newsletterDisabled)) {
      await markCampaignFailed(campaign.id, 'Post is no longer eligible for newsletter sends.')
      return false
    }

    const config = getNewsletterConfig()
    const postUrl = getAbsoluteUrl(`/blog/${post.slug}`)
    const { body, preview, summary, subject } = buildPostContent(post)
    const emailComponent = (
      <NewsletterPostPublishedEmail
        body={body}
        postDateLabel={formatPostDate(post.date)}
        postUrl={postUrl}
        preview={preview}
        readingTime={post.readingTime}
        summary={summary}
        tags={post.tags}
        title={post.title}
      />
    )
    const html = await render(emailComponent)
    const text = toPlainText(html)
    const resend = getResendClient()

    const { data, error } = await resend.broadcasts.create({
      segmentId: config.segmentId,
      from: `${config.fromName} <${config.fromEmail}>`,
      replyTo: config.replyToEmail,
      subject,
      previewText: preview,
      name: `Blog post: ${post.title}`.slice(0, 70),
      react: emailComponent,
      html,
      text,
      send: true,
    })

    if (error || !data) {
      await markCampaignFailed(campaign.id, error?.message ?? 'Unknown broadcast error.')
      return false
    }

    await markCampaignSent(campaign.id, data.id)
    return true
  } catch (error) {
    await markCampaignFailed(campaign.id, getErrorMessage(error))
    return false
  }
}

export const runNewsletterPublishJob = async (): Promise<NewsletterPublishJobResult> => {
  if (!isNewsletterConfigured()) {
    throw new Error('Newsletter is not configured.')
  }

  const publishedPosts = getBlogPosts().filter((post) => !post.newsletterDisabled)
  let createdCampaigns = 0

  for (const post of publishedPosts) {
    // biome-ignore lint/performance/noAwaitInLoops: keeps campaigns in publishing order
    if (await queueNewsletterCampaignForPost(post.slug)) {
      createdCampaigns += 1
    }
  }

  const candidates = await listCampaignsToProcess()
  let sentCampaigns = 0
  let failedCampaigns = 0

  for (const campaign of candidates) {
    // biome-ignore lint/performance/noAwaitInLoops: one broadcast at a time, to respect the email provider's rate limit
    const claimed = await claimCampaign(campaign.id)
    if (!claimed) {
      continue
    }

    const sent = await sendCampaign(campaign)
    if (sent) {
      sentCampaigns += 1
    } else {
      failedCampaigns += 1
    }
  }

  return {
    totalPublishedPosts: publishedPosts.length,
    createdCampaigns,
    sentCampaigns,
    failedCampaigns,
    skippedPosts: Math.max(0, publishedPosts.length - sentCampaigns - failedCampaigns),
  }
}

export const getCampaignByBroadcastId = async (
  broadcastId: string | undefined,
): Promise<NewsletterCampaign | null> => {
  if (!broadcastId) {
    return null
  }

  const db = await ensureDb()
  const result = await db.execute({
    sql: 'SELECT * FROM newsletter_campaigns WHERE resend_broadcast_id = ? LIMIT 1',
    args: [broadcastId],
  })
  const row = result.rows[0] as unknown as NewsletterCampaignRow | undefined

  return row ? rowToCampaign(row) : null
}
