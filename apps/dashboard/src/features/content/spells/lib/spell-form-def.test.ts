import { describe, expect, expectTypeOf, it } from 'vitest'
import { loadSeedSpells } from '@rpg/catalog/spells'
import {
  createSpellInputSchema,
  deriveContentKey,
  ELDRITCH_BLAST_RESOLUTION,
  type CreateSpellInput,
} from '@rpg/contracts'
import {
  isContainer,
  resolveColumnsCollapseSequence,
  resolveFieldConfigPrimaryName,
  type ArrayConfig,
  type DependentConfig,
  type FormItem,
  type GroupConfig,
  type RowConfig,
} from '@rpg/ui/form'

import { makeSpell } from '@/test/fixtures/factories/spell'
import { spellFormDef, spellFormSchema, type SpellFormValues } from './spell-form-def'
import { RESOLUTION_FORM_FIXTURES } from '../resolution/fixtures'
import {
  SPELL_SCALING_CONFIRM_COPY,
  SPELL_SCALING_HINTS,
  SPELL_SECTION_LABELS,
} from './spell-display'
import { RESOLUTION_SECTION_LABELS } from '../resolution/lib/form/resolution-form-labels'

const SRD_SPELLS = loadSeedSpells('srd-cc-5.2.1')

function publishReadySpellFormValues(overrides: Partial<SpellFormValues> = {}) {
  return {
    ...spellFormDef.createDefaultValues,
    range: { kind: 'self' as const },
    duration: { kind: 'instantaneous' as const },
    ...overrides,
  }
}

function walkNestedFormItems(fields: FormItem[], visit: (field: FormItem) => void): void {
  for (const field of fields) {
    visit(field)
    if (!isContainer(field)) continue
    if (field.kind === 'group') {
      walkNestedFormItems(field.fields, visit)
      continue
    }
    if (field.kind === 'dependent') {
      visit(field.controller)
      walkNestedFormItems(field.dependents.fields, visit)
      continue
    }
    if (field.kind === 'columns') {
      walkNestedFormItems(resolveColumnsCollapseSequence(field.columns, field.collapseOrder), visit)
    }
  }
}

function findDependentBySwitch(
  fields: FormItem[],
  switchName: string,
): DependentConfig | undefined {
  let found: DependentConfig | undefined
  walkNestedFormItems(fields, (field) => {
    if (
      !found &&
      'kind' in field &&
      field.kind === 'dependent' &&
      resolveFieldConfigPrimaryName(field.controller) === switchName
    ) {
      found = field
    }
  })
  return found
}

function findGroup(fields: FormItem[], legend: string): GroupConfig | undefined {
  let found: GroupConfig | undefined
  walkNestedFormItems(fields, (field) => {
    if (!found && isContainer(field) && field.kind === 'group') {
      const groupLegend = field.heading?.label
      if (groupLegend === legend) {
        found = field
      }
    }
  })
  return found
}

function findArrayField(fields: FormItem[], name: string): ArrayConfig | undefined {
  let found: ArrayConfig | undefined
  walkNestedFormItems(fields, (field) => {
    if (!found && 'kind' in field && field.kind === 'array' && field.name === name) {
      found = field
    }
  })
  return found
}

function findRow(fields: GroupConfig['fields']): RowConfig | undefined {
  return fields.find((field): field is RowConfig => 'kind' in field && field.kind === 'row')
}

function walkFormItems(fields: FormItem[], visit: (field: FormItem) => void): void {
  for (const field of fields) {
    visit(field)
    if (!isContainer(field)) continue
    switch (field.kind) {
      case 'group':
      case 'row':
        walkFormItems(field.fields, visit)
        break
      case 'dependent':
        visit(field.controller)
        walkFormItems(field.dependents.fields, visit)
        break
      case 'columns':
        walkFormItems(resolveColumnsCollapseSequence(field.columns, field.collapseOrder), visit)
        break
      case 'array':
        walkFormItems(field.fields, visit)
        break
      default:
        break
    }
  }
}

function collectFieldNames(fields: FormItem[]): string[] {
  const names: string[] = []
  walkFormItems(fields, (field) => {
    if (!('kind' in field)) {
      if (field.type === 'joinedPair') {
        names.push(field.start.name)
        names.push(field.end.name)
        return
      }
      names.push(resolveFieldConfigPrimaryName(field))
      return
    }
    if (field.kind === 'display') {
      names.push(field.id)
      return
    }
    if (field.kind === 'slot' || field.kind === 'array') {
      names.push(field.name)
    }
  })
  return names
}

