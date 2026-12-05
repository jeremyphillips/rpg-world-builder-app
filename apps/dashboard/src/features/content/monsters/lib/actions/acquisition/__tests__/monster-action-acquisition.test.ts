import {
  formatFieldMessage,
  getMonsterActionKindLabel,
  MONSTER_SPELLCASTING_ACTION_NAME,
  monsterActionOccurrenceMessages,
  PRIMARY_SPELLCASTING_PROFILE,
} from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { expectAcquisitionDropdownItemDisplayCopy } from '@/test/expect-plain-display-copy'

import {
  MONSTER_ACQUISITION_ATTACK_DESCRIPTION,
  MONSTER_ACQUISITION_MULTIATTACK_DESCRIPTION,
  MONSTER_ACQUISITION_SAVE_DESCRIPTION,
  MONSTER_ACQUISITION_SPECIAL_DESCRIPTION,
  MONSTER_ACQUISITION_SPELL_PRIMARY_DESCRIPTION,
  MONSTER_ACQUISITION_SPELL_STANDALONE_DESCRIPTION,
  MONSTER_ACQUISITION_WEAPON_DESCRIPTION,
  MONSTER_ACTION_REFERENCE_ACQUISITION_DESCRIPTION,
} from '../monster-action-acquisition-labels'
import type { MonsterActionDraftRow } from '../../draft/monster-action-presets'
import type { FormCastingSections } from '../../../casting/spellcasting-sources.lib'
import type { ActionPresetId } from '@rpg/contracts'

import { CUSTOM_CONFIGURATION_LABEL } from '@rpg/contracts'
import { isButtonDropdownFamilyItem, isButtonDropdownLeafItem } from '@rpg/ui'
import {
  createDraftRowFromAcquisitionId,
  familyAcquisitionItemId,
  toAcquisitionDropdownItems,
} from '../../../../../lib/acquisition'

import {
  MONSTER_ACTION_ACQUISITION_GROUPS,
  createActionDraft,
  createMonsterActionFromAcquisition,
  createReactionActionDraft,
  createSpellActionDraft,
  monsterActionAcquisitionItems,
  parseMonsterActionAcquisitionId,
} from '../monster-action-acquisition'

type GeneralMonsterActionAcquisitionChoice = Exclude<
  Parameters<typeof createMonsterActionFromAcquisition>[0],
  never
>

const weapons = [
  { entryId: 'sword-1', label: 'Longsword', equipped: true },
  { entryId: 'sword-2', label: 'Longsword', equipped: true },
  { entryId: 'bow', label: 'Shortbow', equipped: false },
]

function monsterActionAcquisitionDropdownItems(
  input: Parameters<typeof monsterActionAcquisitionItems>[0],
) {
  return toAcquisitionDropdownItems(monsterActionAcquisitionItems(input))
}

describe('monster action acquisition inputs', () => {
  it.each(['toString', 'constructor', '__proto__', 'create:unsupported'])(
    'rejects the unregistered acquisition ID %s',
    (id) => expect(parseMonsterActionAcquisitionId(id)).toBeUndefined(),
  )

  it('rejects a forged create kind before constructing an action', () => {
    const forged = { type: 'create', kind: 'unsupported' } as never
    expect(() => createMonsterActionFromAcquisition(forged)).toThrow(
      'Unsupported monster action create choice',
    )
  })
})

describe('monsterActionAcquisitionItems', () => {
  it('adds an unused equipped weapon and disables an unequipped one', () => {
    const items = monsterActionAcquisitionDropdownItems({ weapons, allowAddWeapon: true })
    expect(items.find((item) => item.id === 'weapon-entry:sword-1')?.disabled).toBeUndefined()
    expect(parseMonsterActionAcquisitionId('weapon-entry:sword-1')).toEqual({
      type: 'weapon-entry',
      entryId: 'sword-1',
    })
    expect(items.find((item) => item.id === 'weapon-entry:bow')).toMatchObject({
      disabled: true,
      disabledReason: 'Not equipped',
    })
  })

  it('disables an equipped weapon row that already has an action', () => {
    const items = monsterActionAcquisitionDropdownItems({
      weapons,
      allowAddWeapon: true,
      weaponActions: [
        { id: 'bonus-slash', equipmentEntryId: 'sword-1' },
        { id: 'action-slash', equipmentEntryId: 'sword-1' },
      ],
    })
    const sword = items.find((item) => item.id === 'weapon-entry:sword-1')
    const weaponDuplicateTransport = monsterActionOccurrenceMessages.weaponEquipmentDuplicate()
    expect(sword).toMatchObject({
      disabled: true,
      disabledReason: formatFieldMessage(weaponDuplicateTransport),
      metadata: MONSTER_ACQUISITION_WEAPON_DESCRIPTION,
    })
    expectAcquisitionDropdownItemDisplayCopy(sword!, {
      disabledReasonTransport: weaponDuplicateTransport,
    })
    expect(parseMonsterActionAcquisitionId(sword!.id)).toEqual({
      type: 'weapon-entry',
      entryId: 'sword-1',
    })
    expect(items.find((item) => item.id === 'weapon-entry:sword-2')).toBeDefined()
  })
})

