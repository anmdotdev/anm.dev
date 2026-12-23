import { classnames } from 'lib/helpers'
import NextLink from 'next/link'
import type { IconName } from './icon'
import Icon from './icon'

export type AnalyticsProperties = Record<string, boolean | number | string | null | undefined>

interface LinkProps {
  analyticsProperties?: AnalyticsProperties
  'aria-label'?: string
  children?: React.ReactNode
  className?: string
  download?: string
  external?: boolean
  href: string
  /** Pages are prefetched once visible. Turn that off for links that are rarely followed. */
  prefetch?: false
  rel?: string
  showIcon?: 'always' | 'hover' | 'never'
  style?: React.CSSProperties
  target?: string
}

const EXTERNAL_REL_VALUES = ['nofollow', 'noopener', 'noreferrer'] as const
const REL_SPLIT_REGEX = /\s+/u
/** Site-relative and without a file extension, which would be a static file or feed. */
const PAGE_PATH_REGEX = /^\/(?!.*\.[a-z0-9]+(?:[?#]|$)).*/iu
const NON_ALPHANUMERIC_REGEX = /[^a-z0-9]+/gu
const EDGE_DASHES_REGEX = /^-|-$/gu

const toAnalyticsDataAttributes = (
  analyticsProperties?: AnalyticsProperties,
): Record<string, string> => {
  if (!analyticsProperties) {
    return {}
  }

  return Object.fromEntries(
    Object.entries(analyticsProperties).flatMap(([key, value]) => {
      if (value === null || value === undefined) {
        return []
      }

      const normalizedKey = key
        .toLowerCase()
        .replace(NON_ALPHANUMERIC_REGEX, '-')
        .replace(EDGE_DASHES_REGEX, '')

      if (!normalizedKey) {
        return []
      }

      return [[`data-ph-capture-attribute-${normalizedKey}`, String(value)]]
    }),
  )
}

const getRelValue = (external?: boolean, rel?: string): string | undefined => {
  if (!external) {
    return rel || undefined
  }

  const relValues = new Set((rel || '').split(REL_SPLIT_REGEX).filter(Boolean))

  for (const value of EXTERNAL_REL_VALUES) {
    relValues.add(value)
  }

  return Array.from(relValues).join(' ')
}

const Link = ({
  analyticsProperties,
  href,
  target: targetProp,
  external,
  download,
  prefetch,
  rel,
  children,
  className = '',
  showIcon = 'hover',
  ...rest
}: LinkProps) => {
  const target = targetProp || (external ? '_blank' : undefined)
  const isPage = !(external || download) && PAGE_PATH_REGEX.test(href)
  let icon: IconName | null = null
  if (showIcon !== 'never') {
    if (download) {
      icon = 'download'
    } else if (target === '_blank') {
      icon = 'new-tab'
    }
  }

  const anchorProps = {
    ...rest,
    ...toAnalyticsDataAttributes(analyticsProperties),
    className: classnames(
      'group inline-flex items-center hover:underline focus-visible:underline focus-visible:outline-none',
      className,
    ),
    download,
    href,
    rel: getRelValue(external, rel),
    target,
  }
  const content = (
    <>
      {children}
      {icon ? (
        <Icon
          className={classnames(
            'text-gray ml-2',
            download ? 'size-3' : 'size-4',
            showIcon === 'hover' ? 'opacity-0 group-hover:opacity-100' : '',
          )}
          name={icon}
        />
      ) : null}
    </>
  )

  // Only pages benefit from client-side navigation. Anything else is a plain anchor.
  return isPage ? (
    <NextLink {...anchorProps} prefetch={prefetch}>
      {content}
    </NextLink>
  ) : (
    <a {...anchorProps}>{content}</a>
  )
}

export default Link