it('type: toInput return type matches CreateSpellInput', () => {
  expectTypeOf(spellFormDef.toInput).returns.toEqualTypeOf<CreateSpellInput>()
})

it('draft: accepts incomplete publish fields', () => {
  const input = spellFormDef.toInput(
    {
      name: '',
      school: 'evocation',
      classIds: [],
    } as unknown as SpellFormValues,
    undefined,
    'draft',
  )
  expect(input.name).toBe('Untitled Spell')
  expect(input.school).toBe('evocation')
  expect(input.classIds).toEqual([])
  expect(input).not.toHaveProperty('castingTime')
})

describe('spellFormDef round-trips', () => {
  for (const spell of SRD_SPELLS) {
    it(`${spell.slug}: toFormValues → toInput → schema.parse`, () => {
      const formValues = spellFormDef.toFormValues(spell) as SpellFormValues
      const input = spellFormDef.toInput(formValues)
      expect(() => createSpellInputSchema.parse(input)).not.toThrow()
    })

    it(`${spell.slug}: name and school preserved`, () => {
      const formValues = spellFormDef.toFormValues(spell) as SpellFormValues
      const input = spellFormDef.toInput(formValues)
      expect(input.name).toBe(spell.name)
      expect(input.school).toBe(spell.school)
    })
  }

  const fireballWithArea = makeSpell({
    ...SRD_SPELLS[0]!,
    slug: 'fireball',
    name: 'Fireball',
    level: 3,
    range: { kind: 'distance' as const, value: { value: 150, unit: 'ft' as const } },
    areaOfEffect: { shape: 'sphere' as const, radius: { value: 20, unit: 'ft' as const } },
  })

  it('preserves areaOfEffect through form round-trip', () => {
    const formValues = spellFormDef.toFormValues(fireballWithArea) as SpellFormValues
    const input = spellFormDef.toInput(formValues)
    expect(input.areaOfEffect).toEqual(fireballWithArea.areaOfEffect)
  })

  it('omits areaOfEffect when shape is none', () => {
    const formValues = spellFormDef.toFormValues(fireballWithArea) as SpellFormValues
    formValues.areaOfEffect = { shape: 'none' }
    const input = spellFormDef.toInput(formValues)
    expect(input.areaOfEffect).toBeUndefined()
  })
})

describe('spellFormDef area of effect fields', () => {
  it('includes shape select and conditional distance fields in the casting tab', () => {
    const castingTab = spellFormDef.buildTabs!({}).find((tab) => tab.id === 'casting')
    const areaGroup = findGroup(castingTab?.fields ?? [], 'Area of effect')
    expect(areaGroup?.kind).toBe('group')

    expect(collectFieldNames(areaGroup?.fields ?? [])).toEqual(
      expect.arrayContaining([
        'areaOfEffect.shape',
        'areaOfEffect.radius.value',
        'areaOfEffect.radius.unit',
        'areaOfEffect.length.value',
        'areaOfEffect.length.unit',
        'areaOfEffect.width.value',
        'areaOfEffect.width.unit',
        'areaOfEffect.size.value',
        'areaOfEffect.size.unit',
        'areaOfEffect.height.value',
        'areaOfEffect.height.unit',
        'areaOfEffect.description',
      ]),
    )
  })

  it('lays out shape and radius in an auto-width row with the shape hint below the control', () => {
    const castingTab = spellFormDef.buildTabs!({}).find((tab) => tab.id === 'casting')
    const areaGroup = findGroup(castingTab?.fields ?? [], 'Area of effect')
    const row = findRow(areaGroup?.fields ?? [])

    expect(row?.kind).toBe('row')
    expect(row?.fields).toEqual([
      expect.objectContaining({
        type: 'select',
        name: 'areaOfEffect.shape',
        width: 'lg',
        hint: {
          text: 'Optional structured area geometry. Origin and movement are not modeled yet.',
          position: 'below-control',
        },
      }),
      expect.objectContaining({
        type: 'joinedPair',
        start: expect.objectContaining({ name: 'areaOfEffect.radius.value' }),
        end: expect.objectContaining({ name: 'areaOfEffect.radius.unit' }),
        width: 'auto',
      }),
      expect.objectContaining({
        type: 'joinedPair',
        start: expect.objectContaining({ name: 'areaOfEffect.length.value' }),
        end: expect.objectContaining({ name: 'areaOfEffect.length.unit' }),
        width: 'auto',
      }),
    ])
  })
})

