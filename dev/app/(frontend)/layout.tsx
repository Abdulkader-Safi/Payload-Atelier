import type { ReactNode } from 'react'

// M0 spike 2: minimal root layout for the public side of the dev app.
export default function FrontendLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui', margin: 0 }}>{children}</body>
    </html>
  )
}
