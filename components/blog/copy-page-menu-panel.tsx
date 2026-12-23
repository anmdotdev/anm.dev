'use client'

import { captureAnalyticsEvent, getArticleAnalyticsContext } from 'lib/analytics/client'
import { ANALYTICS_EVENTS } from 'lib/analytics/events'
import { AUTHOR_NAME, getAbsoluteUrl } from 'lib/site'
import type { ReactNode } from 'react'

import {
  ChatGptIcon,
  ClaudeIcon,
  DeepSeekIcon,
  GeminiIcon,
  GrokIcon,
  PerplexityIcon,
} from './assistant-icons'

const ITEM_CLASS_NAME =
  'hover:bg-gray-lightest dark:hover:bg-dark-surface-hover flex w-full items-center gap-3 px-3 py-2.5 text-left text-xs transition-colors'

const VIEW_MARKDOWN_ICON_PATH =
  'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z'

const ASSISTANTS = [
  {
    description: 'Ask questions about this page',
    Icon: ClaudeIcon,
    id: 'claude',
    prompt: 'Read and summarize this article',
    title: 'Open in Claude',
    urlPrefix: 'https://claude.ai/new?q=',
  },
  {
    description: 'Ask questions about this page',
    Icon: ChatGptIcon,
    id: 'chatgpt',
    prompt: 'Read and summarize this article',
    title: 'Open in ChatGPT',
    urlPrefix: 'https://chatgpt.com/?q=',
  },
  {
    description: 'Research this article',
    Icon: PerplexityIcon,
    id: 'perplexity',
    prompt: 'Summarize this article',
    title: 'Open in Perplexity',
    urlPrefix: 'https://www.perplexity.ai/?q=',
  },
  {
    description: 'Ask questions about this page',
    Icon: GeminiIcon,
    id: 'gemini',
    prompt: 'Read and summarize this article',
    title: 'Open in Gemini',
    urlPrefix: 'https://gemini.google.com/app?q=',
  },
  {
    description: 'Ask questions about this page',
    Icon: GrokIcon,
    id: 'grok',
    prompt: 'Read and summarize this article',
    title: 'Open in Grok',
    urlPrefix: 'https://x.com/i/grok?text=',
  },
  {
    description: 'Ask questions about this page',
    Icon: DeepSeekIcon,
    id: 'deepseek',
    prompt: 'Read and summarize this article',
    title: 'Open in DeepSeek',
    urlPrefix: 'https://chat.deepseek.com/?q=',
  },
]

const [AUTHOR_FIRST_NAME, AUTHOR_LAST_NAME] = AUTHOR_NAME.split(' ')

const captureCopyAction = (action: string, format: string) =>
  captureAnalyticsEvent(ANALYTICS_EVENTS.blogCopyAction, {
    ...getArticleAnalyticsContext(document.querySelector('article')),
    copy_action: action,
    copy_format: format,
  })

const captureAssistantClick = (assistantName: string) =>
  captureAnalyticsEvent(ANALYTICS_EVENTS.blogAiAssistClicked, {
    ...getArticleAnalyticsContext(document.querySelector('article')),
    assistant_name: assistantName,
  })

const fetchMarkdown = async (slug: string): Promise<string> => {
  const response = await fetch(`/api/blog/${slug}/raw`)
  if (!response.ok) {
    throw new Error(`Loading the markdown failed with status ${response.status}`)
  }
  return response.text()
}

const MenuIcon = ({ path }: { path: string }) => (
  <svg
    aria-hidden="true"
    className="text-gray-dark dark:text-dark-text-muted size-4"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path d={path} strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} />
  </svg>
)

interface MenuItemContentProps {
  children: ReactNode
  description: string
  title: string
}

const MenuItemContent = ({ children, description, title }: MenuItemContentProps) => (
  <>
    <span className="bg-gray-lightest dark:bg-dark-border flex size-8 items-center justify-center rounded-md">
      {children}
    </span>
    <span className="min-w-0 flex-1">
      <span className="dark:text-dark-text block font-medium text-black">{title}</span>
      <span className="text-gray dark:text-dark-text-muted block leading-snug">{description}</span>
    </span>
  </>
)

interface CopyPageMenuPanelProps {
  onClose: () => void
  onCopied: () => void
  slug: string
  title: string
}