describe('spellFormDef casting fields', () => {
  it('uses inputSelect for normal casting time with ritual switch in the same row', () => {
    const castingTab = spellFormDef.buildTabs!({}).find((tab) => tab.id === 'casting')
    const castingTimeGroup = findGroup(castingTab?.fields ?? [], 'Casting time')
    expect(castingTimeGroup?.kind).toBe('group')

    const row = findRow(castingTimeGroup?.fields ?? [])
    expect(row?.kind).toBe('row')
    expect(row).not.toHaveProperty('className')

    expect(row?.fields).toEqual([
      expect.objectContaining({
        type: 'inputSelect',
        name: 'castingTime.normal',
        valueKey: 'value',
        unitKey: 'unit',
        width: 'auto',
      }),
      expect.objectContaining({
        type: 'switch',
        name: 'castingTime.canBeCastAsRitual',
        labelPosition: 'above',
        width: 'auto',
      }),
    ])
  })
})

describe('spellFormDef component fields', () => {
  it('lays out V/S/M switches in a row and conditionally shows material description', () => {
    const castingTab = spellFormDef.buildTabs!({}).find((tab) => tab.id === 'casting')
    const componentsGroup = findGroup(castingTab?.fields ?? [], 'Components')
    const row = findRow(componentsGroup?.fields ?? [])

    expect(row?.kind).toBe('row')
    expect(row).not.toHaveProperty('className')
    expect(row?.fields).toEqual([
      expect.objectContaining({ name: 'components.verbal', width: 'auto' }),
      expect.objectContaining({ name: 'components.somatic', width: 'auto' }),
      expect.objectContaining({ name: 'components.material.enabled', width: 'auto' }),
    ])

    const descriptionField = componentsGroup?.fields.find(
      (field) =>
        !('kind' in field) &&
        resolveFieldConfigPrimaryName(field) === 'components.material.description',
    )
    expect(descriptionField).toEqual(
      expect.objectContaining({
        type: 'text',
        required: true,
        visibility: expect.objectContaining({
          dependsOn: ['components.material.enabled'],
        }),
      }),
    )
  })
})

describe('spellFormDef duration fields', () => {
  it('lays out duration kind, timed inputSelect, and upTo switch in a row at natural width', () => {
    const castingTab = spellFormDef.buildTabs!({}).find((tab) => tab.id === 'casting')
    const durationGroup = findGroup(castingTab?.fields ?? [], 'Duration')
    const row = durationGroup?.fields.find(
      (field): field is RowConfig => 'kind' in field && field.kind === 'row',
    )

    expect(row?.kind).toBe('row')
    expect(row).not.toHaveProperty('layout')
    expect(row?.fields).toEqual([
      expect.objectContaining({
        type: 'select',
        name: 'duration.kind',
        width: 'lg',
      }),
      expect.objectContaining({
        type: 'inputSelect',
        name: 'duration',
        valueKey: 'value',
        unitKey: 'unit',
        width: 'auto',
        defaultValue: { value: 1, unit: 'round' },
      }),
      expect.objectContaining({ name: 'duration.upTo', width: 'auto' }),
    ])
  })
})

describe('spellFormDef resolution tab', () => {
  it('includes preview slot, empty state, and resolution sections', () => {
    const resolutionTab = spellFormDef.buildTabs!({}).find((tab) => tab.id === 'resolution')
    expect(resolutionTab).toBeDefined()
    expect(resolutionTab?.label).toBe('Resolution')

    const names = collectFieldNames(resolutionTab?.fields ?? [])
    expect(names).not.toContain('_resolutionPersistenceNotice')
    expect(names).toContain('_resolutionPreview')
    expect(names).toContain('_resolutionEmptyState')
    expect(names).toContain('_resolutionSelectionModeSelect')
    expect(names).toContain('_resolutionProximitySelect')
    expect(names).toContain('_resolutionHowItResolves')
    expect(names).toContain('resolution.effects')
    expect(names).toContain('resolution-effects-application-label')
    expect(names).toContain('resolution-selection-hints')
    expect(names).toContain('_resolutionOutcomes')
    expect(findGroup(resolutionTab?.fields ?? [], 'Selection')).toBeDefined()
    expect(findGroup(resolutionTab?.fields ?? [], 'How it resolves')).toBeDefined()
    expect(findGroup(resolutionTab?.fields ?? [], 'Effects & outcomes')).toBeDefined()
    expect(findGroup(resolutionTab?.fields ?? [], 'Authored effects')).toBeDefined()
    const effectsArray = findArrayField(resolutionTab?.fields ?? [], 'resolution.effects')
    expect(effectsArray).toBeDefined()
    expect(effectsArray?.heading).toBeUndefined()
    expect(effectsArray?.item?.variant).toBe('detailed')
    expect(effectsArray?.item?.collapsible).toBe(true)
    expect(effectsArray?.item?.header?.primary).toBeTypeOf('function')
    expect(effectsArray?.item?.header?.summary).toBeTypeOf('function')
    expect(findGroup(resolutionTab?.fields ?? [], 'Outcome branches')).toMatchObject({
      heading: { hint: RESOLUTION_SECTION_LABELS.outcomesHint },
    })
  })
})

