'use client'
import { useConfig, useDocumentInfo } from './payload-ui.js'

/** Opens the visual editor from a page's admin screen (FR-EDIT-01). Hidden until the page exists. */
export const EditPageButton = () => {
  const { id, collectionSlug } = useDocumentInfo()
  const { config } = useConfig()
  if (!id || !collectionSlug) {
    return null
  }
  return (
    <a className="btn btn--style-primary btn--size-medium" href={`${config.routes.admin}/atelier/${collectionSlug}/${id}`} style={{ margin: 0 }}>
      Edit page
    </a>
  )
}
