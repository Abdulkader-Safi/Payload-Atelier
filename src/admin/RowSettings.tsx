'use client'
import type { ClientBlock, ClientField, FormState, SanitizedDocumentPermissions } from 'payload'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { Row } from './editorState.js'

import { Form, RenderFields, useAllFormFields, useConfig, useForm, useServerFunctions } from './payload-ui.js'

type Props = {
  collectionSlug: string
  docId: string
  docPermissions?: SanitizedDocumentPermissions
  locale?: string
  onChange: (row: Row) => void
  row: Row
}

// Pushes the form's values for the row back into the editor's working copy.
const Sync = ({ onChange }: { onChange: (row: Row) => void }) => {
  const [fields] = useAllFormFields()
  const { getData } = useForm()
  // Compare by value: the first run (and Strict Mode's second) only records what the form holds,
  // so opening a row isn't an edit.
  const last = useRef<string>(undefined)
  useEffect(() => {
    const row = (getData() as { sections?: Row[] }).sections?.[0]
    const json = JSON.stringify(row)
    if (last.current === undefined) {
      last.current = json
      return
    }
    if (row && json !== last.current) {
      last.current = json
      onChange(row)
    }
  }, [fields, getData, onChange])
  return null
}

/**
 * One row's Payload form (FR-EDIT-02). The form holds only this row, as `sections.0`, built
 * from the working copy when the row opens; the editor's reducer stays the source of truth.
 */
export const RowSettings = ({ collectionSlug, docId, docPermissions, locale, onChange, row }: Props) => {
  const { getEntityConfig } = useConfig()
  const { getFormState } = useServerFunctions()
  const [state, setState] = useState<FormState | null>(null)
  const [failed, setFailed] = useState(false)
  const base = { id: docId, collectionSlug, docPermissions, docPreferences: { fields: {} }, locale, operation: 'update' as const, schemaPath: collectionSlug, skipValidation: true }

  // Built once per row: the parent keys this component by row id and locale.
  const initial = useRef({ ...base, data: { sections: [row] } })
  useEffect(() => {
    let live = true
    getFormState({ ...initial.current, renderAllFields: true })
      .then((result) => live && (result.state ? setState(result.state) : setFailed(true)))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [getFormState])

  // Payload's edit view makes the same round trip; new array rows and server-rendered fields come back here.
  const onFormChange = useCallback(
    async ({ formState }: { formState: FormState }) => (await getFormState({ ...initial.current, formState, renderAllFields: false })).state ?? formState,
    [getFormState],
  )

  const sections = getEntityConfig({ collectionSlug })?.fields.find((f) => 'name' in f && f.name === 'sections') as
    | ({ blocks?: ClientBlock[] } & ClientField)
    | undefined
  const block = sections?.blocks?.find((b) => b.slug === row.blockType)

  if (failed || !block) {
    return <p className="atelier-muted">This section's settings couldn't be loaded.</p>
  }
  if (!state) {
    return <p aria-busy="true" className="atelier-muted">Loading</p>
  }
  return (
    <Form initialState={state} onChange={[onFormChange]}>
      <RenderFields
        fields={block.fields}
        parentIndexPath=""
        parentPath="sections.0"
        parentSchemaPath={`${collectionSlug}.sections.${block.slug}`}
        permissions={true}
      />
      <Sync onChange={onChange} />
    </Form>
  )
}