describe('spellFormDef resolution integration', () => {
  const spellWithResolution = makeSpell({
    ...SRD_SPELLS[0]!,
    resolution: ELDRITCH_BLAST_RESOLUTION,
    modeling: {
      reviewedAt: '2026-07-15T00:00:00.000Z',
      status: 'meaningful-partial',
    },
  })

  it('createDefaultValues omits resolution', () => {
    expect(spellFormDef.createDefaultValues).not.toHaveProperty('resolution')
  })

  it('createDefaultValues omits range and duration', () => {
    expect(spellFormDef.createDefaultValues).not.toHaveProperty('range')
    expect(spellFormDef.createDefaultValues).not.toHaveProperty('duration')
  })

  it('spellFormSchema coerces string level values from select fields', () => {
    const parsed = spellFormSchema.parse({
      ...publishReadySpellFormValues(),
      name: 'Test',
      school: 'evocation',
      level: '1',
      classIds: ['wizard'],
    })
    expect(parsed.level).toBe(1)
  })

  it('spellFormSchema rejects empty level select sentinel', () => {
    const result = spellFormSchema.safeParse({
      ...publishReadySpellFormValues(),
      name: 'Test',
      school: 'evocation',
      level: '',
      classIds: ['wizard'],
    })
    expect(result.success).toBe(false)
  })

  it('spellFormSchema rejects missing level on create defaults', () => {
    const result = spellFormSchema.safeParse({
      ...publishReadySpellFormValues(),
      name: 'Test',
      school: 'evocation',
      classIds: ['wizard'],
    })
    expect(result.success).toBe(false)
  })

  it('spellFormSchema rejects missing range and duration on create defaults', () => {
    const result = spellFormSchema.safeParse({
      ...spellFormDef.createDefaultValues,
      name: 'Test',
      school: 'evocation',
      level: 1,
      classIds: ['wizard'],
    })
    expect(result.success).toBe(false)
  })

  it('spellFormSchema accepts optional resolution', () => {
    const parsed = spellFormSchema.parse({
      ...publishReadySpellFormValues(),
      name: 'Test',
      school: 'evocation',
      level: 0,
      classIds: ['wizard'],
      resolution: RESOLUTION_FORM_FIXTURES.eldritchBlast,
    })
    expect(parsed.resolution).toEqual(RESOLUTION_FORM_FIXTURES.eldritchBlast)
  })

  it('toFormValues hydrates resolution from the read model', () => {
    const formValues = spellFormDef.toFormValues(spellWithResolution) as SpellFormValues
    expect(formValues.resolution).toEqual(RESOLUTION_FORM_FIXTURES.eldritchBlast)
  })

  it('toInput maps resolution for persistence', () => {
    const formValues = spellFormDef.toFormValues(spellWithResolution) as SpellFormValues
    expect(formValues.resolution).toBeDefined()

    const input = spellFormDef.toInput(formValues)
    expect(input.resolution).toEqual(ELDRITCH_BLAST_RESOLUTION)
    expect(() => createSpellInputSchema.parse(input)).not.toThrow()
  })
})

