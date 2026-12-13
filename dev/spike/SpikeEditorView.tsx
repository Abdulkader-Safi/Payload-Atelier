import type { AdminViewServerProps } from 'payload'

import { buildFormState } from '@payloadcms/ui/utilities/buildFormState'

import { SpikeEditorClient } from './SpikeEditorClient.js'

// M0 spike 1: server half. Loads the draft and builds Payload form state for the whole doc.
export async function SpikeEditorView({ initPageResult, params }: AdminViewServerProps) {
  const { req } = initPageResult
  const segments = (params?.segments as string[]) || []
  const id = segments[segments.length - 1]
  const locale = req.locale || 'en'
  // without permissions every server-rendered field (Lexical) comes back read-only
  const docPermissions = initPageResult.permissions.collections?.['spike-pages']

  const doc = await req.payload.findByID({
    id,
    collection: 'spike-pages',
    depth: 0,
    draft: true,
    // edit what this locale really holds, not the fallback
    fallbackLocale: false,
    locale,
    overrideAccess: false,
    user: req.user,
  })

  const { state } = await buildFormState({
    id,
    collectionSlug: 'spike-pages',
    data: doc,
    docPermissions,
    docPreferences: { fields: {} },
    locale,
    operation: 'update',
    renderAllFields: true,
    req,
    schemaPath: 'spike-pages',
    skipValidation: true,
  })

  return <SpikeEditorClient docPermissions={docPermissions} id={id} initialState={state} key={locale} locale={locale} />
}
