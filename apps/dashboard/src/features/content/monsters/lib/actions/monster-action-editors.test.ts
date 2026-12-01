import {
  formatResolutionTargetFromParts,
  getPresetFamily,
  NATURAL_ATTACK_PRESET_IDS,
} from '@rpg/contracts'
import {
  flattenSelectFieldOptions,
  resolveFieldConfigPrimaryName,
  type ArrayConfig,
  type FormItem,
  type GroupConfig,
  type JoinedPairFieldConfig,
  type SelectFieldConfig,
} from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import { AREA_GEOMETRY_FORM_NONE } from '../../../lib/forms/fields/area-geometry-form-fields'
import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'
import { pickEquipment, pickMonster } from '@/test/fixtures/pick'

import {
  createEquippedWeaponAcquisition,
  createMonsterActionFromAcquisition,
} from './acquisition/monster-action-acquisition'
import {
  monsterActionActiveKeys,
  actionMoveDropsTrigger,
  actionAfterSectionMove,
  monsterActionSectionMoveAllowed,
} from './monster-action-kind'
import { monsterActionDetailFields } from './detail-fields/monster-action-detail-fields'
import { attackOnHitFormFields } from '../../../lib/forms/mechanics/attack-on-hit-form-fields'
import type { MonsterActionDraftRow } from './monster-action-presets'
import { createMonsterRowId } from '../monster-row-id'
import {
  resolveFirstInvalidActionPath,
  resolveMonsterActionSelectionAfterRemoval,
} from './monster-action-selection'
import {
  MONSTER_SAVE_AREA_OCCUPANT_REQUIREMENTS_HINT,
  MONSTER_SAVE_TARGETING_LEGEND,
} from '../monster-form-labels'
import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import {
  collectMonsterFormAdvisories,
  FLYBY_MISSING_FLY_SPEED_MESSAGE,
  TUNNELER_MISSING_BURROW_SPEED_MESSAGE,
} from '../monster-form-advisories'
import { resolveMonsterCreateDefaultValues, type MonsterFormValues } from '../monster-form-values'
import { buildMonsterInput, monsterToFormValues } from '../monster-form-values'
import type { FieldErrors } from 'react-hook-form'

describe('monster action acquisition', () => {
  it('stamps a natural attack with its preset and form', () => {
    const action = createMonsterActionFromAcquisition({
      type: 'family',
      familyId: 'natural-attack',
      generic: false,
      presetId: 'claw',
    })
    expect(action).toMatchObject({
      kind: 'natural-weapon',
      familyId: 'natural-attack',
      recognizedPresetId: 'claw',
      form: 'claw',
      damageType: 'slashing',
      mode: 'melee',
      reach: 5,
      damage: { dice: { count: 1, faces: 6 } },
    })
    expect(createMonsterRowId()).not.toBe(createMonsterRowId())
  })

  it('seeds every attack-roll preset without properties or a limit', () => {
    const family = getPresetFamily('monster-action', 'natural-weapon', 'natural-attack')
    for (const presetId of NATURAL_ATTACK_PRESET_IDS) {
      const presetRow = family?.presets.find((row) => row.id === presetId)
      expect(presetRow).toBeDefined()
      const action = createMonsterActionFromAcquisition({
        type: 'family',
        familyId: 'natural-attack',
        generic: false,
        presetId,
      })
      expect(action).toMatchObject({
        kind: 'natural-weapon',
        familyId: 'natural-attack',
        recognizedPresetId: presetId,
        form: presetRow?.publishConfig.form,
        damageType: presetRow?.publishConfig.damageType,
        mode: presetRow?.publishConfig.mode,
        reach: 5,
        damage: { dice: { count: 1, faces: 6 } },
      })
      expect(action).not.toHaveProperty('properties')
      expect(action).not.toHaveProperty('limitedUse')
    }
  })

  it('links a new equipped weapon and its action in one result', () => {
    const { entry, action } = createEquippedWeaponAcquisition('srd-cc-5.2.1:greatsword')
    expect(entry.equipped).toBe(true)
    expect(entry.quantity).toBe(1)
    expect(action).toMatchObject({ kind: 'weapon', equipmentEntryId: entry.entryId })
    expect(action.id).not.toBe(entry.entryId)
  })

  it('creates the remaining kinds without extra rows', () => {
    const attack = createMonsterActionFromAcquisition({ type: 'create', kind: 'attack' })
    expect(attack).toMatchObject({
      kind: 'attack',
      damage: { dice: { count: 1, faces: 6 } },
    })
    expect(attack).not.toHaveProperty('reach')
    expect(attack).not.toHaveProperty('damageType')
    expect(
      createMonsterActionFromAcquisition({
        type: 'create',
        kind: 'spell',
        spellAcquisition: 'standalone',
      }),
    ).toMatchObject({
      kind: 'spell',
      spells: [],
    })
    expect(createMonsterActionFromAcquisition({ type: 'create', kind: 'special' }).kind).toBe(
      'special',
    )
    expect(createMonsterActionFromAcquisition({ type: 'create', kind: 'save' })).toMatchObject({
      kind: 'save',
      resolution: {
        selectionMode: 'targets',
        method: { kind: 'saving-throw' },
        effects: [],
        outcomes: [
          { result: 'failed-save', effects: [] },
          { result: 'successful-save', effects: [] },
        ],
        target: expect.objectContaining({
          count: 1,
          kind: 'creature',
          proximity: { kind: 'distance', distance: { value: 5, unit: 'ft' } },
        }),
      },
    })
    const customNatural = createMonsterActionFromAcquisition({
      type: 'family',
      familyId: 'natural-attack',
      generic: true,
    })
    expect(customNatural).toMatchObject({
      kind: 'natural-weapon',
      familyId: 'natural-attack',
      mode: 'melee',
      reach: 5,
      damage: { dice: { count: 1, faces: 6 } },
      damageType: 'bludgeoning',
    })
    expect(customNatural).not.toHaveProperty('recognizedPresetId')
    if (customNatural.kind === 'natural-weapon') {
      expect(customNatural.form).toBeUndefined()
    }
    expect(
      createMonsterActionFromAcquisition({
        type: 'family',
        familyId: 'breath-weapon',
        generic: false,
        presetId: 'fire-breath',
      }),
    ).toMatchObject({
      kind: 'save',
      familyId: 'breath-weapon',
      recognizedPresetId: 'fire-breath',
      dcSource: { kind: 'ability', ability: 'con', proficient: true },
      limitedUse: { kind: 'recharge', minRoll: 5 },
    })
    expect(
      createMonsterActionFromAcquisition({
        type: 'family',
        familyId: 'breath-weapon',
        generic: false,
        presetId: 'fire-breath',
      }).name,
    ).toBeUndefined()
    expect(
      createMonsterActionFromAcquisition({ type: 'preset', presetId: 'multiattack' }),
    ).toMatchObject({ kind: 'multiattack', steps: [] })
    expect(
      createMonsterActionFromAcquisition({ type: 'weapon-entry', entryId: 'greatsword' }),
    ).toMatchObject({ kind: 'weapon', equipmentEntryId: 'greatsword' })
  })
})

