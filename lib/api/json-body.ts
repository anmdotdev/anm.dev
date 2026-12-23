/** Parses a JSON object body, returning null when it is malformed or not an object. */
export const readJsonObject = async (request: Request): Promise<Record<string, unknown> | null> => {
  try {
    const body: unknown = await request.json()
    return body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export const getTrimmedString = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : ''
