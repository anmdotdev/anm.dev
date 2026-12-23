import Link from 'components/ui/link'
import { getNodeText, slugifyHeading } from 'lib/blog/headings'
import type { ComponentProps, HTMLAttributes } from 'react'

import Callout from './callout'
import Mermaid from './mermaid'
import Philosophy from './philosophy'
import PromptBox from './prompt-box'

const createHeading = (level: 1 | 2 | 3 | 4 | 5 | 6) => {
  const Tag = `h${level}` as const

  return ({ children, ...props }: HTMLAttributes<HTMLHeadingElement>) => {
    const id = slugifyHeading(getNodeText(children)) || undefined

    return (
      <Tag id={id} {...props}>
        {id ? (
          <a className="no-underline" href={`#${id}`}>
            {children}
          </a>
        ) : (
          children
        )}
      </Tag>
    )
  }
}

const MdxLink = ({ href, children, ...props }: ComponentProps<'a'>) => {
  if (href?.startsWith('/')) {
    return (
      <Link href={href} showIcon="never" {...props}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} rel="nofollow noopener noreferrer" target="_blank" {...props}>
      {children}
    </a>
  )
}

const mdxComponents = {
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  h5: createHeading(5),
  h6: createHeading(6),
  a: MdxLink,
  Callout,
  Mermaid,
  Philosophy,
  PromptBox,
}

export default mdxComponents
