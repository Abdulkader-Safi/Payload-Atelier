import type { AdminViewServerProps } from 'payload'

import { notFound, redirect } from 'next/navigation.js'

import { getAtelier } from '../index.js'
import { EditorShell } from './EditorShell.js'

/** `/admin/atelier/:collection/:id`. A root view, so the admin's nav isn't drawn (FR-EDIT-01). */
export async function AtelierEditorView({ initPageResult, params }: AdminViewServerProps) {
  const { req } = initPageResult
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
    .findByID({ id, collection: atelier.collectionSlug, depth: 0, draft: true, locale: req.locale, overrideAccess: false, user: req.user })
    .catch(() => null)
  if (!page) {
    return notFound()
  }
  return <EditorShell backHref={`${config.routes.admin}/collections/${collection}/${id}`} title={String((page as { title?: string }).title ?? 'Untitled')} />
}
