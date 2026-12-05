import { resolvedDisplayNameName, resolveActionDisplayName } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import type { MonsterFormValues } from '../monsters/lib/form/monster-form-values'

import { createDraftRowFromAcquisitionId, familyAcquisitionItemId } from '../lib/acquisition'
import { resolveMonsterTraitDraftFacing } from './domains/trait/resolve-trait-facing'
import { resolveTraitStatBlockRulesFacingForFormRow } from '../monsters/lib/presentation/resolve-trait-stat-block-rules-facing'
import { resolveSpeciesTraitDraftFacing } from './domains/trait/resolve-trait-facing'
import { createMonsterActionFromAcquisition } from '../monsters/lib/actions/acquisition/monster-action-acquisition'

const koboldSunlightRow = {
  id: 'light-sensitivity',
  kind: 'template' as const,
  templateId: 'light-sensitivity',
  familyId: 'light-sensitivity',
  recognizedPresetId: 'sunlight-sensitivity',
  config: { exposureKind: 'sunlight' as const, rollTargets: ['attack', 'ability-check'] as const },
}

const monsterHost = {
  name: 'Kobold',
  lair: { enabled: false },
  forms: { profileFormId: 'true', trueForm: { kind: 'profile' as const }, definedForms: [] },
  movement: [{ mode: 'walk' as const, feet: 30 as const }],
} satisfies Pick<MonsterFormValues, 'name' | 'lair' | 'forms' | 'movement' | 'movementAlternative'>

describe('unified name pilots', () => {
  it('acquires sunlight sensitivity from the shared family selection', () => {
    const id = familyAcquisitionItemId(
      {
        namespace: 'creature-trait',
        definitionId: 'light-sensitivity',
        familyId: 'light-sensitivity',
      },
      {
        presetId: 'sunlight-sensitivity',
      },
    )
    const draft = createDraftRowFromAcquisitionId(id, 'species-light')
    expect(draft).toMatchObject({
      kind: 'template',
      templateId: 'light-sensitivity',
      familyId: 'light-sensitivity',
      recognizedPresetId: 'sunlight-sensitivity',
    })
  })

  it('keeps monster trait editor preview and published stat-block headings aligned', () => {
    const preview = resolveMonsterTraitDraftFacing({ row: koboldSunlightRow, monster: monsterHost })
    const published = resolveTraitStatBlockRulesFacingForFormRow({
      row: koboldSunlightRow,
      monster: monsterHost,
    })
    expect(preview.status).toBe('ready')
    if (preview.status !== 'ready' || !published) return
    expect(preview.document.heading).toBe(published.heading)
    expect(preview.document.heading).toBe('Sunlight Sensitivity')
  })

  it('uses the same species facing resolver for sunlight sensitivity', () => {
    const speciesResolution = resolveSpeciesTraitDraftFacing({
      ...koboldSunlightRow,
      grants: [],
      overrideDisplay: false,
      available: true,
    } as never)
    expect(speciesResolution.status).toBe('ready')
    if (speciesResolution.status !== 'ready') return
    expect(speciesResolution.document.heading).toBe('Sunlight Sensitivity')
    expect(resolvedDisplayNameName(speciesResolution.document.identity)).toBe(
      'Sunlight Sensitivity',
    )
  })

  it('shifts legendary resistance heading when lair is enabled', () => {
    const lairOff = resolveMonsterTraitDraftFacing({
      row: {
        id: 'lr',
        kind: 'template',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 3 } },
      },
      monster: { ...monsterHost, name: 'Lich', lair: { enabled: false } },
    })
    const lairOn = resolveMonsterTraitDraftFacing({
      row: {
        id: 'lr',
        kind: 'template',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 4, inLair: 5 } },
      },
      monster: { ...monsterHost, name: 'Lich', lair: { enabled: true } },
    })
    expect(lairOff.status).toBe('ready')
    expect(lairOn.status).toBe('ready')
    if (lairOff.status !== 'ready' || lairOn.status !== 'ready') return
    expect(lairOff.document.heading).toBe('Legendary Resistance (3/Day)')
    expect(lairOn.document.heading).toBe('Legendary Resistance (4/Day, or 5/Day in Lair)')
  })

  it('resolves fire breath and generic breath from family acquisition', () => {
    const fire = createMonsterActionFromAcquisition({
      type: 'family',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: false,
      presetId: 'fire-breath',
    })
    expect(fire).toMatchObject({
      kind: 'save',
      familyId: 'breath-weapon',
      recognizedPresetId: 'fire-breath',
    })
    expect(resolvedDisplayNameName(resolveActionDisplayName({ action: fire }))).toBe('Fire Breath')

    const generic = createMonsterActionFromAcquisition({
      type: 'family',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: true,
    })
    expect(resolvedDisplayNameName(resolveActionDisplayName({ action: generic }))).toBe(
      'Breath Weapon',
    )
  })

  it('resolves equipped dagger display name without heading notation', () => {
    const dagger = { id: 'dagger', kind: 'weapon' as const, name: 'Dagger' }
    const identity = resolveActionDisplayName({
      action: { kind: 'weapon', equipmentEntryId: 'entry-1' },
      equipment: [{ entryId: 'entry-1', equipmentId: 'dagger', equipped: true, quantity: 1 }],
      equipmentCatalog: new Map([[dagger.id, dagger as never]]),
      equipmentCatalogStatus: 'ready',
    })
    expect(resolvedDisplayNameName(identity)).toBe('Dagger')
    expect(resolvedDisplayNameName(identity)).not.toMatch(/Recharge|\/Day/)
  })

  it('detaches bite to natural attack while preserving mechanics', () => {
    const bite = createMonsterActionFromAcquisition({
      type: 'family',
      definitionId: 'natural-weapon',
      familyId: 'natural-attack',
      generic: false,
      presetId: 'bite',
    })
    const detached = { ...bite }
    delete (detached as { recognizedPresetId?: string }).recognizedPresetId
    expect(resolvedDisplayNameName(resolveActionDisplayName({ action: bite }))).toBe('Bite')
    expect(resolvedDisplayNameName(resolveActionDisplayName({ action: detached }))).toBe(
      'Natural Attack',
    )
    expect(detached).toMatchObject({
      familyId: 'natural-attack',
      form: 'bite',
      damageType: 'piercing',
    })
  })
})
