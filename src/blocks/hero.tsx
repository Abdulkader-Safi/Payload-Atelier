import type { BlockProps } from '../options.js'

import { mdText, mdUrl } from '../lib/markdown.js'
import { safeUrl, urlField } from '../lib/safe-url.js'
import { defineBlock } from '../options.js'

type HeroData = {
  align?: 'center' | 'left' | null
  ctaLabel?: null | string
  ctaUrl?: null | string
  eyebrow?: null | string
  heading?: null | string
  image?: { alt?: null | string; url?: null | string } | null | number | string
  subheading?: null | string
}

// Ported from Filament's hero.blade.php. Logical utilities (ps, text-start) keep it right in RTL.
export const Hero = ({ data, shared }: BlockProps<HeroData>) => {
  const center = data.align === 'center'
  const image = typeof data.image === 'object' && data.image?.url ? safeUrl(data.image.url) : null
  const href = safeUrl(data.ctaUrl) ?? '#'
  return (
    <section
      {...shared}
      className={`${shared.className ?? ''} relative overflow-hidden px-6 py-24 sm:py-32 ${center ? 'text-center' : 'text-start'}`}
      style={{
        ...(image ? { backgroundImage: `url("${encodeURI(image)}")`, backgroundPosition: 'center', backgroundSize: 'cover' } : {}),
        ...shared.style,
      }}
    >
      {image ? <div className="absolute inset-0 bg-black/50" /> : null}
      <div className={`relative mx-auto max-w-3xl ${image ? 'text-white' : ''}`}>
        {data.eyebrow ? (
          <p className={`text-sm font-semibold tracking-widest uppercase ${image ? 'text-white/80' : 'text-atelier-muted'}`}>{data.eyebrow}</p>
        ) : null}
        {data.heading ? <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">{data.heading}</h1> : null}
        {data.subheading ? (
          <p className={`mt-6 text-lg text-pretty sm:text-xl ${image ? 'text-white/90' : 'text-atelier-muted'}`}>{data.subheading}</p>
        ) : null}
        {data.ctaLabel ? (
          <div className={`mt-10 flex gap-4 ${center ? 'justify-center' : ''}`}>
            {/* The primary token, so a site's brand colour reaches the button. Over a photo it stays white. */}
            <a
              className={`rounded-md px-5 py-3 text-sm font-medium transition hover:opacity-90 ${
                image ? 'bg-white text-neutral-900' : 'bg-atelier-primary text-atelier-on-primary'
              }`}
              href={href}
            >
              {data.ctaLabel}
            </a>
          </div>
        ) : null}
      </div>
    </section>
  )
}

export const hero = defineBlock<HeroData>({
  slug: 'hero',
  category: 'Layout',
  component: Hero,
  defaults: {
    align: 'left',
    ctaLabel: 'Get in touch',
    ctaUrl: '#',
    heading: 'A headline that earns the scroll',
    subheading: 'One sentence explaining what this is and who it is for.',
  },
  fields: [
    { name: 'eyebrow', type: 'text' },
    { name: 'heading', type: 'text' },
    { name: 'subheading', type: 'textarea' },
    { name: 'ctaLabel', type: 'text', label: 'Button label' },
    urlField({ name: 'ctaUrl', label: 'Button link' }),
    // relationTo is replaced with the `mediaCollection` option
    { name: 'image', type: 'upload', custom: { atelierMedia: true }, relationTo: 'media' },
    {
      name: 'align',
      type: 'select',
      options: [
        { label: 'Start', value: 'left' },
        { label: 'Centre', value: 'center' },
      ],
    },
  ],
  icon: 'rectangle-group',
  label: 'Hero',
  labelField: 'heading',
  supports: ['background', 'padding'],
  toMarkdown: ({ data }) => {
    const href = safeUrl(data.ctaUrl)
    return [data.eyebrow && mdText(data.eyebrow), data.heading && `## ${mdText(data.heading)}`, data.subheading && mdText(data.subheading), data.ctaLabel && href && `[${mdText(data.ctaLabel)}](${mdUrl(href)})`]
      .filter(Boolean)
      .join('\n\n')
  },
  translated: ['eyebrow', 'heading', 'subheading', 'ctaLabel'],
})
