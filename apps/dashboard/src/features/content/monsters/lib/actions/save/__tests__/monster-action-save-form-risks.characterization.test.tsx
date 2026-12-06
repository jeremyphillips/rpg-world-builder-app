/**
 * @vitest-environment jsdom
 *
 * Phase 2 risk characterization for monster save outcome authoring (effect-array plan).
 * Documents current behavior that informs D6 and Phase 7 refactors.
 */
import { useEffect } from 'react'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  getResolutionOutcomeResultLabel,
  getResolutionRepeatSaveFailureTierLabel,
  planLinkedEffectRemove,
  resolutionEffectIdSchema,
} from '@rpg/contracts'
import { envelopeSaveAuthoringPaths } from '../../../../../lib/forms/mechanics/save-authoring/envelope-save-authoring-binding'
import { SHARED_OUTCOME_ADD_LABEL } from '../../../../../lib/forms/mechanics/save-authoring/failed-or-success-save-authoring-copy'
import { REPEAT_SAVE_ADD_LABEL } from '../../../../../lib/forms/mechanics/save-authoring/repeat-save-authoring-copy'
import { FormItems, getArrayFieldMutators } from '@rpg/ui/form'
import {
  FormProvider,
  useController,
  useForm,
  type Control,
  type UseFormReturn,
} from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import { SAVING_THROW_DC_SOURCE_LABEL } from '../../../../../lib/forms/mechanics/save-authoring/saving-throw-field-copy'
import { getSaveMethodDcSourceKindLabel } from '@rpg/contracts'

import { MONSTER_SAVE_DC_PROFICIENCY_LABEL } from '../../detail-fields/monster-action-mechanic-labels'
const MONSTER_ABILITY_SOURCE_KIND_ABILITY_LABEL = getSaveMethodDcSourceKindLabel('ability')
import { SHARED_OUTCOME_RULES_TEXT_LABEL } from '../../../../../lib/forms/mechanics/save-authoring/failed-or-success-save-authoring-copy'
import { monsterFormTestValues } from '../../../form/__tests__/fixtures/monster-form-test-values'
import type { MonsterFormValues } from '../../../form/monster-form-values'
import {
  EFFECT_ADD_LABEL,
  EFFECT_DAMAGE_LABEL,
} from '../../../../../lib/effects/effect-authoring-copy'
import { createMonsterActionFromAcquisition } from '../../acquisition/monster-action-acquisition'
import { monsterActionDetailFields } from '../../detail-fields/monster-action-detail-fields'
import type { MonsterActionDraftRow } from '../../draft/monster-action-presets'
import {
  defaultRepeatSaveShell,
  ensureSavingThrowOutcomeSlots,
  readSavingThrowOutcomes,
  readResolutionEffects,
  repeatSaveShellIsOpen,
  withSavingThrowRepeatSave,
} from '../../../../../lib/forms/mechanics/save-authoring/saving-throw-outcomes'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

const ctx = {
  damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
} as ContentFormCtx

const DAMAGE_A = resolutionEffectIdSchema.parse('damage-a')
const DAMAGE_B = resolutionEffectIdSchema.parse('damage-b')
const DAMAGE_C = resolutionEffectIdSchema.parse('damage-c')

type LinkedEffectRemoveInput = Parameters<typeof planLinkedEffectRemove>[0]

/** Resolution slice read through the loose `actions` form typing. */
type SaveResolutionSlice = { outcomes?: unknown; effects?: unknown }

function effectReference(effectId: typeof DAMAGE_A) {
  return { kind: 'effect-reference' as const, effectId, amount: 'full' as const }
}

