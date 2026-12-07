import { getMonsterBySlug } from '@rpg/catalog/monsters'
import { TELEPATHY_MILE_FEET } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import {
  buildMonsterInput,
  monsterToFormValues,
  resolveMonsterCreateDefaultValues,
} from '../../form/monster-form-values'
import { buildMonsterTelepathyFormValueSyncs } from '../monster-telepathy-form-value-sync'

describe('buildMonsterTelepathyFormValueSyncs', () => {
  const apply = buildMonsterTelepathyFormValueSyncs()[0]!.apply

  it('sets mile feet when the unit switches to mile', () => {
    expect(
      apply({ communication: { telepathy: 60, telepathyUnit: 'mile' } }, [
        'communication.telepathyUnit',
      ]),
    ).toEqual({
      communication: { telepathy: TELEPATHY_MILE_FEET, telepathyUnit: 'mile' },
    })
  })

  it('clears telepathy when switching from mile to feet', () => {
    expect(
      apply({ communication: { telepathy: TELEPATHY_MILE_FEET, telepathyUnit: 'ft' } }, [
        'communication.telepathyUnit',
      ]),
    ).toEqual({
      communication: { telepathy: undefined, telepathyUnit: 'ft' },
    })
  })

  it('derives mile unit when persisted feet hydrate to one mile', () => {
    expect(
      apply({ communication: { telepathy: TELEPATHY_MILE_FEET, telepathyUnit: 'ft' } }, [
        'communication.telepathy',
      ]),
    ).toEqual({
      communication: { telepathy: TELEPATHY_MILE_FEET, telepathyUnit: 'mile' },
    })
  })

  it('hydrates telepathyUnit from persisted mile feet', () => {
    const seed = getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior')
    const values = monsterToFormValues({
      ...seed,
      communication: { telepathy: TELEPATHY_MILE_FEET },
    })
    expect(values.communication).toEqual({
      telepathy: TELEPATHY_MILE_FEET,
      telepathyUnit: 'mile',
    })
  })

  it('rejects non-preset telepathy on publish after normalize strips telepathyUnit', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'telepathy-test'
    values.communication = { telepathy: 15, telepathyUnit: 'ft' }
    expect(() => buildMonsterInput(values, undefined, 'publish')).toThrow()
  })

  it('no-ops when mile feet already match the mile unit', () => {
    expect(
      apply({ communication: { telepathy: TELEPATHY_MILE_FEET, telepathyUnit: 'mile' } }, [
        'communication.telepathyUnit',
      ]),
    ).toBeUndefined()
  })
})