const detailCtx = {
  damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
} as ContentFormCtx

function walkFormItems(items: readonly FormItem[], visit: (item: FormItem) => void): void {
  for (const item of items) {
    visit(item)
    if ('kind' in item && item.kind === 'dependent') {
      walkFormItems([item.controller as FormItem], visit)
      walkFormItems(item.dependents.fields, visit)
      continue
    }
    if ('fields' in item && Array.isArray(item.fields)) {
      walkFormItems(item.fields as FormItem[], visit)
    }
    if ('kind' in item && item.kind === 'row' && item.fields) {
      walkFormItems(item.fields as FormItem[], visit)
    }
  }
}

function findSelectField(items: readonly FormItem[], name: string): SelectFieldConfig | undefined {
  let found: SelectFieldConfig | undefined
  walkFormItems(items, (item) => {
    if (!found && 'type' in item && item.type === 'select' && item.name === name) {
      found = item
    }
  })
  return found
}

function findGroupByHeading(items: readonly FormItem[], label: string): GroupConfig | undefined {
  let found: GroupConfig | undefined
  walkFormItems(items, (item) => {
    if (
      !found &&
      'kind' in item &&
      item.kind === 'group' &&
      (item.heading?.label === label || item.heading?.label === label)
    ) {
      found = item
    }
  })
  return found
}

function findArrayField(items: readonly FormItem[], name: string): ArrayConfig | undefined {
  let found: ArrayConfig | undefined
  walkFormItems(items, (item) => {
    if (!found && 'kind' in item && item.kind === 'array' && item.name === name) {
      found = item
    }
  })
  return found
}

function collectFieldNames(items: readonly FormItem[]): string[] {
  const names: string[] = []
  for (const item of items) {
    if ('kind' in item && item.kind === 'display' && 'id' in item && typeof item.id === 'string') {
      names.push(item.id)
    }
    if ('name' in item && typeof item.name === 'string') names.push(item.name)
    if ('kind' in item && item.kind === 'dependent') {
      names.push(...collectFieldNames([item.controller as FormItem]))
      names.push(...collectFieldNames(item.dependents.fields))
      continue
    }
    if ('fields' in item && Array.isArray(item.fields)) {
      names.push(...collectFieldNames(item.fields as FormItem[]))
    }
    if ('start' in item && item.start && typeof item.start === 'object' && 'name' in item.start) {
      if (typeof item.start.name === 'string') names.push(item.start.name)
    }
  }
  return names
}

function detailFields(
  action: MonsterActionDraftRow,
  section: 'actions' | 'bonusActions' | 'reactions' = 'actions',
) {
  return collectFieldNames(
    monsterActionDetailFields({
      ctx: detailCtx,
      action,
      section,
      namePrefix: `${section}.0`,
      equipmentOptions: [],
      sharedCastingOptions: [],
    }),
  )
}

function descriptionFieldConfig(action: MonsterActionDraftRow): FormItem | undefined {
  return monsterActionDetailFields({
    ctx: detailCtx,
    action,
    section: 'actions',
    namePrefix: 'actions.0',
    equipmentOptions: [],
    sharedCastingOptions: [],
  }).find((item) => 'name' in item && item.name === 'description')
}

