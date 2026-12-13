'use client'
import type { ReactNode } from 'react'

// Payload's theme variables, so light and dark mode follow the admin (FR-EDIT-01).
const css = `
.atelier-editor{display:flex;flex-direction:column;height:100vh;background:var(--theme-bg);color:var(--theme-text)}
.atelier-toolbar{display:flex;align-items:center;gap:1rem;height:56px;padding:0 1rem;border-bottom:1px solid var(--theme-elevation-100);flex:none}
.atelier-toolbar h1{font-size:1rem;margin:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.atelier-body{display:flex;flex:1;min-height:0}
.atelier-sidebar{width:380px;flex:none;overflow:auto;border-inline-end:1px solid var(--theme-elevation-100)}
.atelier-preview{flex:1;min-width:0;background:var(--theme-elevation-50)}
.atelier-small{display:none;padding:2rem;max-width:32rem;margin:auto}
@media (width < 1024px){.atelier-editor{display:none}.atelier-small{display:block}}
`

export type EditorShellProps = {
  backHref: string
  children?: ReactNode
  preview?: ReactNode
  title: string
  toolbar?: ReactNode
}

export const EditorShell = ({ backHref, children, preview, title, toolbar }: EditorShellProps) => (
  <>
    <style>{css}</style>
    <div className="atelier-editor">
      <header className="atelier-toolbar">
        <a href={backHref} title="Back to page settings">
          ← Back
        </a>
        <h1>{title}</h1>
        {toolbar}
      </header>
      <div className="atelier-body">
        <aside aria-label="Sections" className="atelier-sidebar">
          {children}
        </aside>
        <main className="atelier-preview">{preview}</main>
      </div>
    </div>
    {/* The sidebar beside a phone-width preview needs 1024 px (FR-EDIT-18). */}
    <div className="atelier-small" role="status">
      <h1>Use a larger screen</h1>
      <p>The page editor needs a window at least 1024 px wide.</p>
      <p>
        <a href={backHref}>Open page settings instead</a>
      </p>
    </div>
  </>
)
