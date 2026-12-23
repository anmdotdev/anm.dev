import type { ReactNode } from 'react'

import Footer from './footer'
import Header from './header'

interface ShellProps {
  children: ReactNode
}

const Shell = ({ children }: ShellProps) => (
  <div className="bg-gray-lightest dark:bg-dark-bg relative flex min-h-screen w-full flex-col">
    <a
      className="dark:bg-dark-text dark:text-dark-bg absolute top-3 left-3 z-50 -translate-y-16 rounded-md bg-black px-3 py-2 text-sm text-white transition-transform focus:translate-y-0"
      href="#main-content"
    >
      Skip to main content
    </a>
    <Header />
    <main className="flex-1" id="main-content">
      {children}
    </main>
    <Footer />
  </div>
)

export default Shell
