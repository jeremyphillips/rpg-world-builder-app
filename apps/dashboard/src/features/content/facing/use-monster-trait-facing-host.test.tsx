import { FormProvider, useForm } from 'react-hook-form'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { MonsterFormValues } from '../monsters/lib/monster-form-values'

import { useMonsterTraitFacingHost } from './use-monster-trait-facing-host'

function wrapper(
  defaultValues: Partial<MonsterFormValues> & Pick<MonsterFormValues, 'name' | 'traits'>,
) {
  return function HostWrapper({ children }: { children: React.ReactNode }) {
    const form = useForm<MonsterFormValues>({ defaultValues: defaultValues as MonsterFormValues })
    return <FormProvider {...form}>{children}</FormProvider>
  }
}

describe('useMonsterTraitFacingHost', () => {
  it('returns undefined when no row is selected', () => {
    const { result } = renderHook(
      () => useMonsterTraitFacingHost({ fieldName: 'traits', selectedIndex: null }),
      {
        wrapper: wrapper({ name: 'Owl', traits: [{ id: 'fly', definitionId: 'flyby' }] }),
      },
    )
    expect(result.current).toBeUndefined()
  })

  it('passes the watched row through without casting to a draft type', () => {
    const traitRow = { id: 'fly', definitionId: 'flyby' as const }
    const { result } = renderHook(
      () => useMonsterTraitFacingHost({ fieldName: 'traits', selectedIndex: 0 }),
      {
        wrapper: wrapper({ name: 'Owl', traits: [traitRow] }),
      },
    )
    expect(result.current).toMatchObject({
      domain: 'trait',
      source: 'draft',
      hostId: 'monster-traits',
      row: traitRow,
      monster: { name: 'Owl' },
    })
  })

  it('still builds a host config for invalid plain objects', () => {
    const traitRow = { notATrait: true }
    const { result } = renderHook(
      () => useMonsterTraitFacingHost({ fieldName: 'traits', selectedIndex: 0 }),
      {
        wrapper: wrapper({ name: 'Owl', traits: [traitRow as never] }),
      },
    )
    expect(result.current?.domain).toBe('trait')
    if (result.current?.domain !== 'trait' || result.current.hostId !== 'monster-traits') return
    expect(result.current.row).toStrictEqual(traitRow)
  })

  it('includes ability scores and challenge rating for save DC context', () => {
    const traitRow = { id: 'burst', definitionId: 'death-burst' as const }
    const wrapperWithHost = wrapper({
      name: 'Balor',
      traits: [traitRow],
      abilityScores: { dex: 20, con: 10, str: 10, int: 10, wis: 10, cha: 10 },
      challengeRating: '10',
      movement: [{ mode: 'walk', feet: 30 }],
    })
    const { result } = renderHook(
      () => useMonsterTraitFacingHost({ fieldName: 'traits', selectedIndex: 0 }),
      { wrapper: wrapperWithHost },
    )
    expect(result.current?.domain).toBe('trait')
    if (result.current?.domain !== 'trait' || result.current.hostId !== 'monster-traits') return
    expect(result.current.monster).toMatchObject({
      abilityScores: { dex: 20, con: 10, str: 10, int: 10, wis: 10, cha: 10 },
      challengeRating: '10',
    })
  })

  it('updates monster save dc inputs when form values change', () => {
    const traitRow = { id: 'burst', definitionId: 'death-burst' as const }
    let setValue: ReturnType<typeof useForm<MonsterFormValues>>['setValue'] | undefined
    function ReactiveWrapper({ children }: { children: React.ReactNode }) {
      const form = useForm<MonsterFormValues>({
        defaultValues: {
          name: 'Balor',
          traits: [traitRow],
          abilityScores: { dex: 10, con: 10, str: 10, int: 10, wis: 10, cha: 10 },
          challengeRating: '0',
          movement: [{ mode: 'walk', feet: 30 }],
        } as MonsterFormValues,
      })
      setValue = form.setValue
      return <FormProvider {...form}>{children}</FormProvider>
    }
    const { result } = renderHook(
      () => useMonsterTraitFacingHost({ fieldName: 'traits', selectedIndex: 0 }),
      { wrapper: ReactiveWrapper },
    )
    expect(result.current?.domain).toBe('trait')
    if (result.current?.domain !== 'trait' || result.current.hostId !== 'monster-traits') return
    expect(result.current.monster.abilityScores?.dex).toBe(10)
    expect(result.current.monster.challengeRating).toBe('0')
    act(() => {
      setValue?.('abilityScores.dex', 20)
      setValue?.('challengeRating', '10')
    })
    expect(result.current.monster).toMatchObject({
      abilityScores: expect.objectContaining({ dex: 20 }),
      challengeRating: '10',
    })
  })
})