describe('monster action detail fields', () => {
  it('adds an on-hit effect from Damage, Condition, or Note and starts damage at 1d6', () => {
    const onHit = attackOnHitFormFields(detailCtx)
    expect(onHit.kind).toBe('array')
    if (onHit.kind !== 'array') return
    expect(onHit.item).toMatchObject({ collapsible: true })
    expect(onHit).toMatchObject({
      addAction: {
        label: 'Add effect',
        menu: {
          enableSearch: false,
          items: [
            {
              id: 'damage',
              label: 'Damage',
              appendDefaults: { kind: 'damage', roll: { dice: { count: 1, faces: 6 } } },
            },
            { id: 'condition', label: 'Condition', appendDefaults: { kind: 'condition' } },
            { id: 'note', label: 'Note', appendDefaults: { kind: 'note' } },
          ],
        },
      },
    })
    expect(
      onHit.fields.find(
        (field) => !('kind' in field) && resolveFieldConfigPrimaryName(field) === 'kind',
      ),
    ).toBeUndefined()
    expect(onHit).not.toHaveProperty('density')
  })

  it('shows only the natural-weapon editors and keeps attack editors', () => {
    const natural = detailFields({
      id: 'bite',
      kind: 'natural-weapon',
      name: 'Bite',
      mode: 'melee',
      damageType: 'piercing',
    })
    expect(natural).toEqual(
      expect.arrayContaining(['description', 'damage', 'damageType', 'onHit.effects']),
    )
    expect(natural).toContain('limitedUse')
    for (const hidden of ['mode', 'properties', 'reach', 'limitedUse.kind', 'moveSection']) {
      expect(natural).not.toContain(hidden)
    }

    const reaction = detailFields(
      { id: 'gaze', kind: 'special', name: 'Gaze', description: '<p>Looks.</p>' },
      'reactions',
    )
    expect(reaction.indexOf('description')).toBeLessThan(reaction.indexOf('trigger.text'))
    expect(reaction).toContain('trigger.text')

    const parry = detailFields(
      { id: 'parry', kind: 'parry', name: 'Parry', acBonus: 2 },
      'reactions',
    )
    expect(parry[0]).toBe('monster-row-advisories-reactions-0')
    expect(parry).toContain('acBonus')
    expect(parry).toContain('followUpActionId')
    expect(parry).not.toContain('trigger.text')
    expect(parry).not.toContain('description')

    const attack = detailFields({
      id: 'slash',
      kind: 'attack',
      name: 'Slash',
    } as MonsterActionDraftRow)
    expect(attack).toEqual(
      expect.arrayContaining(['modes', 'reach', 'limitedUse', 'damageType', 'damage']),
    )
    const attackItems = monsterActionDetailFields({
      ctx: detailCtx,
      action: { id: 'slash', kind: 'attack', name: 'Slash' } as MonsterActionDraftRow,
      section: 'actions',
      namePrefix: 'actions.0',
      equipmentOptions: [],
      sharedCastingOptions: [],
    })
    const attackDamage = attackItems.find(
      (item) => 'kind' in item && item.kind === 'group' && item.heading?.label === 'Damage',
    )
    expect(attackDamage).toMatchObject({ heading: { label: 'Damage' } })
    expect(
      attackItems.find(
        (item) => 'kind' in item && item.kind === 'array' && item.name === 'onHit.effects',
      ),
    ).toMatchObject({ separator: 'subtle' })
    const damageRow =
      attackDamage && 'fields' in attackDamage
        ? attackDamage.fields.find((field) => 'kind' in field && field.kind === 'row')
        : undefined
    const damageType =
      damageRow && 'fields' in damageRow
        ? damageRow.fields.find((field) => 'name' in field && field.name === 'damageType')
        : undefined
    const damageRoll =
      damageRow && 'fields' in damageRow
        ? damageRow.fields.find((field) => !('kind' in field) && field.type === 'rollValue')
        : undefined
    expect(damageRoll).toMatchObject({ name: 'damage', label: 'Damage roll', required: true })
    expect(damageType).toMatchObject({ name: 'damageType', label: 'Type', required: true })
    expect(
      damageType && 'options' in damageType
        ? damageType.options?.map((option) => ('value' in option ? option.value : option))
        : [],
    ).not.toEqual(['bludgeoning', 'piercing', 'slashing'])
    const naturalItems = monsterActionDetailFields({
      ctx: detailCtx,
      action: { id: 'bite', kind: 'natural-weapon', name: 'Bite', mode: 'melee' },
      section: 'actions',
      namePrefix: 'actions.0',
      equipmentOptions: [],
      sharedCastingOptions: [],
    })
    const naturalDamage = naturalItems.find(
      (item) => 'kind' in item && item.kind === 'group' && item.heading?.label === 'Damage',
    )
    expect(naturalDamage).toMatchObject({ heading: { label: 'Damage' } })
    const naturalRow =
      naturalDamage && 'fields' in naturalDamage
        ? naturalDamage.fields.find((field) => 'kind' in field && field.kind === 'row')
        : undefined
    const naturalType =
      naturalRow && 'fields' in naturalRow
        ? naturalRow.fields.find((field) => 'name' in field && field.name === 'damageType')
        : undefined
    const naturalRoll =
      naturalRow && 'fields' in naturalRow
        ? naturalRow.fields.find((field) => !('kind' in field) && field.type === 'rollValue')
        : undefined
    expect(naturalType).toMatchObject({
      label: 'Type',
      presentation: { change: { label: 'Change' } },
    })
    expect(naturalRoll).toMatchObject({
      label: 'Damage roll',
      hint: { text: 'Ability modifiers are applied automatically.' },
    })
    expect(
      naturalType && 'options' in naturalType
        ? naturalType.options?.some(
            (option) => ('value' in option ? option.value : option) === 'fire',
          )
        : false,
    ).toBe(true)
    expect(attack).not.toContain('moveSection')
    expect(natural[0]).toBe('monster-row-advisories-actions-0')
    expect(natural.indexOf('onHit.effects')).toBeLessThan(natural.indexOf('limitedUse'))
    expect(natural.indexOf('limitedUse')).toBeLessThan(natural.lastIndexOf('description'))
    expect(natural.at(-1)).toBe('description')
    expect(attack[0]).toBe('monster-row-advisories-actions-0')
    expect(attack.indexOf('onHit.effects')).toBeLessThan(attack.indexOf('limitedUse'))
    const attackBonusSection = attackItems.find(
      (item) => 'kind' in item && item.kind === 'group' && item.heading?.label === 'Attack bonus',
    )
    expect(attackBonusSection).toMatchObject({
      headingScale: 'subsection',
      separator: 'subtle',
    })
    const attackBonus =
      attackBonusSection && 'fields' in attackBonusSection
        ? attackBonusSection.fields[0]
        : undefined
    expect(
      attackBonus && 'controller' in attackBonus ? attackBonus.controller : null,
    ).toMatchObject({
      type: 'segmentedControl',
      required: true,
      fullWidth: true,
      labelVisibility: 'srOnly',
    })
    const attackBonusDependents =
      attackBonus && 'dependents' in attackBonus ? attackBonus.dependents.fields : []
    expect(
      attackBonusDependents.find(
        (field) => 'name' in field && field.name === 'bonusSource.ability',
      ),
    ).toMatchObject({ kind: 'slot' })
    const advanced = attackBonusDependents.find(
      (field) =>
        'kind' in field && field.kind === 'group' && field.heading?.label === 'Advanced options',
    )
    const proficiency =
      advanced && 'fields' in advanced
        ? advanced.fields.find(
            (field) => 'name' in field && field.name === 'bonusSource.proficient',
          )
        : undefined
    expect(proficiency).toMatchObject({
      label: 'Include proficiency bonus',
      defaultValue: true,
    })
    expect(proficiency).not.toHaveProperty('required', true)
    expect(attackItems.find((item) => 'name' in item && item.name === 'modes')).toMatchObject({
      required: true,
    })
    const distanceGroup = attackItems.find(
      (item) => 'kind' in item && item.kind === 'group' && item.heading?.label === 'Distance',
    )
    if (!distanceGroup || !('fields' in distanceGroup)) {
      throw new Error('expected Distance group')
    }
    expect(distanceGroup).toMatchObject({
      visibility: { dependsOn: ['modes'] },
      separator: 'subtle',
    })
    const distanceRows = distanceGroup.fields.filter(
      (field) => 'kind' in field && field.kind === 'row',
    )
    expect(distanceRows.length).toBeGreaterThanOrEqual(3)
    const dualRow = distanceRows.find(
      (row) =>
        'visibility' in row &&
        row.visibility?.dependsOn?.includes('modes') &&
        'fields' in row &&
        row.fields?.length === 2,
    )
    if (!dualRow || !('fields' in dualRow)) {
      throw new Error('expected dual-mode distance row')
    }
    const reachField = dualRow.fields.find(
      (field) => 'type' in field && field.type === 'joinedPair' && field.label === 'Melee reach',
    )
    expect(reachField).toMatchObject({
      start: { name: 'reach', placeholder: '5' },
      visibility: { dependsOn: ['modes'] },
      width: '1/3',
    })
    expect(reachField).not.toHaveProperty('required', true)
    const rangeClusterSlot = dualRow.fields.find(
      (field) => 'kind' in field && field.kind === 'slot' && field.name === 'attackRangeCluster',
    )
    expect(rangeClusterSlot).toMatchObject({ width: '2/3' })
    expect(attack.indexOf('modes')).toBeLessThan(attack.indexOf('bonusSource.kind'))
    expect(attack.indexOf('bonusSource.kind')).toBeLessThan(attack.indexOf('reach'))
    expect(attack.indexOf('reach')).toBeLessThan(attack.indexOf('range.normal'))
    expect(attack.indexOf('range.normal')).toBeLessThan(attack.indexOf('damageType'))
    expect(attack.indexOf('limitedUse')).toBeLessThan(attack.lastIndexOf('description'))
    expect(attack.at(-1)).toBe('description')

    const weapon = detailFields({ id: 'sword', kind: 'weapon', equipmentEntryId: 'sword' })
    expect(weapon).toContain('equipmentEntryId')
    expect(weapon).not.toContain('limitedUse')
    expect(weapon).not.toContain('limitedUse.kind')
    expect(weapon).not.toContain('name')
    expect(weapon).not.toContain('moveSection')
    expect(weapon.indexOf('monster-row-advisories-actions-0')).toBe(
      weapon.indexOf('equipmentEntryId') + 1,
    )
    expect(weapon.indexOf('formAvailability')).toBe(
      weapon.indexOf('monster-row-advisories-actions-0') + 1,
    )
    expect(weapon.indexOf('damage')).toBe(weapon.indexOf('formAvailability') + 1)
    expect(weapon.indexOf('onHit.effects')).toBeLessThan(weapon.indexOf('description'))
    expect(weapon.at(-1)).toBe('description')
    const spellNames = detailFields({ id: 'cast', kind: 'spell' })
    expect(spellNames).not.toContain('attackPreview')
    expect(spellNames[0]).toBe('monster-row-advisories-actions-0')

    const spell = detailFields({ id: 'cast', kind: 'spell', name: 'Spellcasting', spells: [] })
    expect(spell).not.toContain('name')
    expect(spell.indexOf('castingAbility')).toBeLessThan(spell.indexOf('spells'))
    expect(spell.indexOf('spells')).toBeLessThan(spell.indexOf('omittedComponents'))
    expect(spell.indexOf('omittedComponents')).toBeLessThan(spell.lastIndexOf('limitedUse.kind'))
    expect(spell.lastIndexOf('limitedUse.kind')).toBeLessThan(spell.indexOf('description'))
    expect(spell.at(-1)).toBe('description')
    expect(spell).not.toContain('trigger.text')
    expect(spell.filter((name) => name === 'limitedUse.kind')).toHaveLength(1)

    const reactionSpell = detailFields(
      { id: 'shield', kind: 'spell', name: 'Protective Magic', spells: [] },
      'reactions',
    )
    expect(reactionSpell.indexOf('trigger.text')).toBeLessThan(
      reactionSpell.indexOf('castingAbility'),
    )
    expect(reactionSpell.indexOf('castingAbility')).toBeLessThan(reactionSpell.indexOf('spells'))
    expect(reactionSpell.lastIndexOf('limitedUse.kind')).toBeLessThan(
      reactionSpell.indexOf('description'),
    )
    expect(reactionSpell.at(-1)).toBe('description')

    const multiattack = detailFields({
      id: 'multi',
      kind: 'multiattack',
      steps: [],
    })
    expect(multiattack[0]).toBe('monster-row-advisories-actions-0')
    expect(multiattack.indexOf('steps')).toBeLessThan(multiattack.indexOf('description'))
    expect(multiattack.at(-1)).toBe('description')
    expect(multiattack).not.toContain('trigger.text')

    const special = detailFields({ id: 'parry', kind: 'special', name: 'Parry' })
    expect(special[0]).toBe('monster-row-advisories-actions-0')
    expect(special[1]).toBe('formAvailability')
    expect(special[2]).toBe('description')
    expect(special.indexOf('description')).toBeLessThan(special.indexOf('savingThrow.ability'))
    expect(special.indexOf('savingThrow.ability')).toBeLessThan(special.indexOf('limitedUse.kind'))
  })

  it('uses optional disclosure for preset action descriptions and required richtext for custom', () => {
    expect(
      descriptionFieldConfig({
        id: 'slash',
        kind: 'attack',
        name: 'Slash',
      } as MonsterActionDraftRow),
    ).toMatchObject({
      type: 'richtext',
      optionalDisclosure: { intent: 'add', actionSubject: 'details' },
    })
    expect(descriptionFieldConfig({ id: 'parry', kind: 'special', name: 'Parry' })).toMatchObject({
      type: 'richtext',
      label: 'Rules text',
    })
    expect(
      descriptionFieldConfig({ id: 'parry', kind: 'special', name: 'Parry' }),
    ).not.toHaveProperty('required')
    expect(
      descriptionFieldConfig({ id: 'parry', kind: 'special', name: 'Parry' }),
    ).not.toHaveProperty('optionalDisclosure')
  })

  it('marks save ability and dc source as required on save actions', () => {
    const items = monsterActionDetailFields({
      ctx: detailCtx,
      action: {
        id: 'breath',
        kind: 'save',
        name: 'Fire Breath',
        familyId: 'breath-weapon',
        recognizedPresetId: 'fire-breath',
      },
      section: 'actions',
      equipmentOptions: [],
      sharedCastingOptions: [],
      namePrefix: 'actions.0',
    })
    expect(findSelectField(items, 'resolution.method.ability')).toMatchObject({ required: true })
    let dcSourceController: SelectFieldConfig | undefined
    walkFormItems(items, (item) => {
      if (
        !dcSourceController &&
        'kind' in item &&
        item.kind === 'dependent' &&
        'controller' in item &&
        'name' in item.controller &&
        item.controller.name === 'dcSource.kind'
      ) {
        dcSourceController = item.controller as SelectFieldConfig
      }
    })
    expect(dcSourceController).toMatchObject({ required: true })
    expect(findSelectField(items, 'dcSource.ability')).toMatchObject({
      required: true,
      width: 'full',
    })
    let proficiencySwitch: FormItem | undefined
    walkFormItems(items, (item) => {
      if (
        !proficiencySwitch &&
        'type' in item &&
        item.type === 'switch' &&
        item.name === 'dcSource.proficient'
      ) {
        proficiencySwitch = item
      }
    })
    expect(proficiencySwitch).toMatchObject({
      label: 'Include proficiency bonus',
      labelPosition: 'inline',
      width: 'full',
    })
  })

  it('orders save subsection fields before supplemental prose and omits global turn limit', () => {
    const names = detailFields({
      id: 'breath',
      kind: 'save',
      name: 'Fire Breath',
      familyId: 'breath-weapon',
      recognizedPresetId: 'fire-breath',
    })
    const failedEffectsPath = names.find((name) => name.includes('resolution.outcomes.0.effects'))
    expect(names[0]).toBe('monster-row-advisories-actions-0')
    expect(names.indexOf('resolution.method.ability')).toBeLessThan(
      names.indexOf('resolution.selectionMode'),
    )
    expect(failedEffectsPath).toBeDefined()
    expect(names.indexOf(failedEffectsPath!)).toBeGreaterThan(
      names.indexOf('resolution.selectionMode'),
    )
    expect(names.indexOf('_saveSharedOutcomeAdd')).toBeLessThan(names.indexOf('_turnLimit'))
    expect(names).not.toContain('_saveSuccessAmount')
    expect(names).not.toContain('onceUntilNextTurn')
    expect(names.at(-1)).toBe('description')
    expect(names).not.toContain('limitedUse.kind')
    const constrict = detailFields({
      id: 'squeeze',
      kind: 'save',
      name: 'Constrict',
      recognizedPresetId: 'constrict',
    })
    expect(constrict).not.toContain('limitedUse')
    expect(constrict).not.toContain('limitedUse.kind')
  })

  it('configures monster save area targeting without an explicit None shape', () => {
    const items = monsterActionDetailFields({
      ctx: detailCtx,
      action: {
        id: 'breath',
        kind: 'save',
        name: 'Fire Breath',
        familyId: 'breath-weapon',
        recognizedPresetId: 'fire-breath',
      },
      section: 'actions',
      equipmentOptions: [],
      sharedCastingOptions: [],
      namePrefix: 'actions.0',
    })
    let selectionModeControl: FormItem | undefined
    walkFormItems(items, (item) => {
      if (
        !selectionModeControl &&
        'type' in item &&
        item.type === 'segmentedControl' &&
        item.name === 'resolution.selectionMode'
      ) {
        selectionModeControl = item
      }
    })
    expect(selectionModeControl).toMatchObject({
      type: 'segmentedControl',
      fullWidth: true,
      width: 'full',
      labelVisibility: 'srOnly',
    })
    let targetSentence: FormItem | undefined
    walkFormItems(items, (item) => {
      if (
        !targetSentence &&
        'type' in item &&
        item.type === 'inlineSentence' &&
        item.name === '_resolution_target_sentence'
      ) {
        targetSentence = item
      }
    })
    expect(targetSentence).toMatchObject({
      labelVisibility: 'srOnly',
    })
    const kindSegment = (
      targetSentence as { segments: { name?: string; options?: { label: string }[] }[] }
    ).segments.find((segment) => segment.name === 'resolution.target.kind')
    expect(kindSegment?.options?.find((option) => option.label === 'creature')).toBeDefined()
    const countSegment = (
      targetSentence as { segments: { name?: string; options?: { label: string }[] }[] }
    ).segments.find((segment) => segment.name === 'resolution.target.count')
    expect(countSegment?.options?.find((option) => option.label === 'one')).toBeDefined()
    expect(findSelectField(items, 'resolution.target.proximity.kind')).toBeUndefined()
    const shape = findSelectField(items, 'resolution.areaOfEffect.shape')
    expect(
      flattenSelectFieldOptions(shape?.options ?? []).some(
        (option) => option.value === AREA_GEOMETRY_FORM_NONE,
      ),
    ).toBe(false)
    expect(shape?.required).toBe(true)
    expect(shape?.placeholder).toBe('Choose a shape…')
    const occupants = findArrayField(items, 'resolution.occupantRequirements')
    expect(occupants?.heading?.hint).toBe(MONSTER_SAVE_AREA_OCCUPANT_REQUIREMENTS_HINT)
    expect(occupants?.visibility?.dependsOn).toEqual(['resolution.selectionMode'])
    expect(occupants?.fieldChrome).toEqual({ variant: 'panel', emphasis: 'faint' })
    const targetRequirements = findArrayField(items, 'resolution.target.requirements')
    expect(targetRequirements?.fieldChrome).toEqual({ variant: 'panel', emphasis: 'faint' })
    const targetingGroup = findGroupByHeading(items, MONSTER_SAVE_TARGETING_LEGEND)
    expect(targetingGroup?.fieldChrome).toEqual({ variant: 'panel', elevation: 'canvas' })
    expect(targetingGroup?.chrome).toBeUndefined()
  })

  it('keeps constrict reach proximity in preset data and stat-block copy', () => {
    const constrict = createMonsterActionFromAcquisition({
      type: 'preset',
      presetId: 'constrict',
    })
    expect(constrict).toMatchObject({
      kind: 'save',
      resolution: {
        selectionMode: 'targets',
        target: {
          proximity: { kind: 'reach', distance: { value: 5, unit: 'ft' } },
        },
      },
    })
    if (constrict.kind !== 'save' || !constrict.resolution?.target) throw new Error('expected save')
    expect(formatResolutionTargetFromParts(constrict.resolution.target)).toBe(
      'One creature within 5 feet',
    )
  })
})

