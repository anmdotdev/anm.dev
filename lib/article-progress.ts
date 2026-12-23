type ProgressListener = (percent: number) => void

const listeners = new Set<ProgressListener>()
let frameId: number | null = null

const getArticleProgress = (): number => {
  const article = document.querySelector('article')
  if (!article) {
    return 0
  }

  const { height, top } = article.getBoundingClientRect()
  const scrollableDistance = Math.max(height - window.innerHeight, 1)
  return Math.min(Math.max((-top / scrollableDistance) * 100, 0), 100)
}

const notifyListeners = (): void => {
  frameId = null
  const progress = getArticleProgress()

  for (const listener of listeners) {
    listener(progress)
  }
}

const scheduleUpdate = (): void => {
  frameId ??= window.requestAnimationFrame(notifyListeners)
}

/**
 * Reports how much of the article has been scrolled past, from 0 to 100. All
 * subscribers share one listener and one layout read per frame.
 */
export const subscribeToArticleProgress = (listener: ProgressListener): (() => void) => {
  if (listeners.size === 0) {
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate, { passive: true })
  }

  listeners.add(listener)
  scheduleUpdate()

  return () => {
    listeners.delete(listener)

    if (listeners.size === 0) {
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)

      if (frameId !== null) {
        window.cancelAnimationFrame(frameId)
        frameId = null
      }
    }
  }
}
