import { getMonsterBySlug } from '@rpg/catalog/monsters'
import {
  catalogContentMediaExpectedRevisionField,
  SYSTEM_OVERLAY_INTENT_FIELD,
} from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { makeContentFormCtx, TEST_CAMPAIGN_ID } from '../../../lib/fixtures/content-form-ctx'
import { loadContentEditFormState } from '../../../lib/forms/shells/edit/content-edit-load'
import { prepareSerializedContentFormWrite } from '../../../lib/forms/shells/submit/pipeline/prepare-serialized-content-form-write.lib'

import { monsterFormDef } from '../form/monster-form-def'
import type { MonsterFormValues } from '../form/monster-form-values'

const RULESET_ID = 'srd-cc-5.2.1'

function systemSwarmEntity() {
  const catalog = getMonsterBySlug(RULESET_ID, 'swarm-of-insects')
  expect(catalog).toBeDefined()
  return {
    ...catalog!,
    catalogLayer: 'system' as const,
    status: 'published' as const,
    overlayRevision: 0,
    seedRowIdsByPath: {
      traits: catalog!.traits?.map((trait) => trait.id) ?? [],
    },
  }
}

function loadSwarmEdit() {
  const entity = systemSwarmEntity()
  const optionsCtx = makeContentFormCtx({
    equipmentCatalogStatus: 'ready',
    equipmentCatalogById: new Map(),
    skillCatalogStatus: 'ready',
    skillCatalogBySlug: new Map(),
    spellCatalogStatus: 'ready',
    spellCatalogById: new Map(),
    rulesetId: RULESET_ID,
  })
  return {
    entity,
    catalogSeed: getMonsterBySlug(RULESET_ID, 'swarm-of-insects') as Record<string, unknown>,
    ...loadContentEditFormState({
      def: monsterFormDef,
      entity,
      optionsCtx,
      campaignId: TEST_CAMPAIGN_ID,
      entityId: entity.id,
      armorClassRules: optionsCtx.armorClassRules,
    }),
  }
}

describe('monster system overlay managed media serialize', () => {
  it('seeds media on toFormValues for session baseline symmetry', () => {
    const loaded = loadSwarmEdit()
    const values = loaded.defaultValues as MonsterFormValues
    expect(values.media).toBeDefined()
    expect(values.media?.revision).toBeDefined()
  })

  it('omits media from the wire when only sizes change and media is unregistered', () => {
    const loaded = loadSwarmEdit()
    const baselineValues = loaded.defaultValues as MonsterFormValues
    const baselineSizes = [...(baselineValues.sizes ?? [])]
    expect(baselineSizes.length).toBeGreaterThan(0)

    const toggledSizes =
      baselineSizes.length > 1 ? [baselineSizes[1]!] : [...baselineSizes, 'large']

    const draft: MonsterFormValues = {
      ...baselineValues,
      sizes: toggledSizes as MonsterFormValues['sizes'],
    }
    delete (draft as { media?: unknown }).media

    const overlayBaseline = monsterFormDef.normalizeOverlayBody!(
      baselineValues,
      { entity: loaded.entity, armorClassRules: loaded.layoutCtx.armorClassRules },
      loaded.validationIntent,
    )

    const prepared = prepareSerializedContentFormWrite({
      def: monsterFormDef,
      values: draft,
      form: {
        control: {},
        formState: { defaultValues: baselineValues },
      } as never,
      inputCtx: { entity: loaded.entity, armorClassRules: loaded.layoutCtx.armorClassRules },
      validationIntent: loaded.validationIntent,
      operation: 'update',
      rulesetId: RULESET_ID,
      serializeOptions: {
        overlayBaseline,
        catalogSeed: loaded.catalogSeed,
        expectedOverlayVersion: loaded.entity.overlayVersion ?? null,
        entityId: loaded.entity.id,
        seedRowIdsByPath: loaded.entity.seedRowIdsByPath,
      },
    })

    const payload = prepared.payload as Record<string, unknown>
    expect(payload[SYSTEM_OVERLAY_INTENT_FIELD]).toBeDefined()
    expect(payload.media).toBeUndefined()
    expect(payload[catalogContentMediaExpectedRevisionField]).toBeUndefined()
  })
})