describe('monster action section moves', () => {
  it('confirms dropping a trigger when leaving reactions and keeps ids', () => {
    const action = {
      id: 'parry',
      kind: 'special' as const,
      name: 'Parry',
      trigger: { text: 'When hit' },
    }
    expect(actionMoveDropsTrigger(action, 'reactions', 'actions')).toBe(true)
    expect(actionAfterSectionMove(action, 'actions')).toEqual({
      id: 'parry',
      kind: 'special',
      name: 'Parry',
    })
    expect(action.id).toBe('parry')
    const profile = { id: 'spellcasting', kind: 'spell', profile: 'primary' }
    expect(monsterActionSectionMoveAllowed(profile, 'actions', 'bonusActions')).toBe(false)
    expect(monsterActionSectionMoveAllowed(profile, 'actions', 'reactions')).toBe(false)
    expect(monsterActionSectionMoveAllowed({ kind: 'spell' }, 'bonusActions', 'actions')).toBe(true)
  })

  it('derives active keys from the draft schema', () => {
    expect(monsterActionActiveKeys('weapon', 'actions')).toContain('equipmentEntryId')
    expect(monsterActionActiveKeys('weapon', 'actions')).not.toContain('trigger')
    expect(monsterActionActiveKeys('weapon', 'reactions')).toEqual([])
    expect(monsterActionActiveKeys('special', 'reactions')).toContain('trigger')
    expect(monsterActionActiveKeys('leap', 'bonusActions')).toContain('distanceFeet')
    expect(monsterActionActiveKeys('leap', 'actions')).toEqual([])
    expect(monsterActionActiveKeys('teleport', 'actions')).toContain('distanceFeet')
    expect(monsterActionActiveKeys('teleport', 'bonusActions')).toContain('distanceFeet')
    expect(monsterActionSectionMoveAllowed({ kind: 'leap' }, 'bonusActions', 'actions')).toBe(false)
    expect(monsterActionSectionMoveAllowed({ kind: 'teleport' }, 'bonusActions', 'actions')).toBe(
      true,
    )
    expect(monsterActionSectionMoveAllowed({ kind: 'teleport' }, 'bonusActions', 'reactions')).toBe(
      false,
    )
    const leap = detailFields(
      { id: 'leap', kind: 'leap', name: 'Leap', distanceFeet: 30, movementFeet: 10 },
      'bonusActions',
    )
    expect(leap).toContain('distanceFeet')
    expect(leap).toContain('movementFeet')
    expect(leap).toContain('limitedUse.kind')
    expect(leap).not.toContain('description')
    const leapFields = monsterActionDetailFields({
      ctx: detailCtx,
      action: { id: 'leap', kind: 'leap', name: 'Leap', distanceFeet: 30, movementFeet: 10 },
      section: 'bonusActions',
      namePrefix: 'bonusActions.0',
      equipmentOptions: [],
      sharedCastingOptions: [],
    })
    const leapDistances = leapFields.filter(
      (field): field is JoinedPairFieldConfig => 'type' in field && field.type === 'joinedPair',
    )
    expect(
      leapDistances.map((field) =>
        field.start.kind === 'select' && 'name' in field.start ? field.start.name : undefined,
      ),
    ).toEqual(['distanceFeet', 'movementFeet'])
    const take = detailFields(
      { id: 'nimble', kind: 'take-actions', standardActions: ['disengage', 'hide'] },
      'bonusActions',
    )
    expect(take).toContain('standardActions')
    expect(take).toContain('combination')
    expect(take).toContain('restriction')
    expect(monsterActionActiveKeys('parry', 'reactions')).toContain('acBonus')
    expect(monsterActionActiveKeys('parry', 'reactions')).not.toContain('trigger')
  })
})

