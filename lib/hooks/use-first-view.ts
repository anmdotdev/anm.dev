import type { RefObject } from 'react'
import { useEffect, useEffectEvent } from 'react'

/** Calls back once, the first time the element scrolls into view. */
export const useFirstView = (
  ref: RefObject<Element | null>,
  onFirstView: () => void,
  { rootMargin, threshold }: Pick<IntersectionObserverInit, 'rootMargin' | 'threshold'> = {},
): void => {
  const handleFirstView = useEffectEvent(onFirstView)

  useEffect(() => {
    const element = ref.current
    if (!element) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          handleFirstView()
        }
      },
      { rootMargin, threshold },
    )
    observer.observe(element)

    return () => observer.disconnect()
  }, [ref, rootMargin, threshold])
}
