import { readStorage, writeStorage } from './browser-storage'
import { getStoredNewsletterEmail } from './newsletter/stored-email'

const STORAGE_KEY = 'anm-blog-user'

const PREFIXES = [
  'async',
  'blazing',
  'cached',
  'compiled',
  'deployed',
  'edge',
  'headless',
  'hydrated',
  'lazy',
  'merged',
  'minified',
  'mono',
  'patched',
  'reactive',
  'rebased',
  'serverless',
  'shipped',
  'stateless',
  'turbo',
  'zero-config',
]

const SUFFIXES = [
  'bot',
  'cli',
  'commit',
  'container',
  'cron',
  'daemon',
  'debugger',
  'dev',
  'lambda',
  'linter',
  'node',
  'pixel',
  'pod',
  'proxy',
  'repl',
  'runtime',
  'schema',
  'shader',
  'socket',
  'stack',
]

const generateName = (): string => {
  const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)]
  const suffix = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)]
  return `${prefix}-${suffix}`
}

/** An anonymous visitor. The id owns their reactions and comments, so treat it as a secret. */
export interface BlogUser {
  email: string
  id: string
  name: string
}

/** Keeps the id stable for this page view when storage is unavailable. */
let currentUser: BlogUser | null = null

const readStoredUser = (): BlogUser | null => {
  try {
    const user = JSON.parse(readStorage(STORAGE_KEY) ?? 'null') as Partial<BlogUser> | null
    return user?.id
      ? { email: user.email ?? '', id: user.id, name: user.name || generateName() }
      : null
  } catch {
    return null
  }
}

const saveUser = (user: BlogUser): BlogUser => {
  currentUser = user
  writeStorage(STORAGE_KEY, JSON.stringify(user))
  return user
}

/** Browser only. Creates the identity on first use. */
export const getBlogUser = (): BlogUser => {
  const newsletterEmail = getStoredNewsletterEmail()
  const user = readStoredUser() ?? currentUser

  if (!user) {
    return saveUser({ email: newsletterEmail, id: crypto.randomUUID(), name: generateName() })
  }

  return newsletterEmail && user.email !== newsletterEmail
    ? saveUser({ ...user, email: newsletterEmail })
    : user
}

export const updateBlogUser = (updates: Partial<Omit<BlogUser, 'id'>>): BlogUser =>
  saveUser({ ...getBlogUser(), ...updates })
