import type { ReactNode } from 'react'

import './globals.css'

// Root layout for the dev app's public side, with Tailwind like a host site.
export default function FrontendLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui', margin: 0 }}>{children}</body>
    </html>
  )
}
