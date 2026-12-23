'use client'

import { captureAnalyticsException } from 'lib/analytics/client'
import { useEffect } from 'react'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

const ErrorPage = ({ error, reset }: ErrorPageProps) => {
  useEffect(() => {
    captureAnalyticsException(error, {
      error_boundary: 'app',
      error_digest: error.digest,
    })
  }, [error])

  return (
    <section className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
      <h1 className="dark:text-dark-text mb-2 text-3xl font-bold text-black">
        Something went wrong
      </h1>
      <p className="text-gray-dark dark:text-dark-text-secondary mb-6">
        The page hit an unexpected error. Try loading it again.
      </p>
      <button
        className="border-gray-lighter hover:bg-gray-lightest dark:border-dark-border dark:bg-dark-surface dark:text-dark-text dark:hover:bg-dark-surface-hover rounded-md border bg-white px-4 py-2 text-sm font-medium text-black transition-colors"
        onClick={reset}
        type="button"
      >
        Try again
      </button>
    </section>
  )
}

export default ErrorPage