describe('monster action acquisition presentation', () => {
  const items = monsterActionAcquisitionDropdownItems({ weapons: [], allowAddWeapon: true })

  it('uses General for custom actions and describes what each item creates', () => {
    expect(MONSTER_ACTION_ACQUISITION_GROUPS.map((group) => group.label)).toEqual([
      'Equipped weapons',
      'Natural attacks',
      'Structured actions',
      'Movement',
      'General',
    ])
    expect(MONSTER_ACTION_ACQUISITION_GROUPS.find((group) => group.label === 'General')?.id).toBe(
      'other',
    )
    expect(items.find((item) => item.id === 'create:attack')).toMatchObject({
      label: 'Attack roll',
      metadata: MONSTER_ACQUISITION_ATTACK_DESCRIPTION,
    })
    expect(items.find((item) => item.id === 'create:attack')?.label).not.toBe(
      getMonsterActionKindLabel('attack'),
    )
    expect(items.find((item) => item.id === 'create:spell')).toMatchObject({
      metadata: MONSTER_ACQUISITION_SPELL_PRIMARY_DESCRIPTION,
    })
    expect(parseMonsterActionAcquisitionId('create:spell')).toEqual({
      type: 'create',
      kind: 'spell',
      spellAcquisition: 'primary',
    })
    expect(parseMonsterActionAcquisitionId('create:spell-standalone')).toEqual({
      type: 'create',
      kind: 'spell',
      spellAcquisition: 'standalone',
    })
    expect(items.find((item) => item.id === 'create:custom')).toMatchObject({
      label: 'Custom action',
      metadata: MONSTER_ACQUISITION_SPECIAL_DESCRIPTION,
    })
    expect(items.find((item) => item.id === 'create:custom')?.label).not.toBe(
      getMonsterActionKindLabel('custom'),
    )
    expect(items.find((item) => item.id === 'create:save')).toBeUndefined()
    expect(parseMonsterActionAcquisitionId('create:save')).toEqual({ type: 'create', kind: 'save' })
    const bonus = monsterActionAcquisitionDropdownItems({
      weapons: [],
      allowAddWeapon: true,
      section: 'bonusActions',
    })
    expect(bonus.find((item) => item.id === 'preset:breath-weapon')).toBeUndefined()
    expect(bonus.find((item) => item.id === 'preset:constrict')).toBeUndefined()
    expect(bonus.find((item) => item.id === 'weapon-entry:sword-1')).toBeUndefined()
    expect(bonus.find((item) => item.id === 'create:save')).toMatchObject({
      metadata: MONSTER_ACQUISITION_SAVE_DESCRIPTION,
    })
    expect(bonus.map((item) => item.id)).toEqual([
      'create:teleport',
      'create:leap',
      'create:take-actions',
      'create:attack',
      'create:custom',
      'create:save',
      'create:shape-shift',
      'create:spell-standalone',
    ])
    expect(createActionDraft('leap')).toMatchObject({
      kind: 'leap',
      name: 'Leap',
      distanceFeet: 30,
      movementFeet: 10,
    })
    expect(createActionDraft('teleport')).toMatchObject({ kind: 'teleport', name: 'Teleport' })
    expect(createActionDraft('teleport')).not.toHaveProperty('distanceFeet')
    expect(createActionDraft('take-actions')).toMatchObject({
      kind: 'take-actions',
      standardActions: [],
      combination: 'one',
    })
    expect(createActionDraft('take-actions')).not.toHaveProperty('name')
    expect(parseMonsterActionAcquisitionId('create:leap')).toEqual({
      type: 'create',
      kind: 'leap',
    })
    const actions = monsterActionAcquisitionDropdownItems({
      weapons: [],
      allowAddWeapon: true,
      section: 'actions',
    })
    expect(actions.some((item) => item.id === 'create:teleport')).toBe(true)
    expect(actions.some((item) => item.id === 'create:leap')).toBe(false)
    const reactions = monsterActionAcquisitionDropdownItems({
      weapons,
      allowAddWeapon: true,
      section: 'reactions',
    })
    expect(reactions.map((item) => item.id)).toEqual([
      'reaction:reference',
      'reaction:parry',
      'reaction:cast-spell',
      'reaction:custom',
    ])
    expect(reactions.find((item) => item.id === 'reaction:reference')).toMatchObject({
      label: 'Use existing action',
      metadata: MONSTER_ACTION_REFERENCE_ACQUISITION_DESCRIPTION,
    })
    expect(createReactionActionDraft('reference', {})).toMatchObject({
      kind: 'action-reference',
      actionIds: [],
    })
    expect(createReactionActionDraft('reference', {})).not.toHaveProperty('name')
    const naturalFamily = items.find(
      (item) => isButtonDropdownFamilyItem(item) && item.label === 'Natural Attack',
    )
    expect(naturalFamily?.kind).toBe('family')
    if (!naturalFamily || !isButtonDropdownFamilyItem(naturalFamily)) return
    expect(
      naturalFamily.children.find(
        (item) =>
          item.id ===
          familyAcquisitionItemId(
            {
              namespace: 'monster-action',
              definitionId: 'natural-weapon',
              familyId: 'natural-attack',
            },
            'generic',
          ),
      ),
    ).toMatchObject({
      label: CUSTOM_CONFIGURATION_LABEL,
      metadata: 'Configure reach and damage.',
    })
  })

  it('lists Multiattack first and keeps natural-attack damage types', () => {
    const special = items.filter((item) => item.groupId === 'structured').map((item) => item.label)
    expect(special.slice(0, 3)).toEqual(['Multiattack', 'Constrict', 'Breath Weapon'])
    expect(items.find((item) => item.id === 'preset:multiattack')).toMatchObject({
      metadata: MONSTER_ACQUISITION_MULTIATTACK_DESCRIPTION,
    })
    const constrict = items.find((item) => item.id === 'preset:constrict')
    expect(
      constrict && isButtonDropdownLeafItem(constrict) ? constrict.metadata : undefined,
    ).toBeTruthy()
    const breathFamily = items.find(
      (item) => isButtonDropdownFamilyItem(item) && item.label === 'Breath Weapon',
    )
    expect(breathFamily?.kind).toBe('family')
    if (!breathFamily || !isButtonDropdownFamilyItem(breathFamily)) return
    const fireBreath = breathFamily.children.find(
      (item) => item.id === 'family:monster-action:save:breath-weapon:preset:fire-breath',
    )
    expect(fireBreath).toBeDefined()
    expect(
      fireBreath && isButtonDropdownLeafItem(fireBreath) ? fireBreath.metadata : undefined,
    ).toBe('Exhale fire in a cone; DEX save for damage.')
    expect(
      fireBreath && isButtonDropdownLeafItem(fireBreath) ? fireBreath.metadata : undefined,
    ).not.toBe('Configure area, saving throws, and effects.')
    const naturalFamily = items.find(
      (item) => isButtonDropdownFamilyItem(item) && item.label === 'Natural Attack',
    )
    if (!naturalFamily || !isButtonDropdownFamilyItem(naturalFamily))
      throw new Error('missing Natural Attack family')
    expect(
      naturalFamily.children.find(
        (item) =>
          item.id ===
          familyAcquisitionItemId(
            {
              namespace: 'monster-action',
              definitionId: 'natural-weapon',
              familyId: 'natural-attack',
            },
            { presetId: 'bite' },
          ),
      ),
    ).toMatchObject({
      metadata: 'Bite a target for piercing damage.',
      search: { includeSupporting: false },
    })
    expect(
      naturalFamily.children.find(
        (item) =>
          item.id ===
          familyAcquisitionItemId(
            {
              namespace: 'monster-action',
              definitionId: 'natural-weapon',
              familyId: 'natural-attack',
            },
            { presetId: 'claw' },
          ),
      ),
    ).not.toMatchObject({ classification: expect.stringMatching(/Slashing|Piercing|Bludgeoning/) })
    const constrictPreset = items.find((item) => item.id === 'preset:constrict')
    expect(
      constrictPreset && isButtonDropdownLeafItem(constrictPreset)
        ? constrictPreset.searchTerms
        : undefined,
    ).toEqual(expect.arrayContaining(['squeeze']))
    expect(parseMonsterActionAcquisitionId('preset:multiattack')).toEqual({
      type: 'preset',
      presetId: 'multiattack',
    })
    expect(
      parseMonsterActionAcquisitionId('family:monster-action:save:breath-weapon:generic'),
    ).toEqual({
      type: 'family',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: true,
    })
    const genericBreath = createMonsterActionFromAcquisition({
      type: 'family',
      definitionId: 'save',
      familyId: 'breath-weapon',
      generic: true,
    })
    expect(genericBreath).toMatchObject({
      kind: 'save',
      familyId: 'breath-weapon',
      resolution: expect.objectContaining({ selectionMode: 'self' }),
    })
    expect(genericBreath).not.toHaveProperty('recognizedPresetId')
    expect(genericBreath).not.toHaveProperty('target')
  })

  it('rejects mismatched offer scopes before creating a draft', () => {
    expect(
      parseMonsterActionAcquisitionId('family:monster-action:natural-weapon:breath-weapon:generic'),
    ).toBeUndefined()
    expect(
      parseMonsterActionAcquisitionId('family:monster-action:save:breath-weapon:preset:bite'),
    ).toBeUndefined()
    expect(
      parseMonsterActionAcquisitionId('family:creature-trait:death-burst:death-burst:generic'),
    ).toBeUndefined()
  })

  it('creates the same bite draft from family browse and acquisition ids', () => {
    const fromChoice = createMonsterActionFromAcquisition({
      type: 'family',
      definitionId: 'natural-weapon',
      familyId: 'natural-attack',
      generic: false,
      presetId: 'bite',
    })
    const fromItem = createDraftRowFromAcquisitionId(
      familyAcquisitionItemId(
        { namespace: 'monster-action', definitionId: 'natural-weapon', familyId: 'natural-attack' },
        { presetId: 'bite' },
      ),
      'bite-row',
    )
    expect(fromChoice).toMatchObject({
      kind: 'natural-weapon',
      familyId: 'natural-attack',
      recognizedPresetId: 'bite',
    })
    expect(fromItem).toMatchObject({
      id: 'bite-row',
      kind: 'natural-weapon',
      familyId: 'natural-attack',
      recognizedPresetId: 'bite',
    })
  })
})

