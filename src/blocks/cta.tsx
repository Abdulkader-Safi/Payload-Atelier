import type { BlockProps } from '../options.js'

import { mdText, mdUrl } from '../lib/markdown.js'
import { safeUrl, urlField } from '../lib/safe-url.js'
import { defineBlock } from '../options.js'
import { H2 } from './media.js'

type CtaData = { body?: null | string; ctaLabel?: null | string; ctaUrl?: null | string; heading?: null | string }

// Ported from Filament's cta.blade.php. Painted from the tokens, so the loudest panel follows a rebrand.
export const Cta = ({ data, shared }: BlockProps<CtaData>) => {
  const href = safeUrl(data.ctaUrl) ?? '#'
  return (
    <section {...shared} className={`${shared.className ?? ''} px-6 py-16`}>
      <div className="mx-auto max-w-4xl rounded-2xl bg-atelier-primary px-8 py-12 text-center text-atelier-on-primary">
        {data.heading ? <h2 className={H2}>{data.heading}</h2> : null}
        {data.body ? <p className="mx-auto mt-3 max-w-xl text-pretty opacity-90">{data.body}</p> : null}
        {data.ctaLabel ? (
          <a className="mt-8 inline-block rounded-md bg-atelier-on-primary px-5 py-3 text-sm font-medium text-atelier-primary transition hover:opacity-90" href={href}>
            {data.ctaLabel}
          </a>
        ) : null}
      </div>
    </section>
  )
}

export const cta = defineBlock<CtaData>({
  slug: 'cta',
  category: 'Content',
  component: Cta,
  defaults: { body: 'Tell us what you need and we will come back within a day.', ctaLabel: 'Start a project', ctaUrl: '#', heading: 'Ready when you are' },
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'body', type: 'textarea' },
    { name: 'ctaLabel', type: 'text', label: 'Button label' },
    urlField({ name: 'ctaUrl', label: 'Button link' }),
  ],
  icon: 'megaphone',
  label: 'Call to action',
  labelField: 'heading',
  supports: ['padding'],
  toMarkdown: ({ data }) => {
    const href = safeUrl(data.ctaUrl)
    return [data.heading && `## ${mdText(data.heading)}`, data.body && mdText(data.body), data.ctaLabel && href && `[${mdText(data.ctaLabel)}](${mdUrl(href)})`].filter(Boolean).join('\n\n')
  },
  translated: ['heading', 'body', 'ctaLabel'],
})
