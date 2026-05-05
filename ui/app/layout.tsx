import './globals.css'
import type { ReactNode } from 'react'

export const metadata = {
  title: 'Second Brain',
  description: 'Personal knowledge base chat',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6">{children}</div>
      </body>
    </html>
  )
}

