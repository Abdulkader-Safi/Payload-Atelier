'use client'
import type { ClientBlock, ClientField, FormState, SanitizedDocumentPermissions } from 'payload'

import { Form, FormSubmit, RenderFields, useConfig, useServerFunctions } from '@payloadcms/ui'
import { useCallback } from 'react'

import { Autosave } from './Autosave.js'

// M0 spike 1: client half. Renders only block row 0's fields inside a Payload Form.
export function SpikeEditorClient({
  id,
  docPermissions,
  initialState,
  locale,
}: {
  docPermissions?: SanitizedDocumentPermissions
  id: string
  initialState: FormState
  locale: string
}) {
  const { config, getEntityConfig } = useConfig()
  const collection = getEntityConfig({ collectionSlug: 'spike-pages' })
  const sections = collection.fields.find(
    (f) => 'name' in f && f.name === 'sections',
  ) as { blockReferences?: string[]; blocks?: ClientBlock[] } & ClientField
  const block = sections.blocks?.find((b) => b.slug === 'spike')
  const api = `${config.serverURL}${config.routes.api}`
  const { getFormState } = useServerFunctions()

  // Same round trip Payload's edit view makes: new rows and server-rendered fields come back here.
  const onChange = useCallback(
    async ({ formState }: { formState: FormState }) => {
      const result = await getFormState({
        id,
        collectionSlug: 'spike-pages',
        docPermissions,
        docPreferences: { fields: {} },
        formState,
        locale,
        operation: 'update',
        renderAllFields: false,
        schemaPath: 'spike-pages',
        skipValidation: true,
      })
      return result.state ?? formState
    },
    [docPermissions, getFormState, id, locale],
  )

  if (!block) {
    return <p>block not found</p>
  }

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
    <div id="spike-form" style={{ overflow: 'auto', padding: 32, width: 420 }}>
      <p>
        Locale: <strong id="spike-locale">{locale}</strong> ·{' '}
        <a href={`?locale=${locale === 'en' ? 'ar' : 'en'}`} id="spike-switch">
          switch to {locale === 'en' ? 'ar' : 'en'}
        </a>
      </p>
      <Form
        action={`${api}/spike-pages/${id}?draft=true&autosave=true&locale=${locale}&depth=0`}
        initialState={initialState}
        method="PATCH"
        onChange={[onChange]}
      >
        <RenderFields
          fields={block.fields}
          parentIndexPath=""
          parentPath="sections.0"
          parentSchemaPath="spike-pages.sections.spike"
          permissions={true}
        />
        <FormSubmit>Save draft</FormSubmit>
        <Autosave
          action={`${api}/spike-pages/${id}?draft=true&autosave=true&locale=${locale}&depth=0`}
          frameId="spike-frame"
        />
      </Form>
    </div>
    <iframe id="spike-frame" sandbox="allow-same-origin allow-scripts" src={`/spike-preview/${id}?locale=${locale}`} style={{ border: 0, flex: 1 }} title="Preview" />
    </div>
  )
}
