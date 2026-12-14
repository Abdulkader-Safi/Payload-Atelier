'use client'
import type { RefObject } from 'react'

type Props = { loading: boolean; stylesOk: boolean; title: string; url: string; width: number }

/** The real page in an iframe (FR-EDIT-03), with a thin bar while it refreshes. */
export const Preview = ({ loading, ref, stylesOk, title, url, width }: { ref?: RefObject<HTMLIFrameElement | null> } & Props) => (
  <div className="atelier-frame">
    <div aria-hidden="true" className="atelier-frame__bar" data-loading={loading ? '' : undefined} />
    {stylesOk ? null : (
      <p className="atelier-frame__warning" role="status">
        Atelier's styles aren't loaded on this site, so blocks may look unstyled. Add{' '}
        <code>@import '@binafold/payload-atelier/tailwind.css';</code> to the site's Tailwind CSS.
      </p>
    )}
    {/* same origin and scripts so the page runs as it does live; no top navigation or pop-ups */}
    <div className="atelier-frame__stage">
      {/* exactly the chosen width, scrolling sideways when the pane is narrower (FR-EDIT-06) */}
      <iframe ref={ref} sandbox="allow-same-origin allow-scripts allow-forms" src={url} style={{ width }} title={`Preview of ${title}`} />
    </div>
  </div>
)
