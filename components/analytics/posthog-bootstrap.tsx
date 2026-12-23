'use client'

import { startAnalytics } from 'lib/analytics/client'
import { useEffect } from 'react'

const PostHogBootstrap = () => {
  useEffect(startAnalytics, [])

  return null
}

export default PostHogBootstrap
