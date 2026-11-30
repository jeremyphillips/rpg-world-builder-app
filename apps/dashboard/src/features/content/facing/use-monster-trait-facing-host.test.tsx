import { FormProvider, useForm } from 'react-hook-form'
import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { MonsterFormValues } from '../monsters/lib/monster-form-values'

import { useMonsterTraitFacingHost } from './use-monster-trait-facing-host'

function wrapper(defaultValues: Pick<MonsterFormValues, 'name' | 'traits'>) {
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
})
