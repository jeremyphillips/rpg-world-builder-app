import type { ContentCustomizationSummary } from '@rpg/contracts'

export type ContentCustomizationEntityFields = {
  id: string
  name: string
  customization?: ContentCustomizationSummary
  overlayVersion?: string | null
}

export function readContentCustomizationSummary(
  entity: unknown,
): ContentCustomizationSummary | undefined {
  if (typeof entity !== 'object' || entity === null) return undefined
  return (entity as { customization?: ContentCustomizationSummary }).customization
}

export function readContentOverlayVersion(entity: unknown): string | null | undefined {
  if (typeof entity !== 'object' || entity === null) return undefined
  const summary = readContentCustomizationSummary(entity)
  if (summary && 'overlayVersion' in summary) {
    return summary.overlayVersion
  }
  return (entity as { overlayVersion?: string | null }).overlayVersion
}

export function isPersistedContentCustomizationModified(entity: unknown): boolean {
  return readContentCustomizationSummary(entity)?.state === 'modified'
}
