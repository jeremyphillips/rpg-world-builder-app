/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { useEffect } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  deriveEnvelopeSaveAuthoringBinding,
  envelopeSaveAuthoringPaths,
  getResolutionOutcomeResultLabel,
  qualifyEnvelopeSaveAuthoringRowPath,
  registerSaveMechanicalDescriptors,
  requireSaveMechanicalDescriptor,
} from '@rpg/contracts'
import { FormItems } from '@rpg/ui/form'
import { FormProvider, useController, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'
import { createSaveTraitRow } from './creature-trait-add-menu'
import { monsterTraitDetailFields } from '../../monsters/lib/traits/monster-trait-form-fields'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { EFFECT_ADD_LABEL, EFFECT_DAMAGE_LABEL } from '../effects/effect-authoring-copy'
import {
  readResolutionEffects,
  readSavingThrowOutcomes,
} from '../../monsters/lib/actions/save/monster-action-save-outcomes'
import type { MonsterFormValues } from '../../monsters/lib/form/monster-form-values'
import { monsterFormTestValues } from '../../monsters/lib/form/__tests__/fixtures/monster-form-test-values'
beforeAll(() => {
  registerSaveMechanicalDescriptors()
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

describe('traitSaveAuthoringFields binding paths', () => {
  it('uses empty row scope and binding-qualified mutate paths', () => {
    const source = readFileSync(
      join(import.meta.dirname, 'trait-save-authoring-fields.tsx'),
      'utf8',
    )
    expect(source).toContain("const ROW_SCOPE_PREFIX = ''")
    expect(source).toContain('rowScopePrefix: ROW_SCOPE_PREFIX')
    expect(source).toContain("abilityReferencePolicy: 'ability-only'")
    expect(source).not.toMatch(/namePrefix:\s*[`'"].*resolution/)

    const descriptor = requireSaveMechanicalDescriptor({
      namespace: 'creature-trait',
      definitionId: 'save',
    })
    const binding = deriveEnvelopeSaveAuthoringBinding({ descriptor })
    const paths = binding.paths
    expect(paths.outcomesPath).toBe('resolution.outcomes')
    expect(qualifyEnvelopeSaveAuthoringRowPath('', paths.effectsPath)).toBe('resolution.effects')
    expect(qualifyEnvelopeSaveAuthoringRowPath('traits.0', paths.failedEffectsPath)).toBe(
      'traits.0.resolution.outcomes.0.effects',
    )
  })

  it('matches trait-preset death burst path qualification pattern', () => {
    const presetSource = readFileSync(
      join(import.meta.dirname, 'trait-preset-save-authoring-fields.tsx'),
      'utf8',
    )
    for (const key of ['listPath', 'libraryPath', 'outcomesPath', 'successEffectsPath'] as const) {
      expect(presetSource).toContain(`${key}: qualify(binding.paths`)
    }
    expect(presetSource).toContain('rowScopePrefix: ROW_SCOPE_PREFIX')
  })
})

function RetainedTraitResolution({ namePrefix }: { namePrefix: string }) {
  useController({ name: `${namePrefix}.resolution`, shouldUnregister: false })
  return null
}

function SaveTraitRowHost({
  formRef,
}: {
  formRef: { current: UseFormReturn<MonsterFormValues> | null }
}) {
  const row = {
    ...createSaveTraitRow('glare'),
    resolution: {
      ...(createSaveTraitRow('glare').resolution as object),
      method: {
        kind: 'saving-throw',
        ability: 'con',
        dcSource: { kind: 'fixed', dc: 13 },
      },
    },
  }
  const form = useForm<MonsterFormValues>({
    defaultValues: monsterFormTestValues({
      name: 'Basilisk',
      traits: [row] as MonsterFormValues['traits'],
    }),
    shouldUnregister: true,
  })
  useEffect(() => {
    formRef.current = form
  })
  return (
    <FormProvider {...form}>
      <RetainedTraitResolution namePrefix="traits.0" />
      <FormItems
        items={monsterTraitDetailFields({
          row,
          advisories: [],
          rowPath: 'traits.0',
          monsterName: 'Basilisk',
          ctx,
        })}
        idPrefix="trait"
        namePrefix="traits.0"
      />
    </FormProvider>
  )
}

describe('trait save mounted outcome paths', () => {
  it('appends damage to traits.0.resolution with linked success references', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<SaveTraitRowHost formRef={formRef} />)

    const paths = envelopeSaveAuthoringPaths('')
    expect(paths.effectsPath).toBe('resolution.effects')

    const failedGroup = screen.getByRole('group', {
      name: new RegExp(getResolutionOutcomeResultLabel('failed-save'), 'i'),
    })
    await user.click(within(failedGroup).getByRole('button', { name: EFFECT_ADD_LABEL }))
    await user.click(await screen.findByRole('menuitem', { name: EFFECT_DAMAGE_LABEL }))

    await waitFor(() => {
      const library = readResolutionEffects(
        formRef.current!.getValues('traits.0.resolution.effects'),
      )
      expect(library).toHaveLength(1)
      const effectId = library[0]?.id
      expect(typeof effectId).toBe('string')

      const outcomes = readSavingThrowOutcomes(
        formRef.current!.getValues('traits.0.resolution.outcomes'),
      )
      const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
      const success = outcomes.find((outcome) => outcome.result === 'successful-save')
      expect(failed?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'full' }])
      expect(success?.effects).toEqual([{ kind: 'effect-reference', effectId, amount: 'none' }])
    })
  })
})
