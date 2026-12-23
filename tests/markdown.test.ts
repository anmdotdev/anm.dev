import { describe, expect, test } from 'bun:test'

import { mdxToFeedHtml } from 'lib/blog/feed-html'
import { extractHeadings, slugifyHeading } from 'lib/blog/headings'
import { mdxToMarkdown, stripJsxTags } from 'lib/blog/markdown'

const FENCED_JSX = '```tsx\nreturn <NewCheckout plan="pro" />\n```'

describe('markdown conversion', () => {
  test('removes JSX from prose but keeps it in code', () => {
    const source = `<Wide>Use \`<dialog>\` here.</Wide>\n\n${FENCED_JSX}`

    expect(stripJsxTags(source)).toBe(`Use \`<dialog>\` here.\n\n${FENCED_JSX}`)
  })

  test('keeps code samples when a whole post is converted', () => {
    expect(mdxToMarkdown(`Intro\n\n${FENCED_JSX}`)).toContain('return <NewCheckout plan="pro" />')
  })

  test('escapes feed HTML exactly once', () => {
    const html = mdxToFeedHtml("It's `a < b` & done")

    expect(html).toContain('<code>a &lt; b</code>')
    expect(html).not.toContain('&amp;#39;')
    expect(html).not.toContain('&amp;lt;')
  })
})

describe('headings', () => {
  test('derives the same id for the table of contents and the rendered heading', () => {
    const [heading] = extractHeadings('## Using `useId` in [React](https://react.dev)')

    expect(heading).toEqual({
      id: slugifyHeading('Using useId in React'),
      level: 2,
      text: 'Using useId in React',
    })
  })

  test('ignores comments inside code blocks', () => {
    expect(extractHeadings('```sh\n## not a heading\n```\n\n### Real')).toHaveLength(1)
  })
})
