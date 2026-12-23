import type { JsonLdObject } from 'lib/structured-data'

const HTML_OPEN_REGEX = /</gu

interface JsonLdProps {
  data: JsonLdObject
}

/** Escapes "<" so that no value can close the script element early. */
const JsonLd = ({ data }: JsonLdProps) => (
  <script
    // biome-ignore lint/security/noDangerouslySetInnerHtml: serialized JSON with "<" escaped
    dangerouslySetInnerHTML={{
      __html: JSON.stringify(data).replace(HTML_OPEN_REGEX, '\\u003c'),
    }}
    type="application/ld+json"
  />
)

export default JsonLd