function spellDraft(
  section: Parameters<typeof createSpellActionDraft>[0],
  sections?: Parameters<typeof createSpellActionDraft>[1],
  spellAcquisition?: Parameters<typeof createSpellActionDraft>[2],
) {
  const draft = createSpellActionDraft(section, sections ?? {}, spellAcquisition)
  if (draft.kind !== 'spell') throw new Error('expected spell draft')
  return draft
}

describe('createSpellActionDraft', () => {
  it('creates the primary profile only when spellAcquisition is primary', () => {
    expect(spellDraft('actions', {}, 'primary')).toMatchObject({
      kind: 'spell',
      profile: 'primary',
      name: 'Spellcasting',
      spells: [],
    })
    expect(spellDraft('actions', {}, 'standalone')).toMatchObject({
      kind: 'spell',
      spells: [],
    })
    expect(spellDraft('actions', {}, 'standalone').profile).toBeUndefined()
    expect(spellDraft('actions', {}, 'standalone').name).toBeUndefined()
    expect(spellDraft('bonusActions', {}, 'standalone').profile).toBeUndefined()
    expect(spellDraft('bonusActions', {}, 'standalone').name).toBeUndefined()
    expect(spellDraft('reactions', {}, 'standalone').name).toBeUndefined()
  })

  it('shares the primary profile and does not share a standalone spell', () => {
    const sections = {
      actions: [
        {
          id: 'spellcasting',
          kind: 'spell',
          profile: 'primary',
          name: 'Spellcasting',
          castingAbility: { kind: 'ability', ability: 'int' },
        },
        {
          id: 'invisibility',
          kind: 'spell',
          name: 'Invisibility',
          castingAbility: { kind: 'ability', ability: 'cha' },
        },
      ],
    }
    expect(
      spellDraft('bonusActions', sections as FormCastingSections, 'standalone').castingAbility,
    ).toEqual({
      kind: 'shared',
      entryId: 'spellcasting',
    })
    expect(
      spellDraft(
        'reactions',
        { actions: [sections.actions[1] as MonsterActionDraftRow] } as FormCastingSections,
        'standalone',
      ).castingAbility,
    ).toBeUndefined()
  })
})

