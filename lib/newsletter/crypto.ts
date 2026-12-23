import crypto from 'node:crypto'

export const hashValue = (value: string): string =>
  crypto.createHash('sha256').update(value).digest('hex')

export const generateToken = (): string => crypto.randomBytes(24).toString('base64url')
