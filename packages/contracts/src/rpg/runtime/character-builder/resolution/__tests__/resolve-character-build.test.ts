import { describe, expect, it } from 'vitest'

import { CHARACTER_EQUIPMENT_INVENTORY_BUCKETS } from '../../../character/sheet/equipment-inventory'
import { indexCharacterBuildCatalog } from '../../context'
import { createEmptyCharacterBuilderDraft } from '../../draft/draft'
import { resolveAutomaticNpcBuild } from '../../automatic/resolve-automatic-npc-build'
import {
  builderTestContext,
  createCharacterBuildContext,
  dwarfSpecies,
} from '../../__tests__/fixtures/test-fixtures'
import { buildCharacterPreviewFromResolution } from '../../preview/preview'
import {
  isCharacterBuildCatalogIndexed,
  resolveCharacterBuild,
  type CharacterBuildResolution,
} from '../resolve-character-build'

function loadoutEquipmentSummaryLabels(resolution: CharacterBuildResolution): string[] {
  if (resolution.loadout.status !== 'ready') return []
  const { equipment, catalogIndex } = resolution.loadout.loadout
  const labels: string[] = []
  for (const bucket of CHARACTER_EQUIPMENT_INVENTORY_BUCKETS) {
    for (const entry of equipment[bucket]) {
      const item = catalogIndex.equipment.get(entry.equipmentId)
      if (item) labels.push(item.name)
    }
  }
  return labels
}

describe('resolveCharacterBuild', () => {
  it('changes when draft or context reference changes', () => {
    const draftA = createEmptyCharacterBuilderDraft()
    const draftB = { ...draftA, identity: { ...draftA.identity, name: 'A' } }
    const resolutionA = resolveCharacterBuild(draftA, builderTestContext)
    const resolutionB = resolveCharacterBuild(draftB, builderTestContext)

    expect(resolutionA.draft).toBe(draftA)
    expect(resolutionB.draft).toBe(draftB)
    expect(resolutionA).not.toBe(resolutionB)
  })

  it('does not invent loadout when catalog is unavailable', () => {
    const draft = createEmptyCharacterBuilderDraft()
    const context = { ...builderTestContext, catalog: {} as typeof builderTestContext.catalog }

    expect(isCharacterBuildCatalogIndexed(context.catalog)).toBe(false)
    const resolution = resolveCharacterBuild(draft, context)
    expect(resolution.catalog).toBe('unavailable')
    expect(resolution.loadout.status).toBe('unavailable')
    expect(resolution.choices.status).toBe('unavailable')
  })

  it('projects equipment summary from ready loadout', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
      species: { speciesId: 'srd-cc-5.2.1:dwarf' },
      abilities: {
        method: 'standard-array' as const,
        scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      },
    }
    const resolution = resolveCharacterBuild(draft, builderTestContext)
    expect(resolution.loadout.status).toBe('ready')

    const catalogIndex = indexCharacterBuildCatalog(builderTestContext.catalog)
    const preview = buildCharacterPreviewFromResolution(resolution)
    const weaponLabels = new Set(
      Array.from(catalogIndex.equipment.values()).map((item) => item.name),
    )
    expect(preview.equipmentSummary.every((label) => weaponLabels.has(label))).toBe(true)
  })

  it('projects equipment summary from ready loadout for a level-zero NPC', () => {
    const context = createCharacterBuildContext({
      characterKind: 'npc',
      rulesScope: { type: 'campaign', campaignId: 'campaign-1', rulesetId: 'srd-cc-5.2.1' },
    })
    const built = resolveAutomaticNpcBuild({
      context,
      seed: {
        name: 'Guard',
        speciesId: dwarfSpecies.id,
        level: 0,
        alignment: 'n',
        gender: 'male',
        npcTemplateId: 'guard',
      },
    })
    expect(built.ok).toBe(true)
    if (!built.ok) return

    const resolution = resolveCharacterBuild(built.draft, context)
    expect(resolution.catalog).toBe('ready')
    expect(resolution.loadout.status).toBe('ready')

    const preview = buildCharacterPreviewFromResolution(resolution)
    expect(preview.equipmentSummary).toEqual(loadoutEquipmentSummaryLabels(resolution))
  })
})
