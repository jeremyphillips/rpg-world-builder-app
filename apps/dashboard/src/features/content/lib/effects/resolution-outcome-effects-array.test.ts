import { describe, expect, it } from 'vitest'

import {
  resolutionOutcomeEffectsArray,
  scopedOutcomeLibraryPath,
} from './resolution-outcome-effects-array'
import { EFFECT_DAMAGE_LABEL } from './effect-authoring-copy'

describe('scopedOutcomeLibraryPath', () => {
  it('prefixes row-relative libraries under embedded trait save rows', () => {
    expect(
      scopedOutcomeLibraryPath(
        'traits.0.resolution.outcomes.0.effects.0',
        'resolution.effects',
        'resolution.outcomes.0.effects',
      ),
    ).toBe('traits.0.resolution.effects')
  })

  it('leaves absolute monster save library paths unchanged', () => {
    expect(
      scopedOutcomeLibraryPath(
        'actions.0.resolution.outcomes.0.effects.0',
        'actions.0.resolution.effects',
        'resolution.outcomes.0.effects',
      ),
    ).toBe('actions.0.resolution.effects')
  })
})

describe('resolutionOutcomeEffectsArray owner linkage', () => {
  it('appends a successful-save none reference when owner damage is added', () => {
    const successPath = 'resolution.outcomes.1.effects'
    const failedPath = 'resolution.outcomes.0.effects'
    const libraryPath = 'resolution.effects'
    const outcomesPath = 'resolution.outcomes'

    const config = resolutionOutcomeEffectsArray({
      name: failedPath,
      listPath: failedPath,
      libraryPath,
      outcomesPath,
      inlineKinds: ['condition', 'note'],
      references: {
        role: 'owner',
        linked: [{ path: successPath, amount: 'none' }],
      },
    })

    if (config.addAction === false) return
    expect(config.addAction).toBeDefined()
    const addAction = config.addAction!
    const damageItem = addAction.menu?.items?.find(
      (item: { id: string; label: string }) =>
        item.id === 'damage' && item.label === EFFECT_DAMAGE_LABEL,
    )
    expect(damageItem).toBeDefined()
    expect(damageItem && 'select' in damageItem && typeof damageItem.select).toBe('function')

    const library: Record<string, unknown>[] = []
    const successEffects: Record<string, unknown>[] = []
    const failedEffects: Record<string, unknown>[] = []

    const ownerReference = (
      damageItem as unknown as {
        select: (ctx: {
          getValues: (path: string) => unknown
          append: (path: string, row: Record<string, unknown>) => void
          rows: unknown[]
        }) => unknown
      }
    ).select({
      getValues: (path: string) => {
        if (path === libraryPath) return library
        if (path === successPath) return successEffects
        if (path === outcomesPath) {
          return [
            { result: 'failed-save', effects: failedEffects },
            { result: 'successful-save', effects: successEffects },
          ]
        }
        return undefined
      },
      append: (path: string, row: Record<string, unknown>) => {
        if (path === libraryPath) library.push(row)
        else if (path === successPath) successEffects.push(row)
        else if (path === failedPath) failedEffects.push(row)
      },
      rows: [],
    })

    expect(library).toHaveLength(1)
    expect(library[0]).toMatchObject({ kind: 'damage' })
    const effectId = library[0]?.id
    expect(typeof effectId).toBe('string')

    expect(ownerReference).toMatchObject({
      kind: 'effect-reference',
      effectId,
      amount: 'full',
    })

    expect(successEffects).toEqual([{ kind: 'effect-reference', effectId, amount: 'none' }])
  })

  it('uses sr-only damage amount label on linked successful-save reference rows', () => {
    const config = resolutionOutcomeEffectsArray({
      name: 'resolution.outcomes.1.effects',
      listPath: 'resolution.outcomes.1.effects',
      libraryPath: 'resolution.effects',
      inlineKinds: ['condition', 'note'],
      references: { role: 'linked', amounts: ['none', 'half', 'full'] },
    })
    const amountField = config.fields?.find((field) => 'name' in field && field.name === 'amount')
    expect(amountField).toMatchObject({ labelVisibility: 'srOnly', type: 'select' })
  })
})
