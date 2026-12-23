import { renderMermaidSVG } from 'beautiful-mermaid'

interface MermaidProps {
  chart?: string
  children?: React.ReactNode
}

const Mermaid = ({ chart, children }: MermaidProps) => {
  const raw = chart || (typeof children === 'string' ? children : '')

  if (!raw) {
    return null
  }

  // Convert pipe delimiters to newlines (MDX strips JSX expressions, so we use plain string props with | as line separator)
  const definition = raw.includes('|')
    ? raw.replace(/\s*\|\s*/gu, '\n')
    : raw.replace(/\\n/gu, '\n')

  try {
    const svg = renderMermaidSVG(definition, {
      bg: 'var(--color-gray-lightest)',
      fg: 'var(--color-black)',
      line: 'var(--color-gray)',
      accent: 'var(--color-purple)',
      muted: 'var(--color-gray-dark)',
      surface: 'var(--color-white)',
      border: 'var(--color-gray-lighter)',
      transparent: true,
    })

    return (
      <div
        className="border-gray-lighter dark:border-dark-border dark:bg-dark-surface my-6 overflow-x-auto rounded-lg border bg-white p-4 [&_svg]:mx-auto"
        /* biome-ignore lint/security/noDangerouslySetInnerHtml: beautiful-mermaid renders SVG */
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    )
  } catch {
    return (
      <pre className="border-error-lighter bg-error-lightest text-error-dark dark:border-dark-border dark:bg-dark-surface dark:text-error-light my-6 rounded-lg border p-4 text-xs">
        {`Failed to render diagram:\n${definition}`}
      </pre>
    )
  }
}

export default Mermaid