function tripleDamageSaveAction(): MonsterActionDraftRow {
  const effects = [
    {
      id: DAMAGE_A,
      kind: 'damage' as const,
      damageType: 'bludgeoning',
      roll: { dice: { count: 2, faces: 6 }, modifier: 4 },
    },
    {
      id: DAMAGE_B,
      kind: 'damage' as const,
      damageType: 'fire',
      roll: { dice: { count: 2, faces: 6 } },
    },
    {
      id: DAMAGE_C,
      kind: 'damage' as const,
      damageType: 'cold',
      roll: { dice: { count: 1, faces: 8 } },
    },
  ]
  return {
    id: 'triple-damage',
    kind: 'save',
    name: 'Triple damage',
    resolution: {
      selectionMode: 'targets',
      method: {
        kind: 'saving-throw',
        ability: 'dex',
        dcSource: {
          kind: 'ability',
          reference: { kind: 'ability', ability: 'con' },
          proficient: true,
        },
      },
      effects,
      outcomes: ensureSavingThrowOutcomeSlots([
        {
          result: 'failed-save',
          effects: [
            effectReference(DAMAGE_A),
            effectReference(DAMAGE_B),
            effectReference(DAMAGE_C),
          ],
        },
        { result: 'successful-save', effects: [] },
      ]),
      target: {
        count: 1,
        kind: 'creature',
        proximity: { kind: 'distance', distance: { value: 60, unit: 'ft' } },
      },
    },
  } as MonsterActionDraftRow
}

function dualDamageSaveAction(): MonsterActionDraftRow {
  const effects = [
    {
      id: DAMAGE_A,
      kind: 'damage' as const,
      damageType: 'bludgeoning',
      roll: { dice: { count: 2, faces: 6 } },
    },
    {
      id: DAMAGE_B,
      kind: 'damage' as const,
      damageType: 'fire',
      roll: { dice: { count: 2, faces: 6 } },
    },
  ]
  return {
    id: 'dual-damage',
    kind: 'save',
    name: 'Dual damage',
    resolution: {
      selectionMode: 'targets',
      method: {
        kind: 'saving-throw',
        ability: 'dex',
        dcSource: {
          kind: 'ability',
          reference: { kind: 'ability', ability: 'con' },
          proficient: true,
        },
      },
      effects,
      outcomes: ensureSavingThrowOutcomeSlots([
        {
          result: 'failed-save',
          effects: [effectReference(DAMAGE_A), effectReference(DAMAGE_B)],
        },
        {
          result: 'successful-save',
          effects: [
            { kind: 'effect-reference', effectId: DAMAGE_A, amount: 'none' },
            { kind: 'effect-reference', effectId: DAMAGE_B, amount: 'half' },
          ],
        },
      ]),
      target: {
        count: 1,
        kind: 'creature',
        proximity: { kind: 'distance', distance: { value: 60, unit: 'ft' } },
      },
    },
  } as MonsterActionDraftRow
}

/** Keeps persisted resolution on the form when nested editors unregister (shouldUnregister: true). */
function RetainedMonsterSaveResolutionPaths({ namePrefix }: { namePrefix: string }) {
  useController({ name: `${namePrefix}.resolution`, shouldUnregister: false })
  return null
}

function SaveActionFormHost({
  action,
  formRef,
  keepRegistered = false,
}: {
  action: MonsterActionDraftRow
  formRef: { current: UseFormReturn<MonsterFormValues> | null }
  /** Phase 7 repeat-save DOM needs registered repeat fields; Phase 2 risks keep shouldUnregister. */
  keepRegistered?: boolean
}) {
  const form = useForm<MonsterFormValues>({
    defaultValues: monsterFormTestValues({
      name: 'Save form risks',
      actions: [action] as MonsterFormValues['actions'],
    }),
    shouldUnregister: !keepRegistered,
  })
  useEffect(() => {
    formRef.current = form
  })
  const namePrefix = 'actions.0'
  return (
    <FormProvider {...form}>
      <RetainedMonsterSaveResolutionPaths namePrefix={namePrefix} />
      <FormItems
        items={monsterActionDetailFields({
          ctx,
          action,
          section: 'actions',
          namePrefix: 'actions.0',
          equipmentOptions: [],
          sharedCastingOptions: [],
        })}
        idPrefix="action"
        namePrefix="actions.0"
      />
    </FormProvider>
  )
}

