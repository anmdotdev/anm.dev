import 'server-only'

import { Resend } from 'resend'

import { getNewsletterConfig } from './config'

let resendClient: Resend | null = null

export const getResendClient = (): Resend => {
  if (resendClient) {
    return resendClient
  }

  resendClient = new Resend(getNewsletterConfig().apiKey)
  return resendClient
}
