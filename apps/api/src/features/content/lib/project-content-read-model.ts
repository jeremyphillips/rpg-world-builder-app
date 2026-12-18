import type { CatalogOverlayListFailure, ContentCustomizationSummary } from '@rpg/contracts'

export type ContentReadProjectionViewer = {
  viewerIsManager: boolean
}

export type ContentReadProjectionOptions = {
  viewer: ContentReadProjectionViewer
  customization?: ContentCustomizationSummary
}

const OVERLAY_MANAGER_FIELDS = [
  'seedRowIdsByPath',
  'overlayVersion',
  'overlayReadDiagnostics',
  'customization',
] as const

function stripOverlayManagerFields<T extends Record<string, unknown>>(row: T): T {
  const next = { ...row }
  for (const key of OVERLAY_MANAGER_FIELDS) {
    delete next[key]
  }
  return next
}

/** Viewer-scoped list/write projection: overlay metadata and customization for managers on system rows only. */
export function projectContentReadModel<T extends Record<string, unknown>>(
  row: T,
  options: ContentReadProjectionOptions,
): T {
  if (!options.viewer.viewerIsManager) {
    return stripOverlayManagerFields(row)
  }

  if (row.catalogLayer === 'homebrew') {
    return stripOverlayManagerFields(row)
  }

  if (!options.customization) {
    return stripOverlayManagerFields(row)
  }

  return {
    ...row,
    customization: options.customization,
  }
}

export type ProjectedCatalogOverlayListFailure = CatalogOverlayListFailure & {
  customization?: ContentCustomizationSummary
}

export function projectOverlayFailureReadModel(
  failure: CatalogOverlayListFailure,
  options: ContentReadProjectionOptions,
): ProjectedCatalogOverlayListFailure {
  if (!options.viewer.viewerIsManager || !options.customization) {
    return failure
  }
  return {
    ...failure,
    customization: options.customization,
  }
}
