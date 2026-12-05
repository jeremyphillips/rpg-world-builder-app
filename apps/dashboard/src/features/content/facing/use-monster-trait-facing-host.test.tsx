import { buildMonsterAuthoringSaveDcContext } from '@rpg/contracts'
import { FormProvider, useForm } from 'react-hook-form'
import { act, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { MonsterFormValues } from '../monsters/lib/form/monster-form-values'

import {
  monsterTraitFacingHost,
  type MonsterTraitFacingValues,
  resolveMonsterTraitDraftFacing,
} from './domains/trait/resolve-trait-facing'
import { StructuredFacingHostPanel } from './structured-facing-host-panel'
import { useMonsterTraitFacingHost } from './use-monster-trait-facing-host'

const deathBurstAbilityDcTraitRow = {
  id: 'burst',
  definitionId: 'death-burst' as const,
  resolution: {
    selectionMode: 'self' as const,
    areaOfEffect: { shape: 'emanation' as const, radius: { value: 30, unit: 'ft' as const } },
    method: {
      kind: 'saving-throw' as const,
      ability: 'dex' as const,
      dcSource: {
        kind: 'ability' as const,
        reference: { kind: 'ability' as const, ability: 'dex' as const },
        proficient: true,
      },
    },
    effects: [
      {
        id: 'fire',
        kind: 'damage' as const,
        roll: { dice: { count: 9, faces: 6 } },
        damageType: 'fire' as const,
      },
    ],
    outcomes: [
      {
        result: 'failed-save' as const,
        effects: [{ kind: 'effect-reference' as const, effectId: 'fire', amount: 'full' as const }],
      },
      {
        result: 'successful-save' as const,
        effects: [{ kind: 'effect-reference' as const, effectId: 'fire', amount: 'half' as const }],
      },
    ],
  },
}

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
    const formRef: { current: ReturnType<typeof useForm<MonsterFormValues>> | null } = {
      current: null,
    }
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
      formRef.current = form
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
      formRef.current?.setValue('abilityScores.dex', 20)
      formRef.current?.setValue('challengeRating', '10')
    })
    expect(result.current.monster).toMatchObject({
      abilityScores: expect.objectContaining({ dex: 20 }),
      challengeRating: '10',
    })
  })
})

function TraitFacingPreviewPanel() {
  const facing = useMonsterTraitFacingHost({ fieldName: 'traits', selectedIndex: 0 })
  return <StructuredFacingHostPanel facing={facing} />
}

describe('useMonsterTraitFacingHost mounted preview', () => {
  it('updates death burst facing preview when save DC inputs change via setValue', () => {
    const formRef: { current: ReturnType<typeof useForm<MonsterFormValues>> | null } = {
      current: null,
    }
    function Host() {
      const form = useForm<MonsterFormValues>({
        defaultValues: {
          name: 'Balor',
          traits: [deathBurstAbilityDcTraitRow],
          abilityScores: { dex: 10, con: 10, str: 10, int: 10, wis: 10, cha: 10 },
          challengeRating: '0',
          movement: [{ mode: 'walk', feet: 30 }],
        } as MonsterFormValues,
      })
      formRef.current = form
      return (
        <FormProvider {...form}>
          <TraitFacingPreviewPanel />
        </FormProvider>
      )
    }

    const { container } = render(<Host />)
    const preview = () => screen.getByText('Preview').closest('.ui-panel')

    const monsterSlice: MonsterTraitFacingValues = {
      name: 'Balor',
      movement: [{ mode: 'walk', feet: 30 }],
      abilityScores: { dex: 10, con: 10, str: 10, int: 10, wis: 10, cha: 10 },
      challengeRating: '0',
    }
    const initialResolution = resolveMonsterTraitDraftFacing({
      row: deathBurstAbilityDcTraitRow,
      monster: monsterSlice,
    })
    expect(initialResolution.status).toBe('ready')
    if (initialResolution.status !== 'ready') return
    expect(JSON.stringify(initialResolution.document.blocks)).toContain('DC 10')
    expect(buildMonsterAuthoringSaveDcContext(monsterSlice)).toMatchObject({
      abilityScores: expect.objectContaining({ dex: 10 }),
      proficiencyBonus: 2,
    })
    const monsterHost = monsterTraitFacingHost({ monster: monsterSlice })
    expect(monsterHost.host).toBe('monster')
    if (monsterHost.host !== 'monster') return
    expect(monsterHost.saveDcContext).toMatchObject({
      proficiencyBonus: 2,
    })

    expect(preview()).toHaveTextContent(/DC 10/)
    expect(preview()).not.toHaveTextContent(/DC 17/)

    act(() => {
      formRef.current?.setValue('abilityScores.dex', 20)
      formRef.current?.setValue('challengeRating', '10')
    })

    const updatedMonsterSlice: MonsterTraitFacingValues = {
      ...monsterSlice,
      abilityScores: { dex: 20, con: 10, str: 10, int: 10, wis: 10, cha: 10 },
      challengeRating: '10',
    }
    const updatedResolution = resolveMonsterTraitDraftFacing({
      row: deathBurstAbilityDcTraitRow,
      monster: updatedMonsterSlice,
    })
    expect(updatedResolution.status).toBe('ready')
    if (updatedResolution.status !== 'ready') return
    expect(JSON.stringify(updatedResolution.document.blocks)).toContain('DC 17')

    expect(preview()).toHaveTextContent(/DC 17/)
    expect(preview()).not.toHaveTextContent(/DC 10/)
    expect(container).toBeInTheDocument()
  })
})