describe('spellFormDef create vs update modes', () => {
  it('create: derives slug from name when slug is omitted', () => {
    const formValues = {
      ...publishReadySpellFormValues(),
      name: 'Custom Bolt',
      school: 'evocation',
      level: 1,
      classIds: ['wizard'],
    } as SpellFormValues
    const input = spellFormDef.toInput(formValues)
    expect(input.slug).toBe(deriveContentKey('Custom Bolt'))
  })

  it('update: omits slug when entity context is present', () => {
    const spell = SRD_SPELLS[0]!
    const formValues = spellFormDef.toFormValues(spell) as SpellFormValues
    formValues.name = 'Renamed Spell'
    const input = spellFormDef.toInput(formValues, { entity: spell })
    expect(input).not.toHaveProperty('slug')
    expect(input.name).toBe('Renamed Spell')
  })

  it('update: omits resolution when the spell never had one', () => {
    const spell = SRD_SPELLS.find((entry) => entry.slug === 'power-word-heal')!
    expect(spell.resolution).toBeUndefined()

    const formValues = spellFormDef.toFormValues(spell) as SpellFormValues
    formValues.name = 'Renamed Without Resolution'

    const input = spellFormDef.toInput(formValues, { entity: spell })
    expect(input).not.toHaveProperty('resolution')
    expect(input.name).toBe('Renamed Without Resolution')
  })

  it('update: sends null when a stored resolution is cleared in the form', () => {
    const spellWithResolution = makeSpell({
      ...SRD_SPELLS[0]!,
      resolution: ELDRITCH_BLAST_RESOLUTION,
      modeling: {
        reviewedAt: '2026-07-15T00:00:00.000Z',
        status: 'meaningful-partial',
      },
    })
    const formValues = spellFormDef.toFormValues(spellWithResolution) as SpellFormValues
    delete formValues.resolution

    const input = spellFormDef.toInput(formValues, { entity: spellWithResolution })
    expect(input.resolution).toBeNull()
  })
})

describe('spellFormDef basics tab', () => {
  function basicsFields() {
    const basics = spellFormDef.buildTabs!({}).find((tab) => tab.id === 'basics')
    return basics?.fields ?? []
  }

  function basicsFieldKey(field: FormItem): string | undefined {
    if (!('kind' in field)) return resolveFieldConfigPrimaryName(field)
    if (isContainer(field) && field.kind === 'row') {
      return field.fields.map(basicsFieldKey).join('+')
    }
    return undefined
  }

  it('uses one top-level container per basics section', () => {
    expect(basicsFields().map(basicsFieldKey)).toEqual(['school+level', 'classIds', undefined])
  })

  it('authors School and Level in a 50/50 row', () => {
    const [schoolLevelRow] = basicsFields()
    if (!schoolLevelRow || !isContainer(schoolLevelRow) || schoolLevelRow.kind !== 'row') {
      throw new Error('Expected School + Level row')
    }

    expect(schoolLevelRow.fieldDivider).toEqual({ variant: 'pipe' })
    expect(schoolLevelRow.fields).toEqual([
      expect.objectContaining({ type: 'select', name: 'school', width: '1/2' }),
      expect.objectContaining({ type: 'chips', name: 'level', width: '1/2', multiple: false }),
    ])
  })

  it('registers scaling prose behind level-gated switches on the basics tab', () => {
    const fields = basicsFields()

    expect(collectFieldNames(fields)).toEqual(
      expect.arrayContaining([
        'description',
        'hasCantripScaling',
        'cantripScaling',
        'hasHigherLevelSlotEffect',
        'higherLevelSlotEffect',
      ]),
    )

    const cantripDependent = findDependentBySwitch(fields, 'hasCantripScaling')
    const leveledDependent = findDependentBySwitch(fields, 'hasHigherLevelSlotEffect')

    expect(cantripDependent?.visibility?.dependsOn).toContain('level')
    expect(leveledDependent?.visibility?.dependsOn).toContain('level')

    expect(cantripDependent?.controller).toMatchObject({
      type: 'switch',
      label: SPELL_SECTION_LABELS.cantripScaling,
      hint: SPELL_SCALING_HINTS.cantripScaling,
    })
    expect(leveledDependent?.controller).toMatchObject({
      type: 'switch',
      label: SPELL_SECTION_LABELS.higherLevelSlotEffect,
      hint: SPELL_SCALING_HINTS.higherLevelSlotEffect,
    })

    expect(cantripDependent?.confirmBeforeClear).toMatchObject(
      SPELL_SCALING_CONFIRM_COPY.cantripScaling,
    )
    expect(leveledDependent?.confirmBeforeClear).toMatchObject(
      SPELL_SCALING_CONFIRM_COPY.higherLevelSlotEffect,
    )

    expect(collectFieldNames(cantripDependent?.dependents.fields ?? [])).toEqual(['cantripScaling'])
    expect(collectFieldNames(leveledDependent?.dependents.fields ?? [])).toEqual([
      'higherLevelSlotEffect',
    ])
  })
})
