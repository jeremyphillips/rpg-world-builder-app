import { describe, expect, it } from 'vitest'

import {
  DEFAULT_FIXED_SAVE_DC,
  SAVE_DC_MAX,
  SAVE_DC_MIN,
  SAVING_THROW_DC_SOURCE_KIND_IDS,
  getSavingThrowDcSourceKindLabel,
} from '@rpg/contracts'

import {
  SAVING_THROW_ABILITY_HINT,
  SAVING_THROW_ABILITY_LABEL,
  SAVING_THROW_DC_SOURCE_LABEL,
  SAVING_THROW_FIXED_DC_LABEL,
  SAVING_THROW_SECTION_LEGEND,
} from './saving-throw-field-copy'
import { buildSavingThrowDcSourceKindOptions } from './ability-source-kind-field'
import { savingThrowFieldGroup } from './saving-throw-field-group'

describe('saving-throw-field-copy', () => {
  it('matches the optional saving-throw field group chrome', () => {
    const group = savingThrowFieldGroup({ renderCastingAbility: () => null })
    expect(group.heading?.label).toBe(SAVING_THROW_SECTION_LEGEND)
    const row = group.fields?.find((field) => 'kind' in field && field.kind === 'row')
    const rowFields = row && 'fields' in row ? row.fields : []
    const ability = rowFields.find(
      (field) => 'name' in field && field.name === 'savingThrow.ability',
    ) as { label?: string; hint?: string; required?: boolean } | undefined
    expect(ability?.label).toBe(SAVING_THROW_ABILITY_LABEL)
    expect(ability?.hint).toBe(SAVING_THROW_ABILITY_HINT)
    expect(ability?.required).toBe(true)
    const dcSource = rowFields.find(
      (field) => 'name' in field && field.name === 'savingThrow.dcSource.kind',
    ) as { label?: string; required?: boolean } | undefined
    expect(dcSource?.label).toBe(SAVING_THROW_DC_SOURCE_LABEL)
    expect(dcSource?.required).toBe(true)
    const dcSourceField = rowFields.find(
      (field) => 'name' in field && field.name === 'savingThrow.dcSource.kind',
    ) as { options?: { value: string; label: string }[] } | undefined
    expect(dcSourceField?.options).toEqual(buildSavingThrowDcSourceKindOptions())
    expect(SAVING_THROW_DC_SOURCE_KIND_IDS).toEqual(['fixed', 'spellcasting'])
    expect(SAVING_THROW_DC_SOURCE_KIND_IDS.map(getSavingThrowDcSourceKindLabel)).toEqual([
      'Fixed',
      'Spellcasting',
    ])
    const fixedDc = group.fields?.find(
      (field) => 'name' in field && field.name === 'savingThrow.dcSource.dc',
    ) as { label?: string; min?: number; max?: number; defaultValue?: number } | undefined
    expect(fixedDc?.label).toBe(SAVING_THROW_FIXED_DC_LABEL)
    expect(fixedDc?.min).toBe(SAVE_DC_MIN)
    expect(fixedDc?.max).toBe(SAVE_DC_MAX)
    expect(fixedDc?.defaultValue).toBe(DEFAULT_FIXED_SAVE_DC)
  })
})
