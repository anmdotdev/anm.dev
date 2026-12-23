/** localStorage throws when cookies are blocked, which must never break the page. */
export const readStorage = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export const writeStorage = (key: string, value: string): void => {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // The value simply does not survive a reload.
  }
}

export const removeStorage = (key: string): void => {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Nothing was stored in the first place.
  }
}
