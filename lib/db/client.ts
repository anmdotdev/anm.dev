import 'server-only'

import fs from 'node:fs'
import path from 'node:path'
import type { Client } from '@libsql/client'
import { createClient } from '@libsql/client'

import { SCHEMA_STATEMENTS } from './schema'

const DEFAULT_DATABASE_URL = 'file:data/blog.db'
const FILE_PROTOCOL = 'file:'

const connect = async (): Promise<Client> => {
  const url = process.env.TURSO_DATABASE_URL ?? DEFAULT_DATABASE_URL

  if (url.startsWith(FILE_PROTOCOL)) {
    fs.mkdirSync(path.dirname(url.slice(FILE_PROTOCOL.length)), { recursive: true })
  }

  const client = createClient({ authToken: process.env.TURSO_AUTH_TOKEN, url })
  await client.batch(SCHEMA_STATEMENTS)
  return client
}

let connection: Promise<Client> | null = null

const connectOrReset = async (): Promise<Client> => {
  try {
    return await connect()
  } catch (error) {
    // Let the next request retry instead of caching the failure.
    connection = null
    throw error
  }
}

/**
 * Returns the shared client. The promise is memoized rather than a flag, so
 * concurrent cold-start requests share a single schema round trip.
 */
export const ensureDb = (): Promise<Client> => {
  connection ??= connectOrReset()
  return connection
}
