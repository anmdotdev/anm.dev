const CODE_FENCE_PREFIX = '```'
// The capture group keeps the code segments in the result of `split`.
const CODE_SEGMENT_REGEX = /(```[\s\S]*?```|`[^`\n]+`)/u
const BLOCKQUOTE_PREFIX_REGEX = /^>\s?/u
const HEADING_PREFIX_REGEX = /^#{1,6}\s+/u
const ORDERED_LIST_PREFIX_REGEX = /^\d+\.\s+/u
const UNORDERED_LIST_PREFIX_REGEX = /^-\s+/u
const MDX_COMPONENT_REGEX = /<\/?([A-Za-z][\w-]*)(\s[^>]*)?>/gu
const MDX_SELF_CLOSING_COMPONENT_REGEX = /<([A-Za-z][\w-]*)(\s[^>]*)?\/>/gu
const MDX_CALLOUT_REGEX = /<Callout(?:\s+type="([^"]+)")?\s*>([\s\S]*?)<\/Callout>/gu
const MDX_PHILOSOPHY_REGEX = /<Philosophy>([\s\S]*?)<\/Philosophy>/gu
const MDX_PROMPT_BOX_REGEX = /<PromptBox>([\s\S]*?)<\/PromptBox>/gu
const MDX_MERMAID_BLOCK_REGEX = /<Mermaid>([\s\S]*?)<\/Mermaid>/gu
const MDX_MERMAID_CHART_PROP_REGEX = /<Mermaid\s+chart="([^"]+)"\s*\/>/gu

const CALLOUT_LABELS = {
  important: 'Important',
  note: 'Note',
  tip: 'Tip',
  warning: 'Warning',
} as const

/**
 * Removes JSX tags from prose while leaving fenced blocks and inline code
 * untouched, so code samples containing JSX or generics survive intact.
 */
export const stripJsxTags = (content: string): string =>
  content
    .split(CODE_SEGMENT_REGEX)
    .map((segment) =>
      segment.startsWith('`')
        ? segment
        : segment.replace(MDX_SELF_CLOSING_COMPONENT_REGEX, '').replace(MDX_COMPONENT_REGEX, ''),
    )
    .join('')

const normalizeMdxBlockContent = (content: string): string =>
  content.trim().replace(/\n{3,}/gu, '\n\n')

const blockquoteMarkdown = (content: string, label?: string): string => {
  const lines = normalizeMdxBlockContent(content).split('\n')
  let usedLabel = false

  return lines
    .map((line) => {
      if (!line.trim()) {
        return '>'
      }

      if (!(label && !usedLabel)) {
        return `> ${line}`
      }

      usedLabel = true
      return `> **${label}:** ${line.trim()}`
    })
    .join('\n')
}

const promptBoxMarkdown = (content: string): string => {
  const normalized = normalizeMdxBlockContent(content)
  return `**Prompt:**\n\n\`\`\`text\n${normalized}\n\`\`\``
}

const mermaidMarkdown = (content: string): string => {
  const normalized = normalizeMdxBlockContent(content)
  return `\`\`\`mermaid\n${normalized}\n\`\`\``
}

const getCalloutLabel = (type: string | undefined): string | undefined =>
  type === 'philosophy'
    ? undefined
    : (CALLOUT_LABELS[type as keyof typeof CALLOUT_LABELS] ?? CALLOUT_LABELS.note)

export const mdxToMarkdown = (content: string): string =>
  stripJsxTags(
    content
      .replace(MDX_PROMPT_BOX_REGEX, (_match, innerContent: string) =>
        promptBoxMarkdown(innerContent),
      )
      .replace(MDX_PHILOSOPHY_REGEX, (_match, innerContent: string) =>
        blockquoteMarkdown(innerContent),
      )
      .replace(MDX_CALLOUT_REGEX, (_match, type: string | undefined, innerContent: string) =>
        blockquoteMarkdown(innerContent, getCalloutLabel(type)),
      )
      .replace(MDX_MERMAID_BLOCK_REGEX, (_match, innerContent: string) =>
        mermaidMarkdown(innerContent),
      )
      .replace(MDX_MERMAID_CHART_PROP_REGEX, (_match, chart: string) =>
        mermaidMarkdown(chart.replace(/\s*\|\s*/gu, '\n').replace(/\\n/gu, '\n')),
      ),
  )
    .replace(/\n{3,}/gu, '\n\n')
    .trim()

const normalizeInlineMarkdown = (value: string): string =>
  value
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/gu, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/gu, '$1')
    .replace(/[*_~`>#]+/gu, '')
    .replace(/\s+/gu, ' ')
    .trim()

const stripPlainTextPrefixes = (value: string): string =>
  value
    .replace(BLOCKQUOTE_PREFIX_REGEX, '')
    .replace(HEADING_PREFIX_REGEX, '')
    .replace(ORDERED_LIST_PREFIX_REGEX, '')
    .replace(UNORDERED_LIST_PREFIX_REGEX, '')

export const mdxToPlainText = (content: string): string => {
  const lines = stripJsxTags(content).split('\n')
  const plainLines: string[] = []
  let inCodeBlock = false

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()

    if (line.startsWith(CODE_FENCE_PREFIX)) {
      inCodeBlock = !inCodeBlock
      continue
    }

    if (inCodeBlock) {
      plainLines.push(line)
      continue
    }

    plainLines.push(normalizeInlineMarkdown(stripPlainTextPrefixes(line)))
  }

  return plainLines
    .join('\n')
    .replace(/\n{3,}/gu, '\n\n')
    .trim()
}
