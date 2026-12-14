'use client'
import type { ReactNode } from 'react'

import { Icon } from './icons.js'

// Payload's theme variables, so light and dark mode follow the admin (FR-EDIT-01).
const css = `
.atelier-editor{display:flex;flex-direction:column;height:100vh;background:var(--theme-bg);color:var(--theme-text)}
.atelier-toolbar{display:flex;align-items:center;gap:.75rem;height:52px;padding:0 .75rem;border-bottom:1px solid var(--theme-elevation-100);flex:none;font-size:13px}
.atelier-toolbar h1{font-size:14px;font-weight:600;margin:0;min-width:0;max-width:20rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.atelier-back{padding-inline:.45rem}
.atelier-bar__center{display:flex;align-items:center;gap:.5rem;margin-inline:auto}
.atelier-bar__end{display:flex;align-items:center;gap:.25rem}
.atelier-tool,.atelier-seg button{display:inline-flex;align-items:center;gap:.4rem;height:32px;padding:0 .6rem;border:0;border-radius:6px;background:none;color:var(--theme-elevation-800);font:inherit;text-decoration:none;white-space:nowrap;cursor:pointer}
.atelier-tool:hover,.atelier-tool:focus-visible,.atelier-seg button:hover:not(:disabled),.atelier-menu[open]>summary{background:var(--theme-elevation-100);color:var(--theme-text)}
.atelier-tool svg,.atelier-seg svg{flex:none}
.atelier-seg{display:flex;gap:2px;padding:2px;border-radius:8px;background:var(--theme-elevation-50)}
.atelier-seg button{height:28px;padding:0 .55rem}
.atelier-seg button:disabled{opacity:.35;cursor:default}
.atelier-seg button[aria-pressed=true]{background:var(--theme-bg);color:var(--theme-text);box-shadow:0 1px 2px rgb(0 0 0/.2)}
.atelier-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.atelier-bar__end .btn{margin-inline-start:.5rem}
@media (width < 1440px){.atelier-bar__end .atelier-tool__text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}
@media (width < 1200px){.atelier-widths .atelier-tool__text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}
.atelier-body{display:flex;flex:1;min-height:0}
.atelier-sidebar{width:380px;flex:none;overflow:auto;border-inline-end:1px solid var(--theme-elevation-100)}
.atelier-preview{flex:1;min-width:0;display:flex;background:var(--theme-elevation-50)}
.atelier-muted{color:var(--theme-elevation-500);font-size:.85em}
.atelier-empty{padding:1.5rem;color:var(--theme-elevation-500)}
.atelier-rows{list-style:none;margin:0;padding:.5rem}
.atelier-row{display:flex;align-items:center;gap:.75rem;min-width:0;width:100%;padding:.75rem;border:0;border-radius:4px;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer}
.atelier-row:hover,.atelier-row:focus-visible{background:var(--theme-elevation-50)}
.atelier-row[data-hidden]{opacity:.5}
.atelier-row:disabled{cursor:not-allowed;color:var(--theme-warning-500,inherit)}
.atelier-row__label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.atelier-settings{padding:1rem}
.atelier-settings__head{display:flex;flex-direction:column;gap:.5rem;margin-bottom:1rem}
.atelier-settings__head h2{font-size:1.1rem;margin:0}
.atelier-link{align-self:flex-start;border:0;background:none;color:inherit;padding:0;font:inherit;cursor:pointer;text-decoration:underline}
.atelier-save{display:flex;align-items:center;gap:.5rem;margin-inline-end:.5rem;color:var(--theme-elevation-500);font-size:12px}
.atelier-save:not(:empty)::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--theme-success-500)}
.atelier-save[data-state=unsaved]::before,.atelier-save[data-state=saving]::before{background:var(--theme-warning-500)}
.atelier-save[data-state=failed]::before{background:var(--theme-error-500)}
.atelier-save[data-state=failed]{color:var(--theme-error-500)}
.atelier-badge{flex:none;padding:.15rem .55rem;border-radius:999px;font-size:11px;font-weight:500;background:var(--theme-elevation-100)}
.atelier-badge[data-status=published]{background:var(--theme-success-100);color:var(--theme-success-800)}
.atelier-badge[data-status=changed]{background:var(--theme-warning-100);color:var(--theme-warning-800)}
.atelier-row__text{display:flex;flex-direction:column;align-items:flex-start;gap:.15rem;min-width:0}
.atelier-rows__item{display:flex;align-items:center;gap:.25rem}
.atelier-menu{position:relative}
.atelier-menu summary{list-style:none;cursor:pointer}
.atelier-menu summary::-webkit-details-marker{display:none}
.atelier-menu__list{top:calc(100% + 6px)}
.atelier-menu__list{position:absolute;inset-inline-end:0;z-index:10;display:flex;flex-direction:column;min-width:10rem;padding:.25rem;border:1px solid var(--theme-elevation-150);border-radius:4px;background:var(--theme-bg);box-shadow:0 4px 12px rgb(0 0 0/.15)}
.atelier-menu__list button{border:0;background:none;color:inherit;font:inherit;text-align:start;padding:.5rem .75rem;border-radius:3px;cursor:pointer}
.atelier-menu__list button:hover,.atelier-menu__list button:focus-visible{background:var(--theme-elevation-50)}
.atelier-add{padding:.5rem 1rem 1rem}
.atelier-picker{width:min(36rem,90vw);max-height:80vh;padding:1rem;border:1px solid var(--theme-elevation-150);border-radius:6px;background:var(--theme-bg);color:var(--theme-text)}
.atelier-picker::backdrop{background:rgb(0 0 0/.4)}
.atelier-picker__head{display:flex;gap:.75rem;margin-bottom:1rem}
.atelier-picker__head input{flex:1;padding:.5rem .75rem;border:1px solid var(--theme-elevation-150);border-radius:4px;background:var(--theme-input-bg,var(--theme-bg));color:inherit;font:inherit}
.atelier-picker h3{font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;color:var(--theme-elevation-500);margin:.75rem 0 .25rem}
.atelier-picker ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,1fr);gap:.25rem}
.atelier-picker__block{display:flex;flex-direction:column;align-items:stretch;gap:.5rem;width:100%;padding:.6rem .75rem;border:1px solid var(--theme-elevation-100);border-radius:4px;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer}
.atelier-picker__block:hover,.atelier-picker__block:focus-visible{background:var(--theme-elevation-50)}
.atelier-handle{flex:none;border:0;background:none;color:var(--theme-elevation-400);cursor:grab;padding:.4rem .25rem;border-radius:3px;touch-action:none}
.atelier-handle:focus-visible{background:var(--theme-elevation-50);color:inherit}
.atelier-rows__item[data-dragging]{position:relative;z-index:2;background:var(--theme-bg);box-shadow:0 4px 12px rgb(0 0 0/.15);border-radius:4px}
.atelier-menu__list button:disabled{opacity:.4;cursor:default}
.atelier-frame{position:relative;flex:1;display:flex;flex-direction:column}
.atelier-frame__stage{flex:1;display:flex;justify-content:center;overflow:auto}
.atelier-frame iframe{flex:none;height:100%;border:0;background:#fff;box-shadow:0 0 0 1px var(--theme-elevation-100)}
.atelier-frame__bar{position:absolute;inset-inline:0;top:0;height:2px;background:var(--theme-success-500);transform:scaleX(0);transform-origin:left;transition:transform .2s}
.atelier-frame__bar[data-loading]{transform:scaleX(.7);transition:transform 2s}
.atelier-frame__warning{margin:0;padding:.5rem 1rem;background:var(--theme-warning-100);color:var(--theme-warning-800);font-size:.85em}
.atelier-picker__name{display:flex;align-items:center;gap:.6rem}
.atelier-picker__thumb{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:3px;background:var(--theme-elevation-50)}
.atelier-locale{font:inherit;height:32px;padding:0 .5rem;border:1px solid var(--theme-elevation-150);border-radius:4px;background:var(--theme-bg);color:inherit}
.atelier-responsive{margin-block:.5rem;border:0;padding:0}
.atelier-responsive__head{display:flex;align-items:center;gap:.5rem;margin-bottom:.25rem;font-size:.85em}
.atelier-responsive[data-overridden] .atelier-badge{background:var(--theme-success-100);color:var(--theme-success-800)}
.atelier-shortcuts{margin:0;padding:.5rem .75rem;gap:.4rem;min-width:16rem}
.atelier-shortcuts div{display:flex;justify-content:space-between;gap:1rem}
.atelier-shortcuts dd{margin:0}
.atelier-share{padding:.75rem;gap:.5rem;width:22rem;font-size:.85em}
.atelier-share input{width:100%;font:inherit;padding:.3rem}
.btn[aria-disabled=true]{opacity:.5;cursor:not-allowed}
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
        <a aria-label="Back to page settings" className="atelier-tool atelier-back" href={backHref} title="Back to page settings">
          <Icon name="back" />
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