describe('resolveFirstInvalidActionPath', () => {
  it('scans actions, then bonus actions, then reactions and selects by domain id', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.actions = [{ id: 'ok', kind: 'special', name: 'Ok' }]
    values.bonusActions = [{ id: 'bonus', kind: 'special', name: '' }]
    values.reactions = [{ id: 'react', kind: 'special' }]
    const errors = {
      bonusActions: [{ name: { message: 'Required', type: 'required' } }],
      reactions: [{ name: { message: 'Required', type: 'required' } }],
    } as unknown as FieldErrors
    expect(resolveFirstInvalidActionPath(errors, values)).toEqual({
      section: 'bonusActions',
      index: 0,
      id: 'bonus',
    })
  })
})

describe('resolveMonsterActionSelectionAfterRemoval', () => {
  it('selects the next sibling, then the nearest section', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.actions = [
      { id: 'a', kind: 'special', name: 'A' },
      { id: 'b', kind: 'special', name: 'B' },
      { id: 'c', kind: 'special', name: 'C' },
    ]
    values.bonusActions = [{ id: 'd', kind: 'special', name: 'D' }]
    expect(resolveMonsterActionSelectionAfterRemoval(values, 'actions', 'b')).toBe('c')
    expect(resolveMonsterActionSelectionAfterRemoval(values, 'actions', 'c')).toBe('b')
    values.actions = [{ id: 'only', kind: 'special', name: 'Only' }]
    expect(resolveMonsterActionSelectionAfterRemoval(values, 'actions', 'only')).toBe('d')
  })
})

