import type { AdminViewServerProps } from 'payload'

import { notFound, redirect } from 'next/navigation.js'

import type { BlockMeta, Row } from './editorState.js'

import { getAtelier } from '../index.js'
import { EditorClient } from './EditorClient.js'

/** `/admin/atelier/:collection/:id`. A root view, so the admin's nav isn't drawn (FR-EDIT-01). */
export async function AtelierEditorView({ initPageResult, params }: AdminViewServerProps) {
  const { permissions, req } = initPageResult
  const { config } = req.payload
  const atelier = getAtelier(config)
  const [, collection, id] = (params?.segments as string[] | undefined) ?? []
  if (!atelier?.enabled || collection !== atelier.collectionSlug || !id) {
    return notFound()
  }
  if (!req.user) {
    return redirect(`${config.routes.admin}/login?redirect=${encodeURIComponent(`${config.routes.admin}/atelier/${collection}/${id}`)}`)
  }
  const page = await req.payload
    .findByID({
      id,
      collection: atelier.collectionSlug,
      depth: 0,
      draft: true,
      // edit what this locale holds, not the fallback, or saving copies English into Arabic
      fallbackLocale: false,
      locale: req.locale,
      overrideAccess: false,
      user: req.user,
    })
    .catch(() => null)
  if (!page) {
    return notFound()
  }

  // The main document is what visitors see; `page` is the latest version, a draft after any autosave.
  const live = await req.payload.findByID({ id, collection: atelier.collectionSlug, depth: 0, overrideAccess: false, select: { _status: true }, user: req.user })
  const doc = page as { _status?: string; sections?: Row[]; title?: string }
  const status = (live as { _status?: string })._status !== 'published' ? 'draft' : doc._status === 'draft' ? 'changed' : 'published'

  const language = req.i18n.language
  const text = (label: Record<string, string> | string) => (typeof label === 'string' ? label : (label[language] ?? Object.values(label)[0] ?? ''))
  // Translated defaults only seed the default locale, like the field defaults (FR-BLOCK-04).
  const isDefaultLocale = !config.localization || req.locale === config.localization.defaultLocale
  const blocks: BlockMeta[] = [...atelier.registry.values()].map((b) => ({
    slug: b.slug,
    category: b.category,
    defaults: Object.fromEntries(Object.entries(b.defaults ?? {}).filter(([key]) => isDefaultLocale || !b.translated?.includes(key))),
    icon: b.icon,
    label: text(b.label),
    labelField: b.labelField,
  }))
  return (
    <EditorClient
      backHref={`${config.routes.admin}/collections/${collection}/${id}`}
      blocks={blocks}
      collectionSlug={collection}
      docId={id}
      docPermissions={permissions.collections?.[collection]}
      locale={req.locale ?? undefined}
      sections={doc.sections ?? []}
      status={status}
      title={doc.title || 'Untitled'}
    />
  )
}
