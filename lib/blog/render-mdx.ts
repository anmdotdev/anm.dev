import 'server-only'

import mdxComponents from 'components/mdx/mdx-components'
import { compileMDX } from 'next-mdx-remote/rsc'
import type { ReactElement } from 'react'
import type { Options as PrettyCodeOptions } from 'rehype-pretty-code'
import rehypePrettyCode from 'rehype-pretty-code'

const PRETTY_CODE_OPTIONS: PrettyCodeOptions = {
  keepBackground: false,
  theme: { dark: 'github-dark-dimmed', light: 'github-light-high-contrast' },
}

export const renderMdx = async (source: string): Promise<ReactElement> => {
  const { content } = await compileMDX({
    components: mdxComponents,
    options: { mdxOptions: { rehypePlugins: [[rehypePrettyCode, PRETTY_CODE_OPTIONS]] } },
    source,
  })
  return content
}
