'use client'

import { subscribeToArticleProgress } from 'lib/article-progress'
import { useEffect, useRef } from 'react'

const ReadingProgress = () => {
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(
    () =>
      subscribeToArticleProgress((percent) => {
        const bar = barRef.current
        if (bar) {
          bar.style.transform = `scaleX(${percent / 100})`
          bar.ariaValueNow = String(Math.round(percent))
        }
      }),
    [],
  )

  return (
    <div
      aria-label="Reading progress"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={0}
      className="dark:bg-dark-text fixed top-0 left-0 z-50 h-0.5 w-full origin-left bg-black"
      ref={barRef}
      role="progressbar"
      style={{ transform: 'scaleX(0)' }}
    />
  )
}

export default ReadingProgress
