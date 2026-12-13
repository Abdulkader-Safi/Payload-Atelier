import config from '@payload-config'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getPayload } from 'payload'

import { PreviewBridge } from '../../../../spike/PreviewBridge.js'

// M0 spike 2: renders the latest draft. ponytail: no preview token, spike only (M2 adds it).
export default async function SpikePreview({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ locale?: string }>
}) {
  const { id } = await params
  const { locale = 'en' } = await searchParams
  const payload = await getPayload({ config })
  const doc = await payload.findByID({ id, collection: 'spike-pages', depth: 1, draft: true, locale: locale as 'ar' | 'en' })

  return (
    <main dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      {(doc.sections || []).map((s, i) => s.blockType !== 'spike' ? null : (
        <section data-atelier-block={i} key={s.id || i} style={{ borderBottom: '1px solid #ddd', minHeight: 320, padding: 48 }}>
          <h2>{s.heading}</h2>
          <ul>{(s.items || []).map((it, j) => <li key={it.id || j}>{it.label}</li>)}</ul>
          {s.body ? <RichText data={s.body} /> : null}
        </section>
      ))}
      <PreviewBridge stamp={doc.updatedAt} />
    </main>
  )
}
