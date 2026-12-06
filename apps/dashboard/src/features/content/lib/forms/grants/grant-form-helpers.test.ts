import { describe, expect, it } from 'vitest'
import { isOpaqueGrantRowId } from '@rpg/contracts'

import { makeSpell } from '@/test/fixtures/factories'
import {
  isContainer,
  resolveColumnsCollapseSequence,
  type FormItem,
  type RowConfig,
} from '@rpg/ui/form'

import {
  buildGrantUnlockLevelOptions,
  formatDamageTypeRowSummary,
  formatFeatChoiceRowSummary,
  formatGrantDefaultUnlockLabel,
  formatGrantRowPrimary,
  formatGrantRowSummary,
  formatLanguageRowSummary,
  formatResistanceRowSummary,
  formatSenseRowSummary,
  formatSpellRowSummary,
  grantItemFields,
  resolveGrantRowPresentation,
  GRANT_TYPE_MISSING_PRIMARY,
  type GrantRowHeaderContext,
} from './grant-form-fields'
import {
  buildGrantEquipmentReferencePresentationFromAuthoring,
  buildGrantSpellReferencePresentationFromAuthoring,
} from './grant-row-presentation.lib'
import {
  GRANT_ROW_TYPE_LABELS,
  GRANT_ROW_TYPES,
  GRANT_TYPES,
  GRANT_TYPE_LABELS,
} from './grant-form-schema'
import { buildGrantArrayAddMenu } from './grant-add-menu.lib'
function formItemKey(item: FormItem | RowConfig, index: number, namePrefix?: string): string {
  if ('name' in item && typeof item.name === 'string') {
    const leafType = 'type' in item && typeof item.type === 'string' ? item.type : undefined
    const key = leafType ? `${item.name}-${leafType}` : item.name
    return namePrefix ? `${namePrefix}.${key}` : key
  }

  if (!('kind' in item)) return String(index)

  switch (item.kind) {
    case 'group':
      return namePrefix ? `${namePrefix}.group-${index}` : `group-${index}`
    case 'columns':
      return namePrefix ? `${namePrefix}.columns-${index}` : `columns-${index}`
    case 'dependent':
      return namePrefix ? `${namePrefix}.dependent-${index}` : `dependent-${index}`
    case 'row':
      return namePrefix ? `${namePrefix}.row-${index}` : `row-${index}`
    case 'slot':
      return namePrefix ? `${namePrefix}.${item.name}` : item.name
    default:
      return String(index)
  }
}

function collectDuplicateSiblingKeys(
  items: Array<FormItem | RowConfig>,
  namePrefix?: string,
): string[] {
  const keys = items.map((item, index) => formItemKey(item, index, namePrefix))
  const seen = new Set<string>()
  const duplicates: string[] = []

  for (const key of keys) {
    if (seen.has(key)) duplicates.push(key)
    seen.add(key)
  }

  return duplicates
}

function walkDuplicateFormItemKeys(
  items: Array<FormItem | RowConfig>,
  namePrefix?: string,
  duplicates: string[] = [],
): string[] {
  duplicates.push(...collectDuplicateSiblingKeys(items, namePrefix))

  for (const item of items) {
    if (!isContainer(item) || item.kind === 'slot' || item.kind === 'array') continue
    if (item.kind === 'dependent') {
      walkDuplicateFormItemKeys(
        [item.controller, ...item.dependents.fields],
        namePrefix,
        duplicates,
      )
      continue
    }
    if (item.kind === 'columns') {
      walkDuplicateFormItemKeys(
        resolveColumnsCollapseSequence(item.columns, item.collapseOrder),
        namePrefix,
        duplicates,
      )
      continue
    }
    if (!('fields' in item) || !item.fields) continue
    walkDuplicateFormItemKeys(item.fields, namePrefix, duplicates)
  }

  return duplicates
}

describe('grantItemFields react keys', () => {
  it('uses unique sibling keys for co-located proficiency grant field stacks', () => {
    const fields = grantItemFields(GRANT_TYPES, GRANT_TYPE_LABELS, { options: {} })
    const prefix = 'features.1.grants.0'

    expect(walkDuplicateFormItemKeys(fields, prefix)).toEqual([])
  })

  it('wires parent-relative optionsResolve when inheriting unlock from feature level', () => {
    const fields = grantItemFields(
      GRANT_TYPES,
      GRANT_TYPE_LABELS,
      { options: {} },
      { inheritUnlockFromParentField: 'level' },
    )
    const unlockField = fields.find((field) => 'name' in field && field.name === 'unlockLevel')

    expect(unlockField).toMatchObject({
      optionsResolve: {
        dependsOn: ['../../level'],
      },
    })
  })
})

