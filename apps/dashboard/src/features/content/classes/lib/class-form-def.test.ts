/**
 * Class form def — round-trip and type-level drift guard.
 */
import { describe, expect, it } from 'vitest'
import { loadSeedClasses } from '@rpg/catalog/classes'
import { loadSeedEquipment } from '@rpg/catalog/equipment'
import {
  buildContentPurposeSelectors,
  createClassInputSchema,
  deriveContentKey,
  updateClassInputSchema,
} from '@rpg/contracts'

import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { classDraftFormSchema, classFormDef, type ClassFormValues } from './class-form-def'
import { evaluateClassFormDocument } from './class-form-document-evaluate.lib'
const SRD_CLASSES = loadSeedClasses('srd-cc-5.2.1')

function classFormEvaluateCtx(ctx?: Parameters<typeof classFormDef.toInput>[1]): ContentFormCtx {
  if (!ctx?.entity) return ctx ?? {}
  const entity = ctx.entity
  if (!('rulesetId' in entity) || typeof entity.rulesetId !== 'string') return ctx
  const rulesetId = entity.rulesetId
  return {
    ...ctx,
    entityId: entity.id,
    rulesetId,
    options: {
      equipment: buildContentPurposeSelectors(loadSeedEquipment(rulesetId)),
    },
  }
}

function classInputFromRaw(
  raw: ClassFormValues,
  ctx?: Parameters<typeof classFormDef.toInput>[1],
  validationIntent: Parameters<typeof classFormDef.toInput>[2] = 'publish',
) {
  return classFormDef.toInput(
    evaluateClassFormDocument(raw, classFormEvaluateCtx(ctx), validationIntent),
    ctx,
    validationIntent,
  )
}

function roundTripFormInput(slug: string) {
  const characterClass = SRD_CLASSES.find((c) => c.slug === slug)
  if (!characterClass) throw new Error(`missing seed class: ${slug}`)
  const formValues = classFormDef.toFormValues(characterClass) as ClassFormValues
  const input = classInputFromRaw(formValues, { entity: characterClass })
  return { characterClass, formValues, input }
}

function publishReadyClassValues(overrides: Partial<ClassFormValues> = {}): ClassFormValues {
  return {
    ...classFormDef.createDefaultValues,
    name: 'Custom Class',
    hitDie: 8,
    primaryAbilities: ['str'],
    characterCreation: undefined,
    proficiencies: {
      ...classFormDef.createDefaultValues!.proficiencies!,
      savingThrows: ['str'],
      weapons: { categories: ['simple'], items: [] },
    },
    features: [],
    ...overrides,
  } as ClassFormValues
}

function expectBardSpellcastingRoundTrip(): void {
  const { characterClass, formValues, input } = roundTripFormInput('bard')
  const expected = characterClass.spellcasting!
  const fromInput = input.spellcasting!
  const spellcastingFeature = formValues.features.find((row) => row.id === 'spellcasting')

  expect(spellcastingFeature?.intro).toContain('cast spells through your bardic arts')
  expect(spellcastingFeature?.description).toBeUndefined()
  expect(spellcastingFeature?.level).toBe('1')
  expect(formValues.spellSelectionModel).toBe(expected.spellSelection?.model)
  expect(fromInput.recommendations).toEqual(expected.recommendations)
  expect(fromInput.spellSelection?.model).toBe(expected.spellSelection?.model)
  expect(fromInput.ability).toBe(expected.ability)
}

it('type: toInput validates as CreateClassInput', () => {
  const fighter = SRD_CLASSES[0]!
  const formValues = classFormDef.toFormValues(fighter) as ClassFormValues
  const input = classInputFromRaw(formValues)
  expect(createClassInputSchema.safeParse(input).success).toBe(true)
})

it('draft: accepts incomplete publish fields', () => {
  const input = classInputFromRaw(
    {
      name: '',
      hitDie: 8,
      hasSpellcasting: false,
      grantsCantrips: false,
      weaponProficiencyMode: 'categories',
      armorProficiencyMode: 'categories',
      proficiencies: {
        savingThrows: [],
        armor: { categories: [], items: [] },
        weapons: { categories: [], items: [] },
        tools: { categories: [], items: [] },
        skills: { items: [] },
      },
      features: [],
    } as unknown as ClassFormValues,
    undefined,
    'draft',
  )
  expect(input.name).toBe('Untitled Class')
  expect(input.hitDie).toBe(8)
  expect(input).not.toHaveProperty('proficiencies')
})

