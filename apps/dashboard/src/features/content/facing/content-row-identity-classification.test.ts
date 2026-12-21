import { CLASS_FEATURE_KIND_ENTRIES, MONSTER_ACTION_UNRESOLVED_REFERENCE } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { createClassFeatureRowTitleConfig } from '../classes/lib/class-feature-row-title'
import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../classes/lib/class-feature-form-labels'
import type { ContentFormCtx } from '../lib/forms/registry/content-form-registry'
import { resolveEmbeddedListDisplay } from '../lib/master-detail/embedded/resolve-embedded-list-display'
import { MONSTER_ACTION_ITEM_NOUN } from '../monsters/lib/master-detail/monster-master-detail-labels'
import type { MonsterFormValues } from '../monsters/lib/form/monster-form-values'
import { resolveMonsterTraitRowTitleConfig } from '../monsters/lib/traits/monster-trait-row-title'
import { createMonsterActionRowTitleConfig } from '../monsters/lib/actions/list/monster-action-row-title'
import {
  createSpeciesTraitRowTitleConfig,
  HERITAGE_OPTION_ROW_TITLE,
} from '../species/lib/species-trait-row-title'
import { TRAIT_MASTER_DETAIL_ITEM_NOUN } from '../species/lib/species-trait-form-labels'
import type { MonsterActionDraftRow } from '../monsters/lib/actions/draft/monster-action-presets'

const ctx = { equipmentCatalogStatus: 'ready' } as ContentFormCtx

function embedClassification(input: {
  rowTitle: Parameters<typeof resolveEmbeddedListDisplay>[0]['rowTitle']
  row: unknown
  rows?: readonly unknown[]
  itemNoun?: Parameters<typeof resolveEmbeddedListDisplay>[0]['itemNoun']
}) {
  const rows = input.rows ?? [input.row]
  const row =
    input.row != null && typeof input.row === 'object' && 'id' in input.row
      ? input.row
      : { id: 'row', ...(input.row as object) }
  const display = resolveEmbeddedListDisplay({
    rowTitle: input.rowTitle,
    mapCtx: {
      index: 0,
      row,
      field: { id: typeof row.id === 'string' ? row.id : 'row' },
      entityCatalogLayer: 'system',
      getRowIssueCount: () => 0,
    },
    rows,
    itemNoun: input.itemNoun ?? TRAIT_MASTER_DETAIL_ITEM_NOUN,
    lastAddedFieldId: null,
  })
  const facts = display.captionFacts
  return facts && 'classificationLabel' in facts ? facts.classificationLabel : undefined
}

