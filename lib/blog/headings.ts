import type { ReactNode } from 'react'

const HEADING_REGEX = /^(?<marker>#{2,3})\s+(?<text>.+)$/gmu
const FENCED_CODE_REGEX = /```[\s\S]*?```/gu
const INLINE_MARKUP_REGEX = /[*_`]/gu
const LINK_REGEX = /\[(?<label>[^\]]+)\]\([^)]+\)/gu
const NON_SLUG_CHARACTERS_REGEX = /[^a-z0-9]+/gu
const EDGE_DASHES_REGEX = /^-|-$/gu

export interface Heading {
  id: string
  level: number
  text: string
}

/**
 * Both the rendered headings and the table of contents derive their ids from
 * this function, so the two can never drift apart.
 */
export const slugifyHeading = (text: string): string =>
  text.toLowerCase().replace(NON_SLUG_CHARACTERS_REGEX, '-').replace(EDGE_DASHES_REGEX, '')

/** Flattens rendered children, including nested inline code and emphasis, to plain text. */
export const getNodeText = (node: ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }

  if (Array.isArray(node)) {
    return node.map(getNodeText).join('')
  }

  if (node && typeof node === 'object' && 'props' in node) {
    return getNodeText((node.props as { children?: ReactNode }).children)
  }

  return ''
}

export const extractHeadings = (content: string): Heading[] => {
  // Skip fenced code blocks so "#" lines in code examples are not picked up.
  const withoutCode = content.replace(FENCED_CODE_REGEX, '')

  return Array.from(withoutCode.matchAll(HEADING_REGEX), ({ groups }) => {
    const text = (groups?.text ?? '')
      .replace(LINK_REGEX, '$<label>')
      .replace(INLINE_MARKUP_REGEX, '')
      .trim()

    return { id: slugifyHeading(text), level: groups?.marker.length ?? 2, text }
  })
}