describe('classFormDef round-trips', () => {
  for (const characterClass of SRD_CLASSES) {
    it(`${characterClass.slug}: toFormValues → toInput → schema.parse`, () => {
      const formValues = classFormDef.toFormValues(characterClass) as ClassFormValues
      const input = classInputFromRaw(formValues, { entity: characterClass })
      expect(() => updateClassInputSchema.parse(input)).not.toThrow()
    })

    it(`${characterClass.slug}: name is preserved and slug is omitted on update`, () => {
      const formValues = classFormDef.toFormValues(characterClass) as ClassFormValues
      const input = classInputFromRaw(formValues, { entity: characterClass })
      expect(input.name).toBe(characterClass.name)
      expect(input).not.toHaveProperty('slug')
    })

    it(`${characterClass.slug}: hit die and primary abilities are preserved`, () => {
      const formValues = classFormDef.toFormValues(characterClass) as ClassFormValues
      const input = classInputFromRaw(formValues, { entity: characterClass })
      expect(input.hitDie).toBe(characterClass.hitDie)
      expect(input.primaryAbilities).toEqual(characterClass.primaryAbilities)
    })

    it(`${characterClass.slug}: feature count is preserved`, () => {
      const formValues = classFormDef.toFormValues(characterClass) as ClassFormValues
      const input = classInputFromRaw(formValues, { entity: characterClass })
      expect(input.features).toHaveLength(characterClass.features.length)
    })

    it(`${characterClass.slug}: character creation skill choices round-trip`, () => {
      const formValues = classFormDef.toFormValues(characterClass) as ClassFormValues
      const input = classInputFromRaw(formValues, { entity: characterClass })
      const expectedChoices = characterClass.characterCreation?.proficiencies?.skills?.choices
      if (!expectedChoices?.length) {
        expect(input.characterCreation?.proficiencies?.skills).toBeUndefined()
        return
      }
      expect(input.characterCreation?.proficiencies?.skills?.choices).toEqual(expectedChoices)
    })

    it(`${characterClass.slug}: character creation tool choices round-trip`, () => {
      const formValues = classFormDef.toFormValues(characterClass) as ClassFormValues
      const input = classInputFromRaw(formValues, { entity: characterClass })
      const expectedChoices = characterClass.characterCreation?.proficiencies?.tools?.choices
      if (!expectedChoices?.length) {
        expect(input.characterCreation?.proficiencies?.tools).toBeUndefined()
        return
      }
      expect(input.characterCreation?.proficiencies?.tools?.choices).toEqual(expectedChoices)
    })

    it(`${characterClass.slug}: starting equipment round-trips`, () => {
      const formValues = classFormDef.toFormValues(characterClass) as ClassFormValues
      const input = classInputFromRaw(formValues, { entity: characterClass })
      expect(input.characterCreation?.startingEquipment).toEqual(
        characterClass.characterCreation?.startingEquipment,
      )
    })
  }

  it('bard: spell grant on Words of Creation is preserved through grantGroups', () => {
    const bard = SRD_CLASSES.find((c) => c.slug === 'bard')!
    const formValues = classFormDef.toFormValues(bard) as ClassFormValues
    const input = classInputFromRaw(formValues)
    const wordsOfCreation = input.features.find((f) => f.id === 'words-of-creation')
    const spellGrant =
      wordsOfCreation?.kind === 'custom' ? wordsOfCreation.grantGroups?.[0]?.grants?.[0] : undefined
    expect(spellGrant?.kind).toBe('spells')
    if (spellGrant?.kind === 'spells') {
      expect(spellGrant.spellIds).toEqual([
        'srd-cc-5.2.1:power-word-heal',
        'srd-cc-5.2.1:power-word-kill',
      ])
    }
  })

  it('rogue: skill proficiency choices round-trip through characterCreation', () => {
    const rogue = SRD_CLASSES.find((c) => c.slug === 'rogue')!
    const formValues = classFormDef.toFormValues(rogue) as ClassFormValues
    expect(formValues.characterCreation?.proficiencies?.skills).toMatchObject({
      choose: 4,
      from: [
        'acrobatics',
        'deception',
        'insight',
        'intimidation',
        'investigation',
        'perception',
        'performance',
        'sleight-of-hand',
        'stealth',
      ],
    })
    const input = classInputFromRaw(formValues, { entity: rogue })
    expect(input.characterCreation?.proficiencies?.skills?.choices?.[0]).toMatchObject({
      id: 'class-skills',
      choose: 4,
      from: rogue.characterCreation?.proficiencies?.skills?.choices?.[0]?.from,
    })
  })

  it('rogue: tool proficiencies round-trip with categories and items', () => {
    const rogue = SRD_CLASSES.find((c) => c.slug === 'rogue')!
    const formValues = classFormDef.toFormValues(rogue) as ClassFormValues
    expect(formValues.proficiencies.tools).toEqual({
      categories: [],
      items: ['thieves-tools'],
    })
    expect(formValues.proficiencies.weapons.items).toEqual([])
    const input = classInputFromRaw(formValues)
    expect(input.proficiencies.tools).toEqual(rogue.proficiencies.tools)
  })

  it('sorcerer: weaponProficiencyMode is categories when only simple weapons are granted', () => {
    const sorcerer = SRD_CLASSES.find((c) => c.slug === 'sorcerer')!
    const formValues = classFormDef.toFormValues(sorcerer) as ClassFormValues
    expect(formValues.weaponProficiencyMode).toBe('categories')
    expect(formValues.proficiencies.weapons.categories).toEqual(['simple'])
    expect(formValues.proficiencies.weapons.items).toEqual([])
    const input = classInputFromRaw(formValues)
    expect(input.proficiencies.weapons.categories).toEqual(['simple'])
    expect(input.proficiencies.weapons.items).toEqual([])
  })

  it('fighter: weaponProficiencyMode is categories when only categories are granted', () => {
    const fighter = SRD_CLASSES.find((c) => c.slug === 'fighter')!
    const formValues = classFormDef.toFormValues(fighter) as ClassFormValues
    expect(formValues.weaponProficiencyMode).toBe('categories')
    const input = classInputFromRaw(formValues)
    expect(input.proficiencies.weapons.items).toEqual([])
  })

  it('fighter: ships three distinct starting equipment packages', () => {
    const fighter = SRD_CLASSES.find((c) => c.slug === 'fighter')!
    const formValues = classFormDef.toFormValues(fighter) as ClassFormValues
    expect(
      formValues.characterCreation?.startingEquipment?.options.map((option) => option.id),
    ).toEqual(['heavy-armor', 'skirmisher', 'starting-gold'])
    const input = classInputFromRaw(formValues, { entity: fighter })
    expect(input.characterCreation?.startingEquipment?.options.map((option) => option.id)).toEqual([
      'heavy-armor',
      'skirmisher',
      'starting-gold',
    ])
  })

  it('bard: tool proficiency choices round-trip through characterCreation', () => {
    const bard = SRD_CLASSES.find((c) => c.slug === 'bard')!
    const formValues = classFormDef.toFormValues(bard) as ClassFormValues
    expect(formValues.characterCreation?.proficiencies?.tools).toMatchObject({
      choose: 3,
      poolSource: 'filtered',
      poolToolCategories: ['musical_instrument'],
    })
    const input = classInputFromRaw(formValues, { entity: bard })
    expect(input.characterCreation?.proficiencies?.tools?.choices?.[0]).toMatchObject({
      id: 'class-tools',
      label: 'Musical Instruments',
      choose: 3,
      pool: { source: 'filtered', toolCategories: ['musical_instrument'] },
    })
  })

  it('bard: pool choice items round-trip through the class form', () => {
    const bard = SRD_CLASSES.find((c) => c.slug === 'bard')!
    const formValues = classFormDef.toFormValues(bard) as ClassFormValues
    const instrumentChoice = formValues.characterCreation?.startingEquipment?.options
      .find((option) => option.id === 'standard-equipment')
      ?.items.find((item) => item.itemKind === 'choice')
    expect(instrumentChoice).toMatchObject({
      itemKind: 'choice',
      poolSource: 'filtered',
      poolEquipmentKind: 'tool',
      poolToolCategory: 'musical_instrument',
    })
    const input = classInputFromRaw(formValues, { entity: bard })
    expect(input.characterCreation?.startingEquipment).toEqual(
      bard.characterCreation?.startingEquipment,
    )
  })

  it('monk: proficiency-linked grant round-trips through the class form', () => {
    const monk = SRD_CLASSES.find((c) => c.slug === 'monk')!
    const formValues = classFormDef.toFormValues(monk) as ClassFormValues
    const linkedGrant = formValues.characterCreation?.startingEquipment?.options
      .find((option) => option.id === 'standard-equipment')
      ?.items.find(
        (item) =>
          item.itemKind === 'grant' &&
          item.grantTargetSource === 'proficiency_choice' &&
          item.proficiencyChoiceId === 'class-tools',
      )
    expect(linkedGrant).toMatchObject({
      itemKind: 'grant',
      grantTargetSource: 'proficiency_choice',
      proficiencyChoiceId: 'class-tools',
      quantity: 1,
    })
    const input = classInputFromRaw(formValues, { entity: monk })
    expect(input.characterCreation?.startingEquipment).toEqual(
      monk.characterCreation?.startingEquipment,
    )
  })

  it('druid: wooden staff starting equipment round-trips through the class form', () => {
    const druid = SRD_CLASSES.find((c) => c.slug === 'druid')!
    const formValues = classFormDef.toFormValues(druid) as ClassFormValues
    const standardOption = formValues.characterCreation?.startingEquipment?.options.find(
      (option) => option.id === 'standard-equipment',
    )
    const woodenStaff = standardOption?.items.find(
      (item) => item.itemKind === 'grant' && item.equipmentSlug === 'wooden-staff',
    )
    expect(woodenStaff?.itemKind === 'grant' ? woodenStaff.modifiers : undefined).toBeUndefined()
    const input = classInputFromRaw(formValues, { entity: druid })
    expect(input.characterCreation?.startingEquipment).toEqual(
      druid.characterCreation?.startingEquipment,
    )
  })

  it('toInput omits categories when individual weapons mode is on', () => {
    const formValues = publishReadyClassValues({
      weaponProficiencyMode: 'specific',
      proficiencies: {
        ...classFormDef.createDefaultValues!.proficiencies!,
        savingThrows: ['str'],
        weapons: {
          categories: ['simple'],
          items: ['dagger', 'longsword'],
        },
      },
    })

    const input = classInputFromRaw(formValues)
    expect(input.proficiencies.weapons).toEqual({
      categories: [],
      items: ['dagger', 'longsword'],
    })
  })

  it('toInput omits characterCreation when starting equipment is absent', () => {
    const formValues = publishReadyClassValues()

    const input = classInputFromRaw(formValues)
    expect(input).not.toHaveProperty('characterCreation')
  })

  it('toInput omits items when category mode is on', () => {
    const formValues = publishReadyClassValues({
      proficiencies: {
        ...classFormDef.createDefaultValues!.proficiencies!,
        savingThrows: ['str'],
        weapons: {
          categories: ['simple', 'martial'],
          items: ['dagger'],
        },
      },
    })

    const input = classInputFromRaw(formValues)
    expect(input.proficiencies.weapons).toEqual({
      categories: ['simple', 'martial'],
      items: [],
    })
  })

  it('bard: spell grant on Words of Creation is in form grant rows after load', () => {
    const bard = SRD_CLASSES.find((c) => c.slug === 'bard')!
    const formValues = classFormDef.toFormValues(bard) as ClassFormValues
    const wordsOfCreation = formValues.features.find((f) => f.id === 'words-of-creation')
    const spellRow = wordsOfCreation?.grantGroups
      .flatMap((group) => group.grants)
      .find((grant) => grant.kind === 'spells')
    expect(spellRow?.spellIds).toEqual([
      'srd-cc-5.2.1:power-word-heal',
      'srd-cc-5.2.1:power-word-kill',
    ])
  })

  it('preserves feature tables through toFormValues → edit → toInput', () => {
    const barbarian = SRD_CLASSES.find((characterClass) => characterClass.slug === 'barbarian')!
    const rageFeature = barbarian.features.find((feature) => feature.id === 'rage')
    expect(rageFeature?.kind).toBe('custom')
    if (rageFeature?.kind !== 'custom') throw new Error('expected custom rage feature')
    const originalTables = rageFeature.tables

    const formValues = classFormDef.toFormValues(barbarian) as ClassFormValues
    const rageRow = formValues.features.find((feature) => feature.id === 'rage')
    if (!rageRow) throw new Error('missing rage feature row')

    rageRow.name = 'Rage Updated'
    rageRow.description = '<p>Updated description</p>'

    const input = classInputFromRaw(formValues, { entity: barbarian })
    const savedRage = input.features.find((feature) => feature.id === 'rage')
    expect(savedRage?.kind).toBe('custom')
    if (savedRage?.kind === 'custom') {
      expect(savedRage.tables).toEqual(originalTables)
    }
  })

  it('sorcerer: spellcasting and font-of-magic tables round-trip', () => {
    const sorcerer = SRD_CLASSES.find((c) => c.slug === 'sorcerer')!
    const formValues = classFormDef.toFormValues(sorcerer) as ClassFormValues
    const input = classInputFromRaw(formValues, { entity: sorcerer })
    expect(input.spellcasting?.spellSelection?.model).toBe(
      sorcerer.spellcasting?.spellSelection?.model,
    )
    expect(input.spellcasting?.ability).toBe('cha')
    const fontOfMagic = input.features.find((feature) => feature.id === 'font-of-magic')
    expect(fontOfMagic?.kind).toBe('custom')
    if (fontOfMagic?.kind === 'custom') {
      expect(fontOfMagic.tables?.[0]?.columns[0]?.label).toBe('Sorcery Points')
    }
  })

  it('bard: spellcasting feature prose and recommendations round-trip', () => {
    expectBardSpellcastingRoundTrip()
  })

  it('draft: accepts in-progress caster with model and empty progression', () => {
    const parsed = classDraftFormSchema.safeParse({
      name: 'Draft Caster',
      hitDie: 8,
      primaryAbilities: ['int'],
      hasSpellcasting: true,
      grantsCantrips: true,
      spellSelectionModel: 'prepareFromClassList',
      spellSelectionChangePackage: 'longRest:all',
      weaponProficiencyMode: 'categories',
      armorProficiencyMode: 'categories',
      spellcasting: {
        slotProgressionId: 'full-caster',
        ability: 'int',
        progression: {
          cantrips: { curve: { rows: [] }, extension: 'carryForward' },
        },
      },
      proficiencies: {
        savingThrows: ['int'],
        armor: { categories: [], items: [] },
        weapons: { categories: ['simple'], items: [] },
        tools: { categories: [], items: [] },
        skills: { items: [] },
      },
      features: [],
    })

    expect(parsed.success).toBe(true)
    expect(
      classFormDef.schema.safeParse({
        ...(parsed.success ? parsed.data : {}),
      }).success,
    ).toBe(false)
  })

  it('wizard: regular acquisition round-trips via materialized gain curve', () => {
    const wizard = SRD_CLASSES.find((characterClass) => characterClass.slug === 'wizard')!
    const formValues = classFormDef.toFormValues(wizard) as ClassFormValues

    expect(formValues.spellbookAcquisitionStarting).toBe(6)
    expect(formValues.spellbookAcquisitionPerLevel).toBe(2)
    expect(formValues.spellbookAcquisitionThroughLevel).toBe(20)
    expect(formValues.spellbookAcquisitionIrregular).toBe(false)

    const input = classInputFromRaw(formValues, { entity: wizard })
    const selection = input.spellcasting?.spellSelection
    expect(selection?.model).toBe('prepareFromLearnedCollection')
    if (selection?.model === 'prepareFromLearnedCollection') {
      expect(selection.acquisition.extension).toBe('zero')
      expect(selection.acquisition.curve.rows).toHaveLength(20)
    }
  })

  it('fighter: ASI features are plain features in the form and round-trip through grantGroups', () => {
    const fighter = SRD_CLASSES.find((c) => c.slug === 'fighter')!
    const formValues = classFormDef.toFormValues(fighter) as ClassFormValues
    const input = classInputFromRaw(formValues, { entity: fighter })

    // ASI features appear as ordinary feature rows, no special asiLevels field
    expect(formValues).not.toHaveProperty('asiLevels')
    expect(input).not.toHaveProperty('asiLevels')

    // Fighter has ASI at 4, 8, 12, 16 (and 6, 14 extra fighter ASIs)
    const asiInInput = input.features.filter((f) => f.kind === 'asi')
    expect(asiInInput.length).toBeGreaterThanOrEqual(4)
    expect(input.features.map((feature) => feature.id)).toContain('fighter-subclass')
  })

  it('create defaults include a subclass choice feature and specific-weapons toggle off', () => {
    const featureIds = classFormDef.createDefaultValues?.features?.map((feature) => feature.id)
    expect(featureIds).toContain('new-class-subclass')
    expect(classFormDef.createDefaultValues?.weaponProficiencyMode).toBe('categories')
  })

  it('create defaults seed subclass choice and ASI features', () => {
    const features = classFormDef.createDefaultValues?.features ?? []
    expect(features.map((f) => f.level)).toEqual(['3', '4', '8', '12', '16'])
    expect(features.map((f) => f.name)).toEqual([
      'Subclass Choice',
      'Ability Score Improvement',
      'Ability Score Improvement',
      'Ability Score Improvement',
      'Ability Score Improvement',
    ])
    expect(features[0]?.kind).toBe('subclass-choice')
  })

  it('fighter: hasSpellcasting is false when no spellcasting block', () => {
    const fighter = SRD_CLASSES.find((c) => c.slug === 'fighter')!
    const formValues = classFormDef.toFormValues(fighter) as ClassFormValues
    expect(formValues.hasSpellcasting).toBe(false)
    const input = classInputFromRaw(formValues)
    expect(input.spellcasting).toBeUndefined()
  })
})

