import type { BlockProps } from '../options.js'

import { mdText, mdUrl } from '../lib/markdown.js'
import { defineBlock } from '../options.js'
import { altField, columnClasses, columnsField, H2, media, mediaField, type MediaValue } from './media.js'

type GalleryData = { columns?: null | string; heading?: null | string; images?: { alt?: null | string; image?: MediaValue }[] | null }

// Ported from Filament's gallery.blade.php.
export const Gallery = ({ data, shared }: BlockProps<GalleryData>) => {
  const images = (data.images ?? []).map((i) => ({ alt: i.alt, img: media(i.image) })).filter((i) => i.img)
  return (
    <section {...shared} className={`${shared.className ?? ''} px-6 py-16`}>
      <div className="mx-auto max-w-5xl">
        {data.heading ? <h2 className={`mb-8 ${H2}`}>{data.heading}</h2> : null}
        {images.length ? (
          <div className={`grid grid-cols-1 gap-4 ${columnClasses(data.columns)}`}>
            {images.map(({ alt, img }, i) => (
              <img alt={alt ?? ''} className="aspect-4/3 w-full rounded-lg object-cover" height={600} key={i} loading="lazy" src={img!.src} width={800} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-atelier-muted">No images yet.</p>
        )}
      </div>
    </section>
  )
}

export const gallery = defineBlock<GalleryData>({
  slug: 'gallery',
  category: 'Media',
  component: Gallery,
  defaults: { columns: '3' },
  fields: [{ name: 'heading', type: 'text' }, columnsField, { name: 'images', type: 'array', fields: [mediaField('image', 'Image'), altField()] }],
  icon: 'squares-2x2',
  label: 'Gallery',
  labelField: 'heading',
  supports: ['background', 'padding'],
  toMarkdown: ({ data }) =>
    [data.heading && `## ${mdText(data.heading)}`, ...(data.images ?? []).map((i) => media(i.image)).map((img, n) => img && `![${mdText(data.images![n].alt)}](${mdUrl(img.src)})`)]
      .filter(Boolean)
      .join('\n\n'),
  // the images and their alt text are per locale: a screenshot can differ by language
  translated: ['heading', 'images'],
})
