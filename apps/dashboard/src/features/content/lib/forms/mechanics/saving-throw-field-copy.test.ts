import { describe, expect, it } from 'vitest'

import {
  DEFAULT_FIXED_SAVE_DC,
  SAVE_DC_MAX,
  SAVE_DC_MIN,
  SAVE_METHOD_DC_SOURCE_KIND_IDS,
  getSaveMethodDcSourceKindLabel,
} from '@rpg/contracts'

import {
  SAVING_THROW_ABILITY_HINT,
  SAVING_THROW_ABILITY_LABEL,
  SAVING_THROW_FIXED_DC_LABEL,
  SAVING_THROW_SECTION_LEGEND,
} from './saving-throw-field-copy'
import { buildSaveMethodDcSourceKindOptions } from './ability-source-kind-field'
import { savingThrowFieldGroup } from './saving-throw-field-group'
describe('saving-throw-field-copy', () => {
  it('matches the optional saving-throw field group chrome', () => {
    const group = savingThrowFieldGroup({ renderCastingAbility: () => null })
    expect(group.heading?.label).toBe(SAVING_THROW_SECTION_LEGEND)
  })

  it('exposes canonical save method DC source options on the composer', () => {
    expect(SAVE_METHOD_DC_SOURCE_KIND_IDS).toContain('caster')
    expect(buildSaveMethodDcSourceKindOptions().map((option) => option.label)).toContain(
      getSaveMethodDcSourceKindLabel('caster'),
    )
  })

  it('wires prose save configuration under savingThrow.method', () => {
    const group = savingThrowFieldGroup({ renderCastingAbility: () => null })
    const configGroup = group.fields?.find(
      (field) =>
        'kind' in field &&
        field.kind === 'group' &&
        'fields' in field &&
        Array.isArray(field.fields) &&
        field.fields.some(
          (child) => 'name' in child && child.name === 'savingThrow.method.ability',
        ),
    )
    expect(configGroup).toBeDefined()
    expect(SAVING_THROW_ABILITY_LABEL).toBe('Target ability')
    expect(SAVING_THROW_ABILITY_HINT).toBe('The ability the target uses for the save.')
    expect(SAVING_THROW_FIXED_DC_LABEL).toBe('Save DC')
    expect(SAVE_DC_MIN).toBe(1)
    expect(SAVE_DC_MAX).toBe(40)
    expect(DEFAULT_FIXED_SAVE_DC).toBe(15)
  })
})