describe('classFormDef create vs update modes', () => {
  it('create: derives slug and assigns feature ids for new rows', () => {
    const formValues = publishReadyClassValues({
      features: [{ name: 'Second Wind', level: '1', grantGroups: [], tables: [], available: true }],
    })
    const input = classInputFromRaw(formValues)
    expect(input.slug).toBe(deriveContentKey('Custom Class'))
    expect(input.features[0]?.id).toBe('second-wind')
  })

  it('update: omits slug and preserves feature ids when names change', () => {
    const fighter = SRD_CLASSES.find((c) => c.slug === 'fighter')!
    const formValues = classFormDef.toFormValues(fighter) as ClassFormValues
    formValues.name = 'Renamed Fighter'
    const featureId = fighter.features[0]!.id
    formValues.features[0]!.name = 'Renamed Feature'
    const input = classInputFromRaw(formValues, { entity: fighter })
    expect(input).not.toHaveProperty('slug')
    expect(input.features[0]?.id).toBe(featureId)
  })
})

describe('classFormDef.buildFields', () => {
  it('returns a non-empty array', () => {
    const fields = classFormDef.buildFields({})
    expect(fields.length).toBeGreaterThan(0)
  })

  it('schema has a parse function', () => {
    expect(classFormDef.schema.parse).toBeTypeOf('function')
  })

  it('queryKey returns non-empty array', () => {
    const key = classFormDef.queryKey('campaign-123')
    expect(Array.isArray(key)).toBe(true)
    expect(key.length).toBeGreaterThan(0)
  })
})

describe('classFormDef.buildTabs', () => {
  it('returns six tabs with expected ids', () => {
    const tabs = classFormDef.buildTabs!({})
    expect(tabs).toHaveLength(6)
    expect(tabs.map((tab) => tab.id)).toEqual([
      'basics',
      'proficiencies',
      'spellcasting',
      'features',
      'subclasses',
      'characterCreation',
    ])
    expect(tabs.every((tab) => tab.leadingIcon)).toBe(true)
  })
})
