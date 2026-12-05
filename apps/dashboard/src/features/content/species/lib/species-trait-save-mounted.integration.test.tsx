/**
 * @vitest-environment jsdom
 */
import { useEffect } from 'react'
import { render, screen } from '@testing-library/react'
import { registerSaveMechanicalDescriptors } from '@rpg/contracts'
import { FormItems } from '@rpg/ui/form'
import { FormProvider, useController, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'
import { createSaveTraitRow } from '../../lib/creature-traits/creature-trait-add-menu'
import { SAVING_THROW_SECTION_LEGEND } from '../../lib/forms/mechanics/save-authoring/saving-throw-field-copy'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'

import { traitItemFields } from './species-trait-form-fields'
import type { TraitRowForm } from './species-trait-form-schema'

beforeAll(() => {
  registerSaveMechanicalDescriptors()
})

const ctx = {
  damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
} as ContentFormCtx

function RetainedResolution({ namePrefix }: { namePrefix: string }) {
  useController({ name: `${namePrefix}.resolution`, shouldUnregister: false })
  return null
}

function SpeciesSaveTraitHost({
  formRef,
}: {
  formRef: { current: UseFormReturn<{ traits: TraitRowForm[] }> | null }
}) {
  const row = {
    ...createSaveTraitRow('stench'),
    id: 'stench',
    kind: 'save',
    available: true,
    overrideDisplay: false,
    grantGroups: [],
    name: 'Stench',
    resolution: {
      ...(createSaveTraitRow('stench').resolution as object),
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
  } as unknown as TraitRowForm
  const form = useForm<{ traits: TraitRowForm[] }>({
    defaultValues: { traits: [row] },
    shouldUnregister: true,
  })
  useEffect(() => {
    formRef.current = form
  })
  return (
    <FormProvider {...form}>
      <RetainedResolution namePrefix="traits.0" />
      <FormItems items={traitItemFields(ctx)} idPrefix="species-trait" namePrefix="traits.0" />
    </FormProvider>
  )
}

describe('species save trait mounted authoring', () => {
  it('renders envelope save chrome with character preview context', () => {
    const formRef: { current: UseFormReturn<{ traits: TraitRowForm[] }> | null } = {
      current: null,
    }
    render(<SpeciesSaveTraitHost formRef={formRef} />)
    expect(screen.getByRole('group', { name: SAVING_THROW_SECTION_LEGEND })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /^Target ability$/i })).toBeInTheDocument()
  })
})