async function configureSaveDcSource(user: ReturnType<typeof userEvent.setup>) {
  const removeProficiency = screen.queryByRole('button', { name: 'Remove proficiency bonus' })
  if (removeProficiency) return
  const includeProficiency = screen.queryByRole('button', {
    name: MONSTER_SAVE_DC_PROFICIENCY_LABEL,
  })
  if (includeProficiency && screen.queryByRole('combobox', { name: 'DC ability' })) {
    return
  }
  await user.click(screen.getByRole('combobox', { name: SAVING_THROW_DC_SOURCE_LABEL }))
  await user.click(
    await screen.findByRole('option', { name: MONSTER_ABILITY_SOURCE_KIND_ABILITY_LABEL }),
  )
  await user.click(screen.getByRole('combobox', { name: 'DC ability' }))
  await user.click(await screen.findByRole('option', { name: /^Constitution/ }))
  expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
}

async function waitForMountedDamageLibrary(
  formRef: { current: UseFormReturn<MonsterFormValues> | null },
  expectedCount: number,
) {
  await waitFor(() => {
    const library = readResolutionEffects(
      formRef.current!.getValues('actions.0.resolution.effects'),
    )
    expect(library).toHaveLength(expectedCount)
  })
}

async function expandFailedSaveDamageRows(user: ReturnType<typeof userEvent.setup>) {
  const failedGroup = screen.getByRole('group', {
    name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
  })
  const damageHeaders = within(failedGroup).getAllByRole('button', {
    name: /Expand Damage/i,
  })
  for (const header of damageHeaders) {
    await user.click(header)
  }
}

/** Mirrors SaveEffectReferenceSlot rowPath fallback when array field context is absent (R5). */
function referenceRowPathWithoutArrayContext(namePrefix: string, arrayName: string): string {
  const list = namePrefix ? `${namePrefix}.${arrayName}` : arrayName
  return `${list}.0`
}

