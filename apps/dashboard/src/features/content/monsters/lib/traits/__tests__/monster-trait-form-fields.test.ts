import {
  collectActiveFormItemBindings,
  findFormItemBindingConflict,
  type FormItem,
} from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import { monsterTraitDetailFields } from '../monster-trait-form-fields'

const ctx = { damageTypeVocabulary: buildSeedDamageTypeVocabulary() }

const TRAIT_ROW_ADVISORY_DISPLAY = 'monster-row-advisories-traits-0'

function namesOf(items: readonly FormItem[]): string[] {
  const names: string[] = []
  for (const item of items) {
    if ('kind' in item && item.kind === 'display' && 'id' in item && typeof item.id === 'string') {
      names.push(item.id)
    }
    if ('name' in item && typeof item.name === 'string') names.push(item.name)
    if (
      'kind' in item &&
      item.kind === 'dependent' &&
      'controller' in item &&
      item.controller &&
      typeof item.controller === 'object' &&
      'name' in item.controller &&
      typeof item.controller.name === 'string'
    ) {
      names.push(item.controller.name)
    }
    if (
      'kind' in item &&
      item.kind === 'dependent' &&
      'dependents' in item &&
      item.dependents &&
      typeof item.dependents === 'object' &&
      'fields' in item.dependents &&
      Array.isArray(item.dependents.fields)
    ) {
      names.push(...namesOf(item.dependents.fields))
    }
    if (
      'kind' in item &&
      item.kind === 'slot' &&
      'boundNames' in item &&
      Array.isArray(item.boundNames)
    ) {
      names.push(...item.boundNames)
    }
    if ('fields' in item && Array.isArray(item.fields)) names.push(...namesOf(item.fields))
    if ('start' in item && item.start && typeof item.start === 'object' && 'name' in item.start) {
      if (typeof item.start.name === 'string') names.push(item.start.name)
    }
    if ('end' in item && item.end && typeof item.end === 'object' && 'name' in item.end) {
      if (typeof item.end.name === 'string') names.push(item.end.name)
    }
  }
  return names
}

function traitNames(row: unknown) {
  const fields = monsterTraitDetailFields({
    row,
    advisories: [],
    rowPath: 'traits.0',
    monsterName: 'Owl',
    ctx,
  })
  const bindings = collectActiveFormItemBindings(fields, { traits: [row] }, 'traits.0')
  expect(findFormItemBindingConflict(bindings), `Trait row ${JSON.stringify(row)}`).toBeUndefined()
  return namesOf(fields)
}

describe('monsterTraitDetailFields', () => {
  it('keeps a custom description immediately after the advisory', () => {
    const names = traitNames({
      id: 'note',
      kind: 'custom',
      name: 'Note',
      description: 'Custom.',
    })
    expect(names.slice(0, 3)).toEqual([
      TRAIT_ROW_ADVISORY_DISPLAY,
      'formAvailability',
      'onlyInFormIds',
    ])
    expect(names).toContain('description')
    expect(names).not.toContain('savingThrow')
  })

  it('exposes save trait resolution authoring fields', () => {
    const names = traitNames({
      id: 'glare',
      kind: 'save',
      name: 'Fell Glare',
      resolution: { method: { kind: 'saving-throw', ability: 'wis' } },
    })
    expect(names).not.toContain('name')
    expect(names).toContain('resolution.method.ability')
    expect(names).toContain('details')
  })

  it('binds light sensitivity roll targets as declarative chips', () => {
    const names = traitNames({
      id: 'light',
      kind: 'template',
      templateId: 'light-sensitivity',
      config: { exposureKind: 'sunlight', rollTargets: ['attack'] },
    })
    expect(names).toContain('config.rollTargets')
    expect(names).not.toContain('lightSensitivityRollTargets')
  })

  it('puts template supplemental prose after legendary-resistance uses', () => {
    const names = traitNames({
      id: 'legend',
      templateId: 'legendary-resistance',
      config: { uses: { normal: 3 } },
    })
    expect(names[0]).toBe(TRAIT_ROW_ADVISORY_DISPLAY)
    expect(names).toContain('config.uses.normal')
    expect(names.at(-1)).toBe('details')
    expect(names.indexOf('config.uses.normal')).toBeLessThan(names.indexOf('details'))
  })

  it('puts a fixed preset preview before the advisory without a name override field', () => {
    const names = traitNames({ id: 'fly', definitionId: 'flyby' })
    expect(names[0]).toBe(TRAIT_ROW_ADVISORY_DISPLAY)
    expect(names).toEqual([TRAIT_ROW_ADVISORY_DISPLAY, 'formAvailability', 'onlyInFormIds'])
  })

  it('exposes fear-aura locked-sentence DC fields on method', () => {
    const names = traitNames({ id: 'fear', definitionId: 'fear-aura' })
    expect(names).toContain('method.dcSource.kind')
    expect(names).toContain('method.dcSource.dc')
    expect(names).not.toContain('method.ability')
  })

  it('exposes death-burst resolution authoring fields', () => {
    const names = traitNames({ id: 'burst', definitionId: 'death-burst' })
    expect(names).toContain('resolution')
    expect(names).toContain('resolution.method.ability')
    expect(names.some((name) => name.startsWith('resolution.method.dcSource'))).toBe(true)
    expect(names).toContain('resolution.areaOfEffect.shape')
    expect(names).toContain('resolution.occupantRequirements')
    expect(names).toContain('resolution.outcomes.0.effects')
    expect(names).toContain('resolution.outcomes.1.effects')
    expect(names).toContain('_traitPresetResolutionSharedOutcomeAdd')
    expect(names).toContain('_traitPresetResolutionSharedOutcomeSection')
  })

  it('keeps water-breathing duration behind the toggle until it is enabled', () => {
    expect(traitNames({ id: 'water', definitionId: 'water-breathing' })).toEqual([
      TRAIT_ROW_ADVISORY_DISPLAY,
      'formAvailability',
      'onlyInFormIds',
      'outsideWaterBreathToggle',
    ])
    expect(
      traitNames({
        id: 'water',
        definitionId: 'water-breathing',
        outsideWaterBreathAmount: 1,
        outsideWaterBreathUnit: 'hour',
      }),
    ).toEqual([
      TRAIT_ROW_ADVISORY_DISPLAY,
      'formAvailability',
      'onlyInFormIds',
      'outsideWaterBreathToggle',
      'outsideWaterBreathAmount',
      'outsideWaterBreathUnit',
    ])
  })
})
