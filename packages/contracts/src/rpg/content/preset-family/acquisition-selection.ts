import { cloneParsedDraftConfig } from './clone-parsed-draft-config'
import type { ParsedDraftConfig } from './preset-family-types'

export type AcquisitionDraftTarget =
  | { definition: 'monster-action'; kind: string }
  | { definition: 'content-trait'; kind: string }
  | { definition: 'trait-template'; templateId: string }
  | { definition: 'monster-trait'; definitionId: string }

export type AcquisitionSelectionPayload = {
  target: AcquisitionDraftTarget
  familyId?: string
  recognizedPresetId?: string
  draftConfig: ParsedDraftConfig
}

const ACQUISITION_SELECTION = Symbol('AcquisitionSelection')

export class AcquisitionSelection {
  readonly [ACQUISITION_SELECTION] = true

  constructor(readonly payload: AcquisitionSelectionPayload) {}

  createDraft(rowId: string): Record<string, unknown> {
    const draftConfig = cloneParsedDraftConfig(this.payload.draftConfig)
    const base: Record<string, unknown> = { id: rowId }
    if (this.payload.familyId) base.familyId = this.payload.familyId
    if (this.payload.recognizedPresetId) {
      base.recognizedPresetId = this.payload.recognizedPresetId
    }
    if (this.payload.target.definition === 'monster-action') {
      return { ...base, kind: this.payload.target.kind, ...draftConfig }
    }
    if (this.payload.target.definition === 'content-trait') {
      return { ...base, kind: this.payload.target.kind, ...draftConfig }
    }
    if (this.payload.target.definition === 'trait-template') {
      return {
        ...base,
        kind: 'template',
        templateId: this.payload.target.templateId,
        config: draftConfig,
      }
    }
    return {
      ...base,
      definitionId: this.payload.target.definitionId,
      ...draftConfig,
    }
  }
}

export function isAcquisitionSelection(value: unknown): value is AcquisitionSelection {
  return value instanceof AcquisitionSelection
}
