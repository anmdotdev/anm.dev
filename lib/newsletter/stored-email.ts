import { readStorage, removeStorage, writeStorage } from '../browser-storage'

const STORAGE_KEY = 'anm-newsletter-email'

/** Browser only, so call it from an effect or an event handler. */
export const getStoredNewsletterEmail = (): string => readStorage(STORAGE_KEY)?.trim() ?? ''

export const setStoredNewsletterEmail = (email: string): void => {
  const trimmedEmail = email.trim()

  if (trimmedEmail) {
    writeStorage(STORAGE_KEY, trimmedEmail)
  } else {
    removeStorage(STORAGE_KEY)
  }
}
