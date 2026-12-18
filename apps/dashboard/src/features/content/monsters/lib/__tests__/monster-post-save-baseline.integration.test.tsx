/**
 * @vitest-environment jsdom
 */
import { act, useEffect } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { FormProvider, useForm, type DefaultValues, type UseFormReturn } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { FormValueSyncEffects, registerFormSessionBaseline, useFormBodyUnsaved } from '@rpg/ui/form'

import { makeContentFormCtx } from '../../../lib/fixtures/content-form-ctx'
import { createSaveTraitRow } from '../../../lib/creature-traits/creature-trait-add-menu'
import { MonsterTraitsEditor } from '../../components/form/traits/traits-editor'
import { buildFormSaveLifecyclePathDivergenceReport } from '../../../lib/forms/save-diagnostics/form-save-lifecycle-divergence.lib'
import { persistContentEditUpdate } from '../../../lib/forms/shells/edit/content-edit-persist.lib'
import { endContentFormPersistAcknowledgedResetEpoch } from '../../../lib/forms/shells/submit/content-form-persist-baseline-reset.lib'
import { monsterFormDef } from '../form/monster-form-def'
import { monsterFormTestValues } from '../form/__tests__/fixtures/monster-form-test-values'
import {
  buildMonsterInput,
  monsterToFormValues,
  type MonsterFormValues,
} from '../form/monster-form-values'

function UnsavedProbe() {
  const unsaved = useFormBodyUnsaved()
  return <output data-testid="has-unsaved">{String(unsaved)}</output>
}

function MonsterPersistHarness({
  defaultValues,
  onReady,
}: {
  defaultValues: DefaultValues<MonsterFormValues>
  onReady: (form: UseFormReturn<MonsterFormValues>) => void
}) {
  const formCtx = makeContentFormCtx()
  const form = useForm<MonsterFormValues>({ defaultValues })
  useEffect(() => {
    registerFormSessionBaseline(form, defaultValues)
    onReady(form)
  }, [defaultValues, form, onReady])
  const valueSyncs = monsterFormDef.valueSyncs!(formCtx)
  return (
    <FormProvider {...form}>
      <FormValueSyncEffects valueSyncs={valueSyncs} />
      <MonsterTraitsEditor ctx={formCtx} />
      <UnsavedProbe />
    </FormProvider>
  )
}

describe('monster post-save session baseline', () => {
  it('stays clean after persist reset for sizes toggle and save trait', async () => {
    const layoutCtx = { armorClassRules: undefined }
    const daggerId = 'srd-cc-5.2.1:dagger'
    const entity = {
      id: 'monster-qa',
      catalogLayer: 'homebrew' as const,
      name: 'QA monster',
      sizes: ['small'] as const,
      creatureType: 'humanoid',
      alignment: 'n' as const,
      abilityScores: { str: 8, dex: 12, con: 10, int: 8, wis: 8, cha: 8 },
      armorClass: {},
      hitPoints: { kind: 'hit-dice' as const, count: 1 },
      movement: { walk: 30 },
      communication: {},
      challengeRating: '0' as const,
      proficiencies: {
        savingThrows: [],
        skills: [],
        languages: [],
        weapons: { fixed: [daggerId], groups: [], properties: [] },
      },
      defenses: {
        vulnerabilities: [],
        resistances: [],
        immunities: [],
        conditionImmunities: [],
      },
      equipment: [
        {
          entryId: 'dagger',
          equipmentId: daggerId,
          quantity: 1,
          equipped: true,
        },
      ],
      traits: [],
      actions: [{ id: 'dagger', kind: 'weapon', equipmentEntryId: 'dagger' }],
      bonusActions: [],
      reactions: [],
    }

    const baselineValues = monsterToFormValues(entity as never, layoutCtx)
    let formRef: UseFormReturn<MonsterFormValues> | null = null

    render(
      <MonsterPersistHarness
        defaultValues={baselineValues}
        onReady={(form) => {
          formRef = form
        }}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })

    const form = formRef!
    const saveTrait = {
      ...createSaveTraitRow('qa-save'),
      name: 'QA P0 Harness Trait',
      resolution: {
        ...(createSaveTraitRow('qa-save').resolution as object),
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: {
            kind: 'ability',
            reference: { kind: 'ability', ability: 'con' },
            proficient: true,
          },
        },
      },
    }

    await act(async () => {
      form.setValue('sizes', ['small', 'medium'], { shouldDirty: true })
      form.setValue('traits', [saveTrait as MonsterFormValues['traits'][number]], {
        shouldDirty: true,
      })
    })

    expect(screen.getByTestId('has-unsaved')).toHaveTextContent('true')

    const draft = form.getValues()
    const wire = buildMonsterInput(draft, { entity: entity as never }, 'draft')
    const saved = {
      ...entity,
      ...wire,
      id: entity.id,
      catalogLayer: entity.catalogLayer,
    }

    const persistingRef = { current: 0 }
    await act(async () => {
      persistingRef.current += 1
      await persistContentEditUpdate({
        def: monsterFormDef,
        entity: entity as never,
        campaignId: 'camp',
        layoutCtx: layoutCtx as never,
        wireInput: wire as Record<string, unknown>,
        form,
        mutation: { mutateAsync: vi.fn().mockResolvedValue(saved) },
        queryClient: { setQueryData: vi.fn() } as never,
        setOverlayBaseline: vi.fn(),
        validationIntent: 'draft',
        isAttemptCurrent: () => true,
      })
      persistingRef.current -= 1
      endContentFormPersistAcknowledgedResetEpoch(form)
    })

    await act(async () => {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve())
      })
    })

    await waitFor(() => {
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })

    const sessionBaseline = monsterToFormValues(saved as never, layoutCtx)
    await waitFor(() => {
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })
    const divergence = buildFormSaveLifecyclePathDivergenceReport({
      baseline: sessionBaseline,
      settledLive: form.getValues(),
    })
    expect(divergence, JSON.stringify(divergence.slice(0, 5))).toEqual([])
  })
})