/** Loaded on demand by `CopyPageMenu`, since most visitors never open it. */
const CopyPageMenuPanel = ({ onClose, onCopied, slug, title }: CopyPageMenuPanelProps) => {
  const postUrl = getAbsoluteUrl(`/blog/${slug}`)

  const copy = async (text: string, format: string) => {
    await navigator.clipboard.writeText(text)
    captureCopyAction('copy_page_text', format)
    onCopied()
  }

  const copyMarkdown = async () => copy(await fetchMarkdown(slug), 'markdown')

  const downloadMarkdown = async () => {
    const blob = new Blob([await fetchMarkdown(slug)], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${slug}.md`
    link.click()
    URL.revokeObjectURL(url)
    captureCopyAction('download_page', 'markdown')
  }

  const copyJson = () => {
    const article = document.querySelector('article')
    const page = {
      title,
      url: postUrl,
      slug,
      date: article?.dataset.articleDate ?? '',
      readingTime: article?.dataset.articleReadingTime ?? '',
      tags: article?.dataset.articleTags?.split(',') ?? [],
      wordCount: article?.dataset.articleWordCount ?? '',
      // biome-ignore lint/performance/useDomNodeTextContent: keeps line breaks and skips hidden text
      content: article?.innerText ?? '',
    }
    return copy(JSON.stringify(page, null, 2), 'json')
  }

  const copyCitation = () => {
    const date = document.querySelector('article')?.dataset.articleDate
    const year = (date ? new Date(date) : new Date()).getUTCFullYear()
    return copy(
      `${AUTHOR_LAST_NAME}, ${AUTHOR_FIRST_NAME[0]}. (${year}). ${title}. anm.dev. ${postUrl}`,
      'citation',
    )
  }

  const actions = [
    {
      description: 'Copy page content as Markdown',
      iconPath:
        'M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2',
      onSelect: copyMarkdown,
      title: 'Copy as Markdown',
    },
    {
      description: 'Save Markdown file',
      iconPath: 'M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a2 2 0 002 2h14a2 2 0 002-2v-3',
      onSelect: downloadMarkdown,
      title: 'Download as .md',
    },
    {
      description: 'Structured data for AI pipelines',
      iconPath:
        'M17 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V5a2 2 0 00-2-2zM9 7h6M9 11h6M9 15h4',
      onSelect: copyJson,
      title: 'Copy as JSON',
    },
    {
      description: 'APA format reference',
      iconPath: 'M6 6h.01M6 12h.01M6 18h.01M10 6h8M10 12h8M10 18h8',
      onSelect: copyCitation,
      title: 'Copy citation',
    },
  ]

  const runAction = async (action: () => Promise<void>) => {
    try {
      await action()
    } catch {
      // Offline, or clipboard access was denied. Closing without "Copied!" says as much.
    }
    onClose()
  }

  return (
    <div className="border-gray-lighter dark:border-dark-border dark:bg-dark-surface absolute top-full left-1/2 z-50 mt-1 w-[min(18rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-lg border bg-white shadow-lg sm:right-0 sm:left-auto sm:w-80 sm:translate-x-0">
      <div className="py-1">
        <a
          className={ITEM_CLASS_NAME}
          href={`/api/blog/${slug}/raw`}
          onClick={() => {
            captureCopyAction('view_page', 'markdown')
            onClose()
          }}
          rel="noopener"
          target="_blank"
        >
          <MenuItemContent description="Open this page in Markdown" title="View as Markdown">
            <MenuIcon path={VIEW_MARKDOWN_ICON_PATH} />
          </MenuItemContent>
        </a>

        {actions.map(({ description, iconPath, onSelect, title: actionTitle }) => (
          <button
            className={ITEM_CLASS_NAME}
            key={actionTitle}
            onClick={() => runAction(onSelect)}
            type="button"
          >
            <MenuItemContent description={description} title={actionTitle}>
              <MenuIcon path={iconPath} />
            </MenuItemContent>
          </button>
        ))}

        <div className="border-gray-lighter dark:border-dark-border mx-3 my-1 border-t" />

        {ASSISTANTS.map(({ description, Icon, id, prompt, title: assistantTitle, urlPrefix }) => (
          <a
            className={ITEM_CLASS_NAME}
            href={`${urlPrefix}${encodeURIComponent(`${prompt}: ${postUrl}`)}`}
            key={id}
            onClick={() => captureAssistantClick(id)}
            rel="noopener noreferrer"
            target="_blank"
          >
            <MenuItemContent description={description} title={assistantTitle}>
              <Icon />
            </MenuItemContent>
          </a>
        ))}
      </div>
    </div>
  )
}

export default CopyPageMenuPanel
