const compactCountFormatter = new Intl.NumberFormat('en', {
  compactDisplay: 'short',
  maximumFractionDigits: 1,
  notation: 'compact',
})

export const classnames = (...classes: (string | undefined)[]): string =>
  classes.filter(Boolean).join(' ')

export const formatCompactCount = (value: number): string =>
  compactCountFormatter.format(value).toLowerCase()