describe('content row identity classification', () => {
  it('binds template traits from registry labels instead of Template kind', () => {
    const row = {
      id: 'mr',
      kind: 'template',
      templateId: 'magic-resistance',
    }
    expect(
      embedClassification({
        rowTitle: createSpeciesTraitRowTitleConfig(),
        row,
      }),
    ).toBe('Magic Resistance')
  })

  it('classifies monster presets, grants, custom actions, and primary spellcasting', () => {
    const bite = {
      id: 'bite',
      kind: 'natural-weapon',
      familyId: 'natural-attack',
      recognizedPresetId: 'bite',
    } satisfies MonsterActionDraftRow
    const breath = {
      id: 'breath',
      kind: 'save',
      familyId: 'breath-weapon',
      recognizedPresetId: 'fire-breath',
    } satisfies MonsterActionDraftRow
    const custom = { id: 'custom', kind: 'custom' } satisfies MonsterActionDraftRow
    const spellcasting = {
      id: 'spell',
      kind: 'spell',
      profile: 'primary',
      name: 'Spellcasting',
      spells: [],
    } satisfies MonsterActionDraftRow

    const values = { actions: [bite, breath, custom, spellcasting] } as MonsterFormValues
    const rowTitle = createMonsterActionRowTitleConfig({ section: 'actions', values, ctx })

    for (const [row, label] of [
      [bite, 'Natural weapon'],
      [breath, 'Breath Weapon'],
      [custom, 'Custom'],
      [spellcasting, 'Spellcasting'],
    ] as const) {
      expect(
        embedClassification({
          rowTitle,
          row,
          rows: values.actions!,
          itemNoun: MONSTER_ACTION_ITEM_NOUN,
        }),
      ).toBe(label)
    }
  })

  it('classifies constrict as Saving throw from flat preset identity', () => {
    const constrict = {
      id: 'constrict',
      kind: 'save',
      recognizedPresetId: 'constrict',
    } satisfies MonsterActionDraftRow
    const rowTitle = createMonsterActionRowTitleConfig({
      section: 'actions',
      values: { actions: [constrict] } as MonsterFormValues,
      ctx,
    })
    expect(
      embedClassification({
        rowTitle,
        row: constrict,
        itemNoun: MONSTER_ACTION_ITEM_NOUN,
      }),
    ).toBe('Saving throw')
  })

  it('classifies standalone cast-a-spell rows as spell entity, not Spellcasting', () => {
    const standalone = { id: 'cast', kind: 'spell', spells: [] } satisfies MonsterActionDraftRow
    const rowTitle = createMonsterActionRowTitleConfig({
      section: 'bonusActions',
      values: { bonusActions: [standalone] } as unknown as MonsterFormValues,
      ctx,
    })
    expect(
      embedClassification({
        rowTitle,
        row: standalone,
        rows: [standalone],
        itemNoun: MONSTER_ACTION_ITEM_NOUN,
      }),
    ).toBe('Spell')
  })

  it('classifies grant traits from grant vocabulary, not Grant kind', () => {
    const row = {
      id: 'poison-resistance',
      kind: 'grant',
      grantGroups: [
        { grants: [{ id: 'resistances-1', kind: 'resistances', damageTypes: ['poison'] }] },
      ],
    }
    expect(
      embedClassification({
        rowTitle: createSpeciesTraitRowTitleConfig(),
        row,
      }),
    ).toBe('Damage Resistance')
  })

  it('classifies monster kind:save traits as Saving throw', () => {
    const row = { id: 'stench', kind: 'save', name: 'Stench' }
    expect(
      embedClassification({
        rowTitle: resolveMonsterTraitRowTitleConfig('Otyugh'),
        row,
      }),
    ).toBe('Saving throw')
  })

  it('classifies sense grant traits as Sense category, not the sense name', () => {
    const row = {
      id: 'dv',
      kind: 'grant',
      grantGroups: [{ grants: [{ id: 'sense-1', kind: 'sense', type: 'darkvision', range: 60 }] }],
    }
    expect(
      embedClassification({
        rowTitle: createSpeciesTraitRowTitleConfig(),
        row,
      }),
    ).toBe('Sense')
    expect(
      embedClassification({
        rowTitle: HERITAGE_OPTION_ROW_TITLE,
        row,
      }),
    ).toBe('Sense')
  })

  it('classifies sense-* templates as Sense category, not the sense name', () => {
    const row = {
      id: 'darkvision',
      kind: 'template',
      templateId: 'sense-darkvision',
      config: { range: 120 },
    }
    expect(
      embedClassification({
        rowTitle: createSpeciesTraitRowTitleConfig(),
        row,
      }),
    ).toBe('Sense')
  })

  it('binds class-feature kind labels through content row identity', () => {
    const row = { id: 'asi', kind: 'asi', name: 'Ability Score Improvement', level: 4 }
    expect(
      embedClassification({
        rowTitle: createClassFeatureRowTitleConfig('Fighter'),
        row,
        itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
      }),
    ).toBe(CLASS_FEATURE_KIND_ENTRIES.asi.label)
  })

  it('omits weapon classification for unresolved and pending references', () => {
    const unresolved = {
      id: 'sword',
      kind: 'weapon',
      equipmentEntryId: 'missing-entry',
    } satisfies MonsterActionDraftRow
    const pending = {
      id: 'longsword',
      kind: 'weapon',
      equipmentEntryId: 'entry-1',
    } satisfies MonsterActionDraftRow
    const dagger = { id: 'dagger', kind: 'weapon' as const, name: 'Dagger' }
    const pendingCtx = { equipmentCatalogStatus: 'pending' } as ContentFormCtx

    const unresolvedTitle = createMonsterActionRowTitleConfig({
      section: 'actions',
      values: { actions: [unresolved], equipment: [] } as unknown as MonsterFormValues,
      ctx,
    })
    expect(
      embedClassification({
        rowTitle: unresolvedTitle,
        row: unresolved,
        itemNoun: MONSTER_ACTION_ITEM_NOUN,
      }),
    ).toBeUndefined()

    const pendingTitle = createMonsterActionRowTitleConfig({
      section: 'actions',
      values: {
        actions: [pending],
        equipment: [{ entryId: 'entry-1', equipmentId: 'srd:longsword' }],
      } as MonsterFormValues,
      ctx: pendingCtx,
    })
    expect(
      embedClassification({
        rowTitle: pendingTitle,
        row: pending,
        itemNoun: MONSTER_ACTION_ITEM_NOUN,
      }),
    ).toBeUndefined()

    const resolvedTitle = createMonsterActionRowTitleConfig({
      section: 'actions',
      values: {
        actions: [{ id: 'w', kind: 'weapon', equipmentEntryId: 'entry-1' }],
        equipment: [{ entryId: 'entry-1', equipmentId: dagger.id, equipped: true, quantity: 1 }],
      } as MonsterFormValues,
      ctx: {
        equipmentCatalogStatus: 'ready',
        equipmentCatalogById: new Map([[dagger.id, dagger as never]]),
      } as ContentFormCtx,
    })
    expect(
      embedClassification({
        rowTitle: resolvedTitle,
        row: { id: 'w', kind: 'weapon', equipmentEntryId: 'entry-1' },
        itemNoun: MONSTER_ACTION_ITEM_NOUN,
      }),
    ).toBe('Weapon')
    expect(
      resolveEmbeddedListDisplay({
        rowTitle: unresolvedTitle,
        mapCtx: {
          index: 0,
          row: unresolved,
          field: { id: unresolved.id },
          entityCatalogLayer: 'system',
          getRowIssueCount: () => 0,
        },
        rows: [unresolved],
        itemNoun: MONSTER_ACTION_ITEM_NOUN,
        lastAddedFieldId: null,
      }).title,
    ).toBe(MONSTER_ACTION_UNRESOLVED_REFERENCE)
  })

  it('omits classification for unresolved monster preset and template references', () => {
    const preset = { id: 'fly', definitionId: 'missing-definition' }
    const template = {
      id: 'bad',
      kind: 'template',
      templateId: 'missing-template',
    }
    const monsterTraits = resolveMonsterTraitRowTitleConfig('Beholder')
    expect(
      embedClassification({
        rowTitle: monsterTraits,
        row: preset,
      }),
    ).toBeUndefined()
    expect(
      embedClassification({
        rowTitle: monsterTraits,
        row: template,
      }),
    ).toBeUndefined()
  })

  it('omits classification for incomplete trait drafts without kind', () => {
    const monsterRow = { id: 'draft', name: '' }
    const speciesRow = { id: 'draft-species', name: '' }
    expect(
      embedClassification({
        rowTitle: resolveMonsterTraitRowTitleConfig('Goblin'),
        row: monsterRow,
      }),
    ).toBeUndefined()
    expect(
      embedClassification({
        rowTitle: createSpeciesTraitRowTitleConfig(),
        row: speciesRow,
      }),
    ).toBeUndefined()
    expect(
      embedClassification({
        rowTitle: HERITAGE_OPTION_ROW_TITLE,
        row: { ...speciesRow, id: 'heritage-draft' },
      }),
    ).toBeUndefined()
  })

  it('keeps Custom classification only when kind is custom', () => {
    const row = { id: 'custom-trait', kind: 'custom', name: '' }
    expect(
      embedClassification({
        rowTitle: resolveMonsterTraitRowTitleConfig('Goblin'),
        row,
      }),
    ).toBe('Custom')
  })

  it('keeps family classification when the recognized preset changes', () => {
    const renamed = {
      id: 'light',
      kind: 'template',
      templateId: 'light-sensitivity',
      familyId: 'light-sensitivity',
      recognizedPresetId: 'sunlight-weakness',
      nameOverride: 'Sunlight Weakness',
    }
    const cleared = {
      ...renamed,
      recognizedPresetId: undefined,
    }
    const rowTitle = createSpeciesTraitRowTitleConfig()

    const renamedDisplay = resolveEmbeddedListDisplay({
      rowTitle,
      mapCtx: {
        index: 0,
        row: renamed,
        field: { id: renamed.id },
        entityCatalogLayer: 'system',
        getRowIssueCount: () => 0,
      },
      rows: [renamed],
      itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN,
      lastAddedFieldId: null,
    })
    const clearedDisplay = resolveEmbeddedListDisplay({
      rowTitle,
      mapCtx: {
        index: 0,
        row: cleared,
        field: { id: cleared.id },
        entityCatalogLayer: 'system',
        getRowIssueCount: () => 0,
      },
      rows: [cleared],
      itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN,
      lastAddedFieldId: null,
    })

    expect(renamedDisplay.title).toBe('Sunlight Weakness')
    expect(renamedDisplay.captionFacts).toMatchObject({ classificationLabel: 'Light Sensitivity' })
    expect(clearedDisplay.captionFacts).toMatchObject({ classificationLabel: 'Light Sensitivity' })
  })
})
