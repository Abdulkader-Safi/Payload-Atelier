import type { BlockProps } from '../options.js'

import { mdText, mdUrl } from '../lib/markdown.js'
import { defineBlock } from '../options.js'
import { altField, media, mediaField, type MediaValue } from './media.js'

type ImageData = { alt?: null | string; caption?: null | string; image?: MediaValue; width?: 'container' | 'full' | 'wide' | null }

// Ported from Filament's image.blade.php.
export const Image = ({ data, shared }: BlockProps<ImageData>) => {
  const img = media(data.image)
  const max = data.width === 'wide' ? 'max-w-5xl' : data.width === 'full' ? 'max-w-none' : 'max-w-3xl'
  return (
    <section {...shared} className={`${shared.className ?? ''} px-6 py-12`}>
      <figure className={`mx-auto ${max}`}>
        {img ? (
          <img alt={data.alt ?? ''} className="h-auto w-full rounded-lg object-cover" height={img.height ?? 900} loading="lazy" src={img.src} width={img.width ?? 1600} />
        ) : (
          <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-atelier-surface text-sm text-atelier-muted">No image chosen</div>
        )}
        {data.caption ? <figcaption className="mt-3 text-center text-sm text-atelier-muted">{data.caption}</figcaption> : null}
      </figure>
    </section>
  )
}

export const image = defineBlock<ImageData>({
  slug: 'image',
  category: 'Media',
  component: Image,
  defaults: { width: 'container' },
  fields: [
    mediaField('image', 'Image'),
    altField(),
    { name: 'caption', type: 'text' },
    {
      name: 'width',
      type: 'select',
      options: [
        { label: 'Text width', value: 'container' },
        { label: 'Wide', value: 'wide' },
        { label: 'Full width', value: 'full' },
      ],
    },
  ],
  icon: 'photo',
  label: 'Image',
  labelField: 'caption',
  supports: ['background', 'padding'],
  toMarkdown: ({ data }) => {
    const img = media(data.image)
    return [img && `![${mdText(data.alt)}](${mdUrl(img.src)})`, data.caption && `*${mdText(data.caption)}*`].filter(Boolean).join('\n\n')
  },
  translated: ['alt', 'caption'],
})