describe('primary Spellcasting acquisition', () => {
  it('offers Spellcasting only in Actions and disables a second profile', () => {
    const actions = monsterActionAcquisitionDropdownItems({
      weapons: [],
      allowAddWeapon: true,
      section: 'actions',
    })
    expect(actions.find((item) => item.id === 'create:spell')?.disabled).toBeUndefined()
    expect(actions.find((item) => item.id === 'create:spell-standalone')).toMatchObject({
      label: 'Cast a spell',
      metadata: MONSTER_ACQUISITION_SPELL_STANDALONE_DESCRIPTION,
    })

    const spellcasting = {
      id: 'spellcasting',
      kind: 'spell',
      profile: PRIMARY_SPELLCASTING_PROFILE,
      name: MONSTER_SPELLCASTING_ACTION_NAME,
      castingAbility: { kind: 'ability', ability: 'int' },
      spells: [{ spellId: 'srd:fire-bolt' }],
    }
    const taken = monsterActionAcquisitionDropdownItems({
      weapons: [],
      allowAddWeapon: true,
      section: 'actions',
      sectionRows: { actions: [spellcasting] },
    })
    const spellItem = taken.find((item) => item.id === 'create:spell')
    const spellDuplicateTransport = monsterActionOccurrenceMessages.primarySpellcastingDuplicate()
    expect(spellItem).toMatchObject({
      disabled: true,
      disabledReason: formatFieldMessage(spellDuplicateTransport),
    })
    expectAcquisitionDropdownItemDisplayCopy(spellItem!, {
      disabledReasonTransport: spellDuplicateTransport,
    })

    const bonus = monsterActionAcquisitionDropdownItems({
      weapons: [],
      allowAddWeapon: true,
      section: 'bonusActions',
    })
    expect(bonus.find((item) => item.id === 'create:spell')).toBeUndefined()
    expect(bonus.find((item) => item.id === 'create:spell-standalone')?.label).toBe('Cast a spell')
  })
})

