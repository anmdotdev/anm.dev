import type { Metadata } from 'next'

import { OG_IMAGE_SIZE } from './og-image-size'
import { AUTHOR_NAME, getAbsoluteUrl, SITE_NAME, TWITTER_HANDLE } from './site'

interface PageMetadataOptions {
  /** Extra Open Graph fields for articles. Everything else is a plain website page. */
  article?: {
    modifiedTime: string
    publishedTime: string
    section: string
    tags: string[]
  }
  description: string
  imageAlt: string
  /** Site-relative path, which is also the canonical URL. */
  path: string
  socialDescription?: string
  socialTitle?: string
  title: string
}

/** Builds title, canonical, Open Graph and Twitter metadata from a single description of a page. */
export const createPageMetadata = ({
  article,
  description,
  imageAlt,
  path,
  socialDescription = description,
  title,
  socialTitle = title,
}: PageMetadataOptions): Metadata => {
  const images = [
    {
      alt: imageAlt,
      ...OG_IMAGE_SIZE,
      type: 'image/png',
      url: getAbsoluteUrl(`${path}/opengraph-image`),
    },
  ]

  return {
    alternates: { canonical: path },
    description,
    openGraph: {
      description: socialDescription,
      images,
      locale: 'en_US',
      siteName: SITE_NAME,
      title: socialTitle,
      url: getAbsoluteUrl(path),
      ...(article ? { authors: [AUTHOR_NAME], type: 'article', ...article } : { type: 'website' }),
    },
    title,
    twitter: {
      card: 'summary_large_image',
      creator: TWITTER_HANDLE,
      description: socialDescription,
      images,
      site: TWITTER_HANDLE,
      title: socialTitle,
    },
  }
}