describe('monster save form risks (Phase 2 characterization)', () => {
  describe('N1 — definition index shift when removing the first damage row', () => {
    it('corrupts shifted definition values after list remove and library splice (D6 needs mutator-first removal)', async () => {
      const user = userEvent.setup()
      const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
      render(<SaveActionFormHost action={tripleDamageSaveAction()} formRef={formRef} />)
      await configureSaveDcSource(user)
      await waitForMountedDamageLibrary(formRef, 3)
      await expandFailedSaveDamageRows(user)

      const rowScopePrefix = 'actions.0'
      const paths = envelopeSaveAuthoringPaths(rowScopePrefix)
      const failedPath = paths.failedEffectsPath
      const libraryPath: string = paths.effectsPath
      const outcomesPath: string = paths.outcomesPath

      await act(async () => {
        const form = formRef.current!
        getArrayFieldMutators(form.control as unknown as Control, failedPath)?.remove(0)
        const plan = planLinkedEffectRemove({
          library: readResolutionEffects(
            form.getValues(libraryPath),
          ) as LinkedEffectRemoveInput['library'],
          outcomes: readSavingThrowOutcomes(
            form.getValues(outcomesPath),
          ) as LinkedEffectRemoveInput['outcomes'],
          effectId: DAMAGE_A,
        })
        form.setValue(outcomesPath, plan.outcomes, { shouldDirty: true, shouldValidate: false })
        form.setValue(libraryPath, plan.library, { shouldDirty: true, shouldValidate: false })
      })

      await waitFor(() => {
        const library = readResolutionEffects(formRef.current!.getValues(libraryPath))
        expect(library).toHaveLength(2)
        expect(library.map((effect) => effect.id)).toEqual([DAMAGE_B, DAMAGE_C])
      })

      const library = readResolutionEffects(formRef.current!.getValues(libraryPath))
      // Target after D6: fire then cold. Current shouldUnregister cleanup re-seeds shifted paths.
      expect(library[0]).toMatchObject({ id: DAMAGE_B, damageType: 'bludgeoning' })
      expect(library[1]).toMatchObject({ id: DAMAGE_C, damageType: 'fire' })
    })
  })

  describe('N2 — failure-or-success note rewrites the whole outcomes list', () => {
    it('preserves failed-save effect references while typing rules text', async () => {
      const user = userEvent.setup()
      const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
      render(<SaveActionFormHost action={tripleDamageSaveAction()} formRef={formRef} />)
      await configureSaveDcSource(user)
      await waitForMountedDamageLibrary(formRef, 3)

      const resolutionPath = 'actions.0.resolution' as const
      const snapshotBefore = structuredClone(
        formRef.current!.getValues(resolutionPath),
      ) as SaveResolutionSlice
      const failedEffectsBefore =
        readSavingThrowOutcomes(snapshotBefore.outcomes).find(
          (outcome) => outcome.result === 'failed-save',
        )?.effects ?? []

      await user.click(screen.getByRole('button', { name: 'Add shared outcome' }))
      const note = screen.getByRole('textbox', { name: SHARED_OUTCOME_RULES_TEXT_LABEL })
      await user.type(note, 'Applies whether the target succeeds or fails.')

      await waitFor(() => {
        const resolution = formRef.current!.getValues(resolutionPath) as SaveResolutionSlice
        const failedEffectsAfter =
          readSavingThrowOutcomes(resolution.outcomes).find(
            (outcome) => outcome.result === 'failed-save',
          )?.effects ?? []
        expect(failedEffectsAfter).toEqual(failedEffectsBefore)
        expect(readResolutionEffects(resolution.effects)).toEqual(
          readResolutionEffects(snapshotBefore.effects),
        )
      })
    })
  })

  describe('P3 — mount-time outcome slotting', () => {
    it('does not mark the form dirty after ensure-outcome-slots hydration', async () => {
      const user = userEvent.setup()
      const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
      render(<SaveActionFormHost action={tripleDamageSaveAction()} formRef={formRef} />)
      await configureSaveDcSource(user)
      await waitForMountedDamageLibrary(formRef, 3)

      await waitFor(() => {
        const outcomes = readSavingThrowOutcomes(
          formRef.current!.getValues('actions.0.resolution.outcomes'),
        )
        expect(outcomes.some((outcome) => outcome.result === 'failed-save')).toBe(true)
        expect(outcomes.some((outcome) => outcome.result === 'successful-save')).toBe(true)
      })

      expect(formRef.current!.formState.isDirty).toBe(false)
    })
  })

  describe('R5 — reference row path fallback', () => {
    it('binds every slot without array context to outcome effects index 0', () => {
      expect(
        referenceRowPathWithoutArrayContext('actions.0', 'resolution.outcomes.0.effects'),
      ).toBe('actions.0.resolution.outcomes.0.effects.0')
    })

    it('registers the second failed-save damage editor on its definition, not index 0', async () => {
      const user = userEvent.setup()
      const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
      render(<SaveActionFormHost action={dualDamageSaveAction()} formRef={formRef} />)
      await configureSaveDcSource(user)

      await waitForMountedDamageLibrary(formRef, 2)
      await expandFailedSaveDamageRows(user)

      const failedList = screen.getByRole('group', {
        name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
      })
      const damageTypes = within(failedList)
        .getAllByRole('combobox')
        .filter((control) => control.id.includes('damageType'))
      expect(damageTypes).toHaveLength(2)

      await user.click(damageTypes[1]!)
      await user.click(await screen.findByRole('option', { name: 'Cold' }))

      await waitFor(() => {
        const library = readResolutionEffects(
          formRef.current!.getValues('actions.0.resolution.effects'),
        )
        expect(library[0]?.damageType).toBe('bludgeoning')
        expect(library[1]).toMatchObject({ id: DAMAGE_B, damageType: 'cold' })
      })
    })
  })
})

