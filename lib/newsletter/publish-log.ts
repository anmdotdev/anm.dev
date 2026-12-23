import type { NewsletterPublishJobResult } from './campaigns'

/** Flattens a publish run into log attributes shared by the cron and admin endpoints. */
export const toPublishLogAttributes = (result: NewsletterPublishJobResult) => ({
  newsletter_campaigns_created: result.createdCampaigns,
  newsletter_campaigns_failed: result.failedCampaigns,
  newsletter_campaigns_sent: result.sentCampaigns,
  newsletter_posts_skipped: result.skippedPosts,
  newsletter_total_published_posts: result.totalPublishedPosts,
})
