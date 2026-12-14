import type { BlockProps } from '../options.js'

import { mdText } from '../lib/markdown.js'
import { safeUrl, urlField } from '../lib/safe-url.js'
import { defineBlock } from '../options.js'
import { media, mediaField, type MediaValue } from './media.js'

type Logo = { image?: MediaValue; name?: null | string; url?: null | string }
type LogoWallData = { heading?: null | string; logos?: Logo[] | null }

// Ported from Filament's logo-wall.blade.php. The name is the logo's alt text.
export const LogoWall = ({ data, shared }: BlockProps<LogoWallData>) => (
  <section {...shared} className={`${shared.className ?? ''} px-6 py-12`}>
    <div className="mx-auto max-w-5xl text-center">
      {data.heading ? <p className="text-sm font-medium tracking-widest text-atelier-muted uppercase">{data.heading}</p> : null}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
        {(data.logos ?? []).map((logo, i) => {
          const img = media(logo.image)
          if (!img) {
            return null
          }
          const href = safeUrl(logo.url)
          const picture = <img alt={logo.name ?? ''} className="h-8 w-auto opacity-60 transition hover:opacity-100" height={32} loading="lazy" src={img.src} width={img.width && img.height ? Math.round((32 * img.width) / img.height) : undefined} />
          return href ? (
            <a href={href} key={i} rel="noopener">
              {picture}
            </a>
          ) : (
            <span key={i}>{picture}</span>
          )
        })}
      </div>
    </div>
  </section>
)

export const logoWall = defineBlock<LogoWallData>({
  slug: 'logoWall',
  category: 'Content',
  component: LogoWall,
  defaults: { heading: 'Trusted by' },
  fields: [
    { name: 'heading', type: 'text' },
    {
      name: 'logos',
      type: 'array',
      fields: [mediaField('image', 'Logo'), { name: 'name', type: 'text', admin: { description: 'The company name, read out instead of the logo.' }, required: true }, urlField({ name: 'url', label: 'Link' })],
    },
  ],
  icon: 'building-office-2',
  label: 'Logo wall',
  labelField: 'heading',
  supports: ['background', 'padding'],
  toMarkdown: ({ data }) => [data.heading && mdText(data.heading), (data.logos ?? []).map((l) => mdText(l.name)).filter(Boolean).join(', ')].filter(Boolean).join('\n\n'),
  translated: ['heading'],
})
