import { escapeHtml } from 'lib/html'

import { stripJsxTags } from './markdown'

const CODE_FENCE_PREFIX = '```'
const HORIZONTAL_RULE = '---'
const BLOCKQUOTE_PREFIX_REGEX = /^>\s?/u
const HEADING_LINE_REGEX = /^(#{2,3})\s+(.+)$/u
const UNORDERED_LIST_LINE_REGEX = /^-\s+(.+)$/u
const ORDERED_LIST_LINE_REGEX = /^\d+\.\s+(.+)$/u

// The value is escaped once up front; the replacements below must not escape again.
const renderInlineMarkdown = (value: string): string =>
  escapeHtml(value)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/gu, (_match, altText: string) =>
      altText ? `<span>${altText}</span>` : '',
    )
    .replace(/\[([^\]]+)\]\(([^)]+)\)/gu, '<a href="$2">$1</a>')
    .replace(/`([^`]+)`/gu, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/gu, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/gu, '<em>$1</em>')

interface FeedRenderState {
  blockquoteLines: string[]
  codeLines: string[]
  html: string[]
  inBlockquote: boolean
  inCodeBlock: boolean
  listType: 'ol' | 'ul' | null
  paragraphLines: string[]
}

const createFeedRenderState = (): FeedRenderState => ({
  html: [],
  inCodeBlock: false,
  codeLines: [],
  listType: null,
  paragraphLines: [],
  inBlockquote: false,
  blockquoteLines: [],
})

const flushParagraph = (state: FeedRenderState) => {
  if (state.paragraphLines.length === 0) {
    return
  }

  state.html.push(`<p>${renderInlineMarkdown(state.paragraphLines.join(' '))}</p>`)
  state.paragraphLines = []
}

const flushList = (state: FeedRenderState) => {
  if (!state.listType) {
    return
  }

  state.html.push(`</${state.listType}>`)
  state.listType = null
}

const flushBlockquote = (state: FeedRenderState) => {
  if (!state.inBlockquote) {
    return
  }

  const contentHtml = state.blockquoteLines
    .filter(Boolean)
    .map((line) => `<p>${renderInlineMarkdown(line)}</p>`)
    .join('')

  state.html.push(`<blockquote>${contentHtml}</blockquote>`)
  state.blockquoteLines = []
  state.inBlockquote = false
}

const flushCodeBlock = (state: FeedRenderState) => {
  if (state.codeLines.length === 0) {
    return
  }

  state.html.push(`<pre><code>${escapeHtml(state.codeLines.join('\n'))}</code></pre>`)
  state.codeLines = []
}

const flushTextBlocks = (state: FeedRenderState) => {
  flushParagraph(state)
  flushList(state)
  flushBlockquote(state)
}

const appendListItem = (state: FeedRenderState, type: 'ol' | 'ul', value: string) => {
  flushParagraph(state)
  flushBlockquote(state)

  if (state.listType !== type) {
    flushList(state)
    state.html.push(`<${type}>`)
    state.listType = type
  }

  state.html.push(`<li>${renderInlineMarkdown(value.trim())}</li>`)
}

const handleFeedFence = (state: FeedRenderState, trimmed: string): boolean => {
  if (!trimmed.startsWith(CODE_FENCE_PREFIX)) {
    return false
  }

  flushTextBlocks(state)
  if (state.inCodeBlock) {
    flushCodeBlock(state)
  }
  state.inCodeBlock = !state.inCodeBlock
  return true
}

const handleFeedStructuralLine = (state: FeedRenderState, trimmed: string): boolean => {
  if (!trimmed) {
    flushTextBlocks(state)
    return true
  }

  if (trimmed === HORIZONTAL_RULE) {
    flushTextBlocks(state)
    state.html.push('<hr />')
    return true
  }

  const headingMatch = trimmed.match(HEADING_LINE_REGEX)
  if (headingMatch) {
    flushTextBlocks(state)
    const level = headingMatch[1].length
    state.html.push(`<h${level}>${renderInlineMarkdown(headingMatch[2].trim())}</h${level}>`)
    return true
  }

  const unorderedListMatch = trimmed.match(UNORDERED_LIST_LINE_REGEX)
  if (unorderedListMatch) {
    appendListItem(state, 'ul', unorderedListMatch[1])
    return true
  }

  const orderedListMatch = trimmed.match(ORDERED_LIST_LINE_REGEX)
  if (orderedListMatch) {
    appendListItem(state, 'ol', orderedListMatch[1])
    return true
  }

  if (trimmed.startsWith('>')) {
    flushParagraph(state)
    flushList(state)
    state.inBlockquote = true
    state.blockquoteLines.push(trimmed.replace(BLOCKQUOTE_PREFIX_REGEX, ''))
    return true
  }

  return false
}

export const mdxToFeedHtml = (content: string): string => {
  const state = createFeedRenderState()
  const lines = stripJsxTags(content).split('\n')

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    const trimmed = line.trim()

    if (handleFeedFence(state, trimmed)) {
      continue
    }

    if (state.inCodeBlock) {
      state.codeLines.push(rawLine)
      continue
    }

    if (handleFeedStructuralLine(state, trimmed)) {
      continue
    }

    flushList(state)
    flushBlockquote(state)
    state.paragraphLines.push(trimmed)
  }

  flushTextBlocks(state)
  if (state.inCodeBlock) {
    flushCodeBlock(state)
  }

  return state.html.join('\n')
}