describe('repeatability acquisition', () => {
  it('disables singleton menu entries and restores them when rows are removed', () => {
    const occupied = monsterActionAcquisitionDropdownItems({
      weapons: [],
      allowAddWeapon: true,
      section: 'actions',
      sectionRows: { actions: [{ id: 'ma', kind: 'multiattack' }] },
    })
    const multiattackItem = occupied.find((item) => item.id === 'preset:multiattack')
    const multiattackTransport = monsterActionOccurrenceMessages.singletonKind({
      kind: 'multiattack',
    })
    expect(multiattackItem).toMatchObject({
      disabled: true,
      disabledReason: formatFieldMessage(multiattackTransport),
    })
    expectAcquisitionDropdownItemDisplayCopy(multiattackItem!, {
      disabledReasonTransport: multiattackTransport,
    })

    const open = monsterActionAcquisitionDropdownItems({
      weapons: [],
      allowAddWeapon: true,
      section: 'actions',
      sectionRows: { actions: [] },
    })
    expect(open.find((item) => item.id === 'preset:multiattack')?.disabled).toBeUndefined()

    const natural = monsterActionAcquisitionDropdownItems({
      weapons: [],
      allowAddWeapon: true,
      section: 'actions',
      sectionRows: { actions: [{ id: 'bite', kind: 'natural-weapon', form: 'bite' }] },
    })
    const naturalFamily = natural.find(
      (item) => isButtonDropdownFamilyItem(item) && item.label === 'Natural Attack',
    )
    const naturalItem =
      naturalFamily && isButtonDropdownFamilyItem(naturalFamily)
        ? naturalFamily.children.find(
            (item) =>
              item.id ===
              familyAcquisitionItemId(
                {
                  namespace: 'monster-action',
                  definitionId: 'natural-weapon',
                  familyId: 'natural-attack',
                },
                { presetId: 'bite' },
              ),
          )
        : undefined
    const naturalTransport = monsterActionOccurrenceMessages.naturalFormDuplicate()
    expect(naturalItem).toMatchObject({
      disabled: true,
      disabledReason: formatFieldMessage(naturalTransport),
    })
    expectAcquisitionDropdownItemDisplayCopy(naturalItem!, {
      disabledReasonTransport: naturalTransport,
    })
  })
})

describe('acquisition identity hardening', () => {
  it('does not parse unknown legendary acquisition ids', () => {
    expect(parseMonsterActionAcquisitionId('legendary:custom')).toBeUndefined()
    expect(parseMonsterActionAcquisitionId('legendary:bogus')).toBeUndefined()
  })

  it('throws for unknown preset ids instead of creating a special action', () => {
    expect(() =>
      createMonsterActionFromAcquisition({
        type: 'preset',
        presetId: 'not-a-preset' as ActionPresetId,
      }),
    ).toThrow(/Unknown action preset/)
  })

  it('throws for unsupported acquisition choices instead of creating special', () => {
    expect(() =>
      createMonsterActionFromAcquisition({
        type: 'bogus',
      } as unknown as GeneralMonsterActionAcquisitionChoice),
    ).toThrow(/Unsupported monster action acquisition choice/)
  })
})