describe('monster form advisories', () => {
  it('reports unequipped weapons and missing proficiency', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.equipment = [{ entryId: 'bow', equipmentId: 'shortbow', quantity: 1, equipped: false }]
    values.actions = [{ id: 'shot', kind: 'weapon', equipmentEntryId: 'bow' }]
    const shortbow = pickEquipment('shortbow')
    const advisories = collectMonsterFormAdvisories(values, new Map([['shortbow', shortbow]]))
    expect(advisories.map((advisory) => advisory.code)).toEqual(
      expect.arrayContaining(['weapon-not-equipped', 'weapon-not-proficient']),
    )
    expect(advisories.find((advisory) => advisory.code === 'weapon-not-equipped')?.message).toBe(
      'Shortbow is not equipped.',
    )
  })

  it('advises when Tunneler or Flyby has no usable speed and leaves the trait unchanged', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.movement = [{ mode: 'walk', feet: 30 }]
    values.traits = [
      { id: 'tunnel', definitionId: 'tunneler' },
      { id: 'glide', definitionId: 'flyby' },
      { id: 'leap', definitionId: 'running-leap' },
    ]
    const before = structuredClone(values.traits)

    const missing = collectMonsterFormAdvisories(values, new Map())
    expect(missing.map((advisory) => advisory.code)).toEqual([
      'tunneler-missing-burrow-speed',
      'flyby-missing-fly-speed',
    ])
    expect(missing[0]).toMatchObject({
      message: TUNNELER_MISSING_BURROW_SPEED_MESSAGE,
      path: 'traits.0',
    })
    expect(missing[1]).toMatchObject({
      message: FLYBY_MISSING_FLY_SPEED_MESSAGE,
      path: 'traits.1',
    })
    expect(values.traits).toEqual(before)

    values.movement = [
      { mode: 'walk', feet: 5 },
      { mode: 'burrow', feet: 10 },
      { mode: 'fly', feet: 30 },
    ]
    expect(collectMonsterFormAdvisories(values, new Map())).toEqual([])

    values.movement = [
      { mode: 'walk', feet: 5 },
      { mode: 'burrow', feet: 0 },
      { mode: 'fly', feet: 0 },
    ] as MonsterFormValues['movement']
    expect(
      collectMonsterFormAdvisories(values, new Map()).map((advisory) => advisory.code),
    ).toEqual(['tunneler-missing-burrow-speed', 'flyby-missing-fly-speed'])

    values.movement = [
      { mode: 'walk', feet: 30 },
      { mode: 'burrow', feet: '' },
      { mode: 'fly', feet: '' },
    ]
    expect(collectMonsterFormAdvisories(values, new Map())).toEqual([])

    values.traits = [{ id: 'leap', definitionId: 'running-leap' }]
    values.movement = [{ mode: 'walk', feet: 5 }]
    expect(collectMonsterFormAdvisories(values, new Map())).toEqual([])
    expect(values.traits).toEqual([{ id: 'leap', definitionId: 'running-leap' }])
  })
})

