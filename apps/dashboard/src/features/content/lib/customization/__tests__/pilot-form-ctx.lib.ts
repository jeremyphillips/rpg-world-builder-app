import { loadSeedEquipment } from '@rpg/catalog/equipment'
import { buildContentPurposeSelectors } from '@rpg/contracts'

import { evaluateClassFormDocument } from '../../../classes/lib/class-form-document-evaluate.lib'
import { classFormDef } from '../../../classes/lib/class-form-def'
import type { CharacterClass } from '@rpg/contracts'
import { makeContentFormCtx } from '../../fixtures/content-form-ctx'
import { buildSeedSpellSchoolVocabulary } from '@/features/vocabulary/lib/sets/spell-schools'

export const pilotMonsterFormCtx = makeContentFormCtx({
  equipmentCatalogStatus: 'ready',
  equipmentCatalogById: new Map(),
  skillCatalogStatus: 'ready',
})

export const pilotSpellFormCtx = makeContentFormCtx({
  spellSchoolVocabulary: buildSeedSpellSchoolVocabulary(),
})

export function pilotClassFormCtx(entity: CharacterClass) {
  const rulesetId = entity.rulesetId
  return makeContentFormCtx({
    classCatalogStatus: 'ready',
    skillCatalogStatus: 'ready',
    entityId: entity.id,
    rulesetId,
    options: {
      equipment: buildContentPurposeSelectors(loadSeedEquipment(rulesetId)),
    },
  })
}

export function classOverlaySeed(entity: CharacterClass) {
  const ctx = pilotClassFormCtx(entity)
  const formValues = evaluateClassFormDocument(
    classFormDef.toFormValues(entity, ctx) as never,
    ctx,
    'publish',
  )
  return classFormDef.normalizeOverlayBody!(formValues, { entity }, 'publish')
}

export function catalogOverlaySeed(entity: Record<string, unknown>): Record<string, unknown> {
  const omit = new Set([
    'id',
    'slug',
    'catalogLayer',
    'rulesetId',
    'customization',
    'overlayVersion',
    'seedRowIdsByPath',
    'overlayReadDiagnostics',
  ])
  return Object.fromEntries(Object.entries(entity).filter(([key]) => !omit.has(key)))
}