describe('buildGrantUnlockLevelOptions', () => {
  const levelOptions = [
    { value: '1', label: 'Level 1' },
    { value: '2', label: 'Level 2' },
    { value: '3', label: 'Level 3' },
    { value: '5', label: 'Level 5' },
    { value: '7', label: 'Level 7' },
  ]

  it('includes all campaign levels when no parent level is provided', () => {
    const options = buildGrantUnlockLevelOptions(levelOptions)
    expect(options.map((option) => option.value)).toEqual(['default', '1', '2', '3', '5', '7'])
    expect(options[0]?.label).toBe(formatGrantDefaultUnlockLabel())
  })

  it('excludes levels at or below the parent feature level', () => {
    const options = buildGrantUnlockLevelOptions(levelOptions, 3)
    expect(options.map((option) => option.value)).toEqual(['default', '5', '7'])
    expect(options[0]?.label).toBe(formatGrantDefaultUnlockLabel(3))
  })
})

describe('grant row type exports', () => {
  it('keeps consumer grant pickers unchanged while allowing equipment rows in the schema', () => {
    expect(GRANT_ROW_TYPES).toContain('equipment')
    expect(GRANT_ROW_TYPE_LABELS.equipment).toBe('Equipment')
  })

  it('spells replaces innateSpells in the grant types', () => {
    expect(GRANT_ROW_TYPES).toContain('spells')
    expect(GRANT_ROW_TYPES).not.toContain('innateSpells')
    expect(GRANT_ROW_TYPE_LABELS.spells).toBe('Spells')
  })

  it('exposes four atomic proficiency grant types instead of combined proficiencies', () => {
    expect(GRANT_TYPES).toContain('weaponProficiency')
    expect(GRANT_TYPES).toContain('toolProficiency')
    expect(GRANT_TYPES).toContain('skillProficiency')
    expect(GRANT_TYPES).toContain('armorTraining')
    expect(GRANT_TYPES).not.toContain('proficiencies')
    expect(GRANT_TYPE_LABELS.weaponProficiency).toBe('Weapon proficiency')
    expect(GRANT_TYPE_LABELS.armorTraining).toBe('Armor training')
  })
})

describe('grant row summaries', () => {
  it('formats damage, sense, language, and feat rows with shared sentence helpers', () => {
    expect(formatResistanceRowSummary(['poison'])).toBe(
      'Character gains Resistance to poison damage.',
    )
    expect(formatDamageTypeRowSummary(['fire', 'cold'])).toBe(
      'Character chooses from fire damage and cold damage.',
    )
    expect(formatSenseRowSummary('darkvision', 60)).toBe(
      'Character gains Darkvision with a range of 60 feet.',
    )
    expect(formatLanguageRowSummary('common')).toBe('Character knows Common.')
    expect(formatFeatChoiceRowSummary('general', 2)).toBe('Character chooses 2 general feats.')
    expect(formatFeatChoiceRowSummary('general', '')).toBe('Character chooses 1 general feat.')
    expect(formatFeatChoiceRowSummary('general', 0)).toBe('')
    expect(formatFeatChoiceRowSummary('not-a-category', '2')).toBe('')
  })

  it('formats spell grant summaries from availability and casting toggles', () => {
    expect(
      formatSpellRowSummary(
        {
          grantType: 'spells',
          spellAbility: 'cha',
          spellCastingEnabled: true,
          spellUseLimit: 'at-will',
          spellIds: ['dancing-lights'],
        },
        {
          rowLabels: GRANT_ROW_TYPE_LABELS,
          equipmentReferences: buildGrantEquipmentReferencePresentationFromAuthoring({
            status: 'ready',
            scope: { rulesetId: 'srd-cc-5.2.1', campaignId: 'campaign-1' },
            equipmentById: new Map(),
          }),
          spellReferences: buildGrantSpellReferencePresentationFromAuthoring({
            status: 'ready',
            spellsById: new Map([
              [
                'dancing-lights',
                makeSpell({ id: 'dancing-lights', name: 'Dancing Lights', level: 0 }),
              ],
            ]),
          }),
        },
      ),
    ).toBe('Character can cast Dancing Lights at will.')
  })
})

