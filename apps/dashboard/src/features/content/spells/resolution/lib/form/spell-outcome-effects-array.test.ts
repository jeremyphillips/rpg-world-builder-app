import { describe, expect, it } from 'vitest'

import { spellOutcomeEffectsArray } from './spell-outcome-effects-array'

describe('spellOutcomeEffectsArray library role', () => {
  it('does not expose owner damage menu items that auto-link successful-save references', () => {
    const config = spellOutcomeEffectsArray(0)
    const menu = config.addAction?.menu
    expect(menu?.items).toEqual([])
    expect(menu?.resolveItems).toBeTypeOf('function')

    const resolved = menu!.resolveItems!(
      {
        '../result': 'failed-save',
        '../../../effects': [],
        '../../../methodKind': 'saving-throw',
        '../../../selectionMode': 'targets',
        '../../../attackType': undefined,
        '../../../saveAbility': 'dex',
        '../../../applicationPatternKind': undefined,
        '../../../originDistanceFt': undefined,
        '../../../projectileCount': undefined,
        '../../../projectileUnitLabelSingular': undefined,
        '../../../projectileUnitLabelPlural': undefined,
        '../../../areaOfEffect.shape': undefined,
        '../../../target': {
          kind: 'creature',
          count: 1,
          proximity: { kind: 'distance', distance: { value: 60, unit: 'ft' } },
        },
      },
      [],
    )

    expect(resolved.some((item) => item.id === 'damage')).toBe(false)
    const createDamage = resolved.find((item) => item.id === 'create:damage')
    expect(createDamage).toBeDefined()
    expect(createDamage && 'select' in createDamage && typeof createDamage.select).toBe('function')

    const appended: string[] = []
    const row = (
      createDamage as {
        select: (ctx: {
          getValues: (path: string) => unknown
          append: (path: string, row: Record<string, unknown>) => void
        }) => unknown
      }
    ).select({
      getValues: () => [],
      append: (path) => appended.push(path),
    })

    expect(appended).toEqual(['resolution.effects'])
    expect(row).toMatchObject({ kind: 'effect-reference' })
  })
})