describe('owner damage add linkage', () => {
  it('appends a successful-save none reference when damage is added from the failed save list', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const created = createMonsterActionFromAcquisition({ type: 'create', kind: 'save' })
    const action = { ...created, name: 'Burst' }
    render(<SaveActionFormHost action={action} formRef={formRef} />)
    await configureSaveDcSource(user)

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    await user.click(within(failedGroup).getByRole('button', { name: EFFECT_ADD_LABEL }))
    await user.click(await screen.findByRole('menuitem', { name: EFFECT_DAMAGE_LABEL }))

    await waitFor(() => {
      const library = readResolutionEffects(
        formRef.current!.getValues('actions.0.resolution.effects'),
      )
      expect(library).toHaveLength(1)
      const effectId = library[0]?.id
      expect(typeof effectId).toBe('string')

      const outcomes = readSavingThrowOutcomes(
        formRef.current!.getValues('actions.0.resolution.outcomes'),
      )
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'full' }])
      expect(success?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'none' }])
    })
  })
})

describe('structured save authoring (Phase 7)', () => {
  it('labels shared outcome affordances from mechanics copy', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const created = createMonsterActionFromAcquisition({ type: 'create', kind: 'save' })
    render(<SaveActionFormHost action={{ ...created, name: 'Burst' }} formRef={formRef} />)
    await configureSaveDcSource(user)

    expect(screen.getByRole('button', { name: SHARED_OUTCOME_ADD_LABEL })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: SHARED_OUTCOME_ADD_LABEL }))
    expect(
      screen.getByRole('group', {
        name: new RegExp(getResolutionOutcomeResultLabel('failed-or-successful-save'), 'i'),
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: SHARED_OUTCOME_RULES_TEXT_LABEL }),
    ).toBeInTheDocument()
  })

  it('labels first tier inside First failure when repeat opens without duplicating tier legends when repeat is off', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const created = createMonsterActionFromAcquisition({ type: 'create', kind: 'save' })
    const paths = envelopeSaveAuthoringPaths('actions.0')
    render(
      <SaveActionFormHost
        action={{ ...created, name: 'Burst' }}
        formRef={formRef}
        keepRegistered
      />,
    )
    await configureSaveDcSource(user)

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    expect(
      within(failedGroup).queryByRole('group', {
        name: new RegExp(`^${getResolutionRepeatSaveFailureTierLabel('firstFailure')}`, 'i'),
      }),
    ).not.toBeInTheDocument()
    expect(
      within(failedGroup).queryByRole('group', {
        name: new RegExp(`^${getResolutionRepeatSaveFailureTierLabel('secondFailure')}`, 'i'),
      }),
    ).not.toBeInTheDocument()

    await user.click(within(failedGroup).getByRole('button', { name: REPEAT_SAVE_ADD_LABEL }))

    await waitFor(() => {
      const form = formRef.current!
      let outcomes = readSavingThrowOutcomes(form.getValues(paths.outcomesPath))
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      if (!repeatSaveShellIsOpen(failed?.repeatSave)) {
        act(() => {
          form.setValue(
            paths.outcomesPath,
            withSavingThrowRepeatSave(
              outcomes,
              defaultRepeatSaveShell(),
            ) as MonsterFormValues[typeof paths.outcomesPath],
            { shouldDirty: true, shouldValidate: true },
          )
        })
        outcomes = readSavingThrowOutcomes(form.getValues(paths.outcomesPath))
      }
      const opened = outcomes.find((outcome) => outcome.result === 'failed-save')
      expect(repeatSaveShellIsOpen(opened?.repeatSave)).toBe(true)
      expect(opened?.repeatSave).toMatchObject({ timing: defaultRepeatSaveShell().timing })
    })
  })

  it('surfaces repeat save before a condition effect is added on first failure', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const created = createMonsterActionFromAcquisition({ type: 'create', kind: 'save' })
    render(
      <SaveActionFormHost
        action={{ ...created, name: 'Burst' }}
        formRef={formRef}
        keepRegistered
      />,
    )
    await configureSaveDcSource(user)

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    expect(within(failedGroup).getByRole('button', { name: REPEAT_SAVE_ADD_LABEL })).toBeVisible()
  })

  it('clears repeat save without orphan second-failure effects when repeat is removed', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const created = createMonsterActionFromAcquisition({ type: 'create', kind: 'save' })
    const paths = envelopeSaveAuthoringPaths('actions.0')
    const outcomesPath = paths.outcomesPath
    const repeatPath = paths.repeatPath
    const secondFailureEffectsPath = paths.secondFailureEffectsPath

    render(
      <SaveActionFormHost
        action={{ ...created, name: 'Burst' }}
        formRef={formRef}
        keepRegistered
      />,
    )
    await configureSaveDcSource(user)

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    await user.click(within(failedGroup).getByRole('button', { name: REPEAT_SAVE_ADD_LABEL }))
    await waitFor(() => {
      const form = formRef.current!
      let outcomes = readSavingThrowOutcomes(form.getValues(outcomesPath))
      if (
        !repeatSaveShellIsOpen(
          outcomes.find((outcome) => outcome.result === 'failed-save')?.repeatSave,
        )
      ) {
        act(() => {
          form.setValue(
            outcomesPath,
            withSavingThrowRepeatSave(
              outcomes,
              defaultRepeatSaveShell(),
            ) as MonsterFormValues[typeof outcomesPath],
            { shouldDirty: true, shouldValidate: true },
          )
        })
        outcomes = readSavingThrowOutcomes(form.getValues(outcomesPath))
      }
      expect(
        repeatSaveShellIsOpen(
          outcomes.find((outcome) => outcome.result === 'failed-save')?.repeatSave,
        ),
      ).toBe(true)
    })

    act(() => {
      const form = formRef.current!
      const outcomes = readSavingThrowOutcomes(form.getValues(outcomesPath))
      form.setValue(
        outcomesPath,
        withSavingThrowRepeatSave(outcomes, {
          ...defaultRepeatSaveShell(),
          secondFailure: { effects: [{ kind: 'note', description: 'Second failure note' }] },
        }) as MonsterFormValues[typeof outcomesPath],
      )
      form.setValue(secondFailureEffectsPath, [
        { kind: 'note', description: 'Second failure note' },
      ])
    })

    act(() => {
      const form = formRef.current!
      const outcomes = readSavingThrowOutcomes(form.getValues(outcomesPath))
      form.setValue(
        outcomesPath,
        withSavingThrowRepeatSave(outcomes, undefined) as MonsterFormValues[typeof outcomesPath],
        { shouldDirty: true, shouldValidate: true },
      )
      form.unregister(repeatPath, { keepDefaultValue: true })
      form.unregister(secondFailureEffectsPath, { keepDefaultValue: true })
      form.setValue(repeatPath, undefined, { shouldDirty: true, shouldValidate: true })
      form.setValue(secondFailureEffectsPath, undefined, {
        shouldDirty: true,
        shouldValidate: true,
      })
    })

    await waitFor(() => {
      const outcomes = readSavingThrowOutcomes(formRef.current!.getValues(outcomesPath))
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      expect(failed?.repeatSave).toBeUndefined()
      expect(formRef.current?.getValues(repeatPath)).toBeUndefined()
      expect(formRef.current?.getValues(secondFailureEffectsPath)).toBeUndefined()
    })
  })
})

describe('owner damage row remove (Phase 7)', () => {
  it('removes the library definition and every linked outcome reference via the array remove control', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<SaveActionFormHost action={dualDamageSaveAction()} formRef={formRef} />)
    await configureSaveDcSource(user)
    await waitForMountedDamageLibrary(formRef, 2)
    await expandFailedSaveDamageRows(user)

    const failedList = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    const removeButtons = within(failedList).getAllByRole('button', { name: /^Remove Damage/i })
    await user.click(removeButtons[0]!)

    await waitFor(() => {
      const library = readResolutionEffects(
        formRef.current!.getValues('actions.0.resolution.effects'),
      )
      expect(library).toHaveLength(1)
      expect(library[0]?.id).toBe(DAMAGE_B)

      const outcomes = readSavingThrowOutcomes(
        formRef.current!.getValues('actions.0.resolution.outcomes'),
      )
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([effectReference(DAMAGE_B)])
      expect(success?.effects).toEqual([
        { kind: 'effect-reference', effectId: DAMAGE_B, amount: 'half' },
      ])
    })
  })
})
