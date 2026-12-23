const DATE_ONLY_REGEX = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u
const SITE_TIME_ZONE = 'Asia/Kolkata'
const SITE_TIME_OFFSET = '+05:30'

const getDateParts = (
  date: Date,
  timeZone = SITE_TIME_ZONE,
): {
  day: string
  month: string
  year: string
} => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  const parts = formatter.formatToParts(date)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value

  if (!(year && month && day)) {
    throw new Error('Unable to normalize blog date.')
  }

  return { year, month, day }
}

const getDateKey = (date: Date, timeZone = SITE_TIME_ZONE): string => {
  const { year, month, day } = getDateParts(date, timeZone)
  return `${year}-${month}-${day}`
}

export const normalizeFrontmatterDate = (value: unknown): string => {
  if (value instanceof Date) {
    const year = value.getUTCFullYear()
    const month = `${value.getUTCMonth() + 1}`.padStart(2, '0')
    const day = `${value.getUTCDate()}`.padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()
    const dateOnlyMatch = trimmed.match(DATE_ONLY_REGEX)

    if (dateOnlyMatch?.groups) {
      return `${dateOnlyMatch.groups.year}-${dateOnlyMatch.groups.month}-${dateOnlyMatch.groups.day}`
    }

    const parsed = new Date(trimmed)
    if (!Number.isNaN(parsed.getTime())) {
      return getDateKey(parsed)
    }
  }

  throw new Error('Blog frontmatter date must be a valid date string.')
}

/** Publish dates are calendar days in the site's time zone, not UTC. */
export const toDateTime = (dateKey: string): string => `${dateKey}T00:00:00${SITE_TIME_OFFSET}`

const currentDateKey = (): string => getDateKey(new Date())

export const isPublished = (dateKey: string): boolean => dateKey <= currentDateKey()

export const formatDate = (dateStr: string): string => {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export const formatMonthYear = (dateKey: string): string =>
  new Date(`${dateKey}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    timeZone: 'UTC',
    year: 'numeric',
  })