describe('monster action draft round trip', () => {
  it('keeps partial active-kind fields and drops inactive kind fields', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Scout'
    values.actions = [
      {
        id: 'claw',
        kind: 'natural-weapon',
        name: 'Claw',
        damage: { dice: { count: 1 } },
        mode: 'melee',
        equipmentEntryId: 'stale',
      },
    ] as unknown as MonsterFormValues['actions']
    values.bonusActions = [{ id: 'note', kind: 'special', name: 'N' }]
    values.reactions = [
      { id: 'parry', kind: 'special', trigger: { text: 'When' } },
      { id: 'legacy', kind: 'special', trigger: { text: 'Still' } },
      { id: 'blank', kind: 'special', trigger: { text: '   ' } },
    ]
    const input = buildMonsterInput(values, undefined, 'draft')
    const actions = input.actions as Array<Record<string, unknown>>
    const reactions = input.reactions as Array<Record<string, unknown>>
    expect(actions[0]).toMatchObject({
      id: 'claw',
      kind: 'natural-weapon',
      damage: { dice: { count: 1 } },
    })
    expect(actions[0]).not.toHaveProperty('equipmentEntryId')
    expect(reactions[0]).toMatchObject({ trigger: { text: 'When' } })
    expect(reactions[1]).toMatchObject({ trigger: { text: 'Still' } })
    expect(reactions[2]).not.toHaveProperty('trigger')
    const reloaded = monsterToFormValues({
      ...input,
      id: 'm1',
      catalogLayer: 'homebrew',
      status: 'draft',
      rulesetId: 'srd',
      slug: 'scout',
    } as never)
    expect(reloaded.actions[0]).toMatchObject({ damage: { dice: { count: 1 } } })
  })

  it('reloads every acquired kind and leaves catalog monsters unchanged', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Scout'
    values.equipment = [
      {
        entryId: 'greatsword',
        equipmentId: 'srd-cc-5.2.1:greatsword',
        quantity: 1,
        equipped: true,
      },
    ]
    values.actions = [
      createMonsterActionFromAcquisition({ type: 'weapon-entry', entryId: 'greatsword' }),
      createMonsterActionFromAcquisition({
        type: 'family',
        familyId: 'natural-attack',
        generic: false,
        presetId: 'bite',
      }),
      createMonsterActionFromAcquisition({ type: 'create', kind: 'attack' }),
      createMonsterActionFromAcquisition({
        type: 'create',
        kind: 'spell',
        spellAcquisition: 'standalone',
      }),
      createMonsterActionFromAcquisition({ type: 'create', kind: 'special' }),
    ] as MonsterFormValues['actions']
    const input = buildMonsterInput(values, undefined, 'draft')
    const reloaded = monsterToFormValues({
      ...input,
      id: 'm1',
      catalogLayer: 'homebrew',
      status: 'draft',
      rulesetId: 'srd',
      slug: 'scout',
    } as never)
    expect(reloaded.actions.map((action) => action.kind)).toEqual([
      'weapon',
      'natural-weapon',
      'attack',
      'spell',
      'special',
    ])
    expect(reloaded.actions[0]).toMatchObject({ equipmentEntryId: 'greatsword' })
    expect(reloaded.actions[1]).toMatchObject({
      familyId: 'natural-attack',
      recognizedPresetId: 'bite',
      damageType: 'piercing',
      mode: 'melee',
    })
    expect(reloaded.actions[1]).not.toHaveProperty('name')

    for (const slug of ['knight', 'mage', 'hell-hound'] as const) {
      const monster = pickMonster(slug)
      const form = monsterToFormValues(monster)
      const saved = buildMonsterInput(form, { entity: monster }, 'draft')
      const again = monsterToFormValues({ ...monster, ...saved } as never)
      expect(again.actions.map((action) => action.id)).toEqual(
        form.actions.map((action) => action.id),
      )
      expect(again.actions.map((action) => action.kind)).toEqual(
        form.actions.map((action) => action.kind),
      )
      expect(again.bonusActions.map((action) => action.id)).toEqual(
        form.bonusActions.map((action) => action.id),
      )
      expect(again.reactions.map((action) => action.id)).toEqual(
        form.reactions.map((action) => action.id),
      )
    }

    const knight = pickMonster('knight')
    const knightForm = monsterToFormValues(knight)
    const crossbow = knightForm.actions.find((action) => action.id === 'heavy-crossbow')
    expect(crossbow).toMatchObject({ damage: { dice: { count: 2, faces: 10 } } })
    const knightSaved = buildMonsterInput(knightForm, { entity: knight }, 'draft')
    expect(
      (knightSaved.actions as Array<{ id?: string; damage?: unknown }>).find(
        (action) => action.id === 'heavy-crossbow',
      )?.damage,
    ).toEqual({ dice: { count: 2, faces: 10 } })
  })
})