const grantRowHeaderContext = {
  rowLabels: GRANT_ROW_TYPE_LABELS,
  equipmentReferences: buildGrantEquipmentReferencePresentationFromAuthoring({
    status: 'ready',
    scope: { rulesetId: 'srd-cc-5.2.1', campaignId: 'campaign-1' },
    equipmentById: new Map(),
  }),
  spellReferences: buildGrantSpellReferencePresentationFromAuthoring({
    status: 'ready',
    spellsById: new Map(
      [
        makeSpell({ id: 'power-word-heal', name: 'Power Word Heal', level: 9 }),
        makeSpell({ id: 'power-word-kill', name: 'Power Word Kill', level: 9 }),
      ].map((spell) => [spell.id, spell]),
    ),
  }),
} satisfies GrantRowHeaderContext

describe('formatGrantRowSummary', () => {
  it('dispatches grant types to the matching row summary formatter', () => {
    expect(
      formatGrantRowSummary(
        { grantType: 'resistances', resistances: ['poison'] },
        grantRowHeaderContext,
      ),
    ).toBe('Character gains Resistance to poison damage.')
    expect(
      formatGrantRowSummary(
        { grantType: 'featChoice', featCategory: 'general', featChoose: 2 },
        grantRowHeaderContext,
      ),
    ).toBe('Character chooses 2 general feats.')
    expect(
      formatGrantRowSummary(
        {
          grantType: 'spells',
          spellAbility: 'cha',
          spellCastingEnabled: true,
          spellUseLimit: 'at-will',
          spellIds: ['power-word-heal'],
        },
        grantRowHeaderContext,
      ),
    ).toBe('Character can cast Power Word Heal at will.')
    expect(formatGrantRowSummary({ grantType: 'spells' }, grantRowHeaderContext)).toBe('')
    expect(formatGrantRowSummary({}, grantRowHeaderContext)).toBe('')
  })
})

describe('formatGrantRowPrimary', () => {
  it('returns grant type headings from presentation', () => {
    expect(
      formatGrantRowPrimary(
        {
          grantType: 'spells',
          spellIds: ['power-word-heal', 'power-word-kill'],
        },
        0,
        grantRowHeaderContext,
      ),
    ).toBe('Spells')
    expect(formatGrantRowPrimary({ grantType: 'movement' }, 0, grantRowHeaderContext)).toBe(
      'Movement',
    )
    expect(formatGrantRowPrimary({ grantType: 'languages' }, 0, grantRowHeaderContext)).toBe(
      'Language',
    )
  })

  it('shows a repair label when grantType is missing', () => {
    expect(formatGrantRowPrimary({}, 0, grantRowHeaderContext)).toBe(GRANT_TYPE_MISSING_PRIMARY)
    expect(formatGrantRowPrimary({ grantType: '' }, 0, grantRowHeaderContext)).toBe(
      GRANT_TYPE_MISSING_PRIMARY,
    )
  })
})

describe('resolveGrantRowPresentation integration', () => {
  it('separates heading, detail, and description for spells', () => {
    const presentation = resolveGrantRowPresentation(
      {
        grantType: 'spells',
        spellAbility: 'cha',
        spellCastingEnabled: true,
        spellUseLimit: 'at-will',
        spellIds: ['power-word-heal', 'power-word-kill'],
      },
      grantRowHeaderContext,
    )
    expect(presentation?.heading).toBe('Spells')
    expect(presentation?.detail).toBe('Power Word Heal, Power Word Kill')
    expect(presentation?.description).toContain('Power Word Heal')
    expect(presentation?.description).not.toContain('power-word-heal')
  })
})

describe('grant row ids', () => {
  it('assigns opaque ids for newly added grant rows', () => {
    const appendDefaults = buildGrantArrayAddMenu(['senses']).items[0]?.appendDefaults
    if (typeof appendDefaults !== 'function') {
      throw new Error('Grant add menu defaults must be a function.')
    }
    const added = appendDefaults()
    expect(typeof added?.id).toBe('string')
    expect(isOpaqueGrantRowId(String(added?.id))).toBe(true)
  })
})
