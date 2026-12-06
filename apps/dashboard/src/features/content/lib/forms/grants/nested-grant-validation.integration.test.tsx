import { Form, makeResolver, prepareFormIssues } from '@rpg/ui/form'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import {
  startingEquipmentOptionFormSchema,
  startingEquipmentOptionItemFields,
} from '@/features/content/classes/lib/character-creation/class-starting-equipment-form-fields'
import { subclassFeatureItemFields } from '@/features/content/classes/lib/class-feature-form-fields'
import { createSubclassFeatureRowFormSchema } from '@/features/content/classes/lib/class-feature-row-form-schema'
import {
  buildSubclassFields,
  createSubclassFormSchema,
} from '@/features/content/classes/lib/subclasses/subclass-form-fields'
import { makeContentFormCtx } from '@/features/content/lib/fixtures/content-form-ctx'
import { heritageOptionItemFields } from '@/features/content/species/lib/species-trait-form-fields'
import { heritageDraftFormSchema } from '@/features/content/species/lib/species-heritage-form-fields'
import { traitItemFields } from '@/features/content/species/lib/species-trait-form-fields'
import { traitRowFormSchema } from '@/features/content/species/lib/species-trait-form-schema'

import { GRANT_TYPE_LABELS } from './grant-form-schema.constants'

const formValuesCapture = vi.hoisted(() => ({
  read: undefined as (() => unknown) | undefined,
}))

function CaptureFormValues() {
  const { getValues } = useFormContext()

  useEffect(() => {
    formValuesCapture.read = getValues
  }, [getValues])

  return null
}

const ctx = makeContentFormCtx()

const speciesTraitGrantSchema = z.object({
  traits: z.array(traitRowFormSchema),
})

const classFeatureGrantSchema = z.object({
  features: z.array(createSubclassFeatureRowFormSchema()),
})

const heritageGrantSchema = heritageDraftFormSchema

const startingEquipmentGrantSchema = z.object({
  options: z.array(startingEquipmentOptionFormSchema),
})

const weaponGrantDefaults = {
  kind: 'weaponProficiency' as const,
  id: 'weapon-grant-test',
  grant: { kind: 'fixed' as const },
}

const movementGrantDefaults = {
  kind: 'movement' as const,
  id: 'movement-grant-test',
  mode: 'walk' as const,
  operation: 'increase' as const,
}

const persistedGrantGroup = (grants: unknown[]) => [{ grants }]

describe('nested grant validation integration', () => {
  it('species trait grants surface weapon and movement issues without hidden enum noise', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const traitFields = [{ kind: 'array' as const, name: 'traits', fields: traitItemFields(ctx) }]
    const defaultValues = {
      traits: [
        {
          kind: 'grant' as const,
          grantGroups: persistedGrantGroup([weaponGrantDefaults, movementGrantDefaults]),
        },
      ],
    }

    render(
      <Form
        schema={speciesTraitGrantSchema}
        fields={traitFields}
        defaultValues={defaultValues}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    const issues = prepareFormIssues(
      (
        await makeResolver(speciesTraitGrantSchema, traitFields)(defaultValues, undefined, {
          fields: {},
          shouldUseNativeValidation: false,
        })
      ).errors,
      traitFields,
    )

    const presentationPaths = issues.map((issue) => issue.presentationPath ?? issue.path)
    expect(presentationPaths).toContain('traits.0.grantGroups.0.grants.0.grant.weaponSlugs')
    expect(presentationPaths).toContain('traits.0.grantGroups.0.grants.1.feet')
    expect(presentationPaths.some((path) => path.includes('language'))).toBe(false)
    expect(presentationPaths.some((path) => path.includes('senseType'))).toBe(false)
    expect(presentationPaths.some((path) => path.includes('spellAbility'))).toBe(false)
  })

  it('class feature grants surface validation on nested grant controls', async () => {
    const user = userEvent.setup()
    const featureFields = [
      { kind: 'array' as const, name: 'features', fields: subclassFeatureItemFields(ctx) },
    ]
    const defaultValues = {
      features: [
        {
          level: 1,
          name: 'Rage',
          grantGroups: persistedGrantGroup([weaponGrantDefaults]),
        },
      ],
    }

    render(
      <Form
        schema={classFeatureGrantSchema}
        fields={featureFields}
        defaultValues={defaultValues}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Review 1 issue in 1 row in Grants' }),
      ).toBeInTheDocument()
    })

    const issues = prepareFormIssues(
      (
        await makeResolver(classFeatureGrantSchema, featureFields)(defaultValues, undefined, {
          fields: {},
          shouldUseNativeValidation: false,
        })
      ).errors,
      featureFields,
    )

    expect(issues.map((issue) => issue.presentationPath ?? issue.path)).toContain(
      'features.0.grantGroups.0.grants.0.grant.weaponSlugs',
    )
  })

  it('heritage option grants surface validation without hidden enum noise', async () => {
    const heritageFields = [
      {
        kind: 'array' as const,
        name: 'options',
        fields: heritageOptionItemFields(ctx),
      },
    ]

    const defaultValues = {
      name: 'Elf',
      options: [
        {
          kind: 'custom' as const,
          name: 'High Elf',
          grantGroups: persistedGrantGroup([weaponGrantDefaults, movementGrantDefaults]),
        },
      ],
    }

    const issues = prepareFormIssues(
      (
        await makeResolver(heritageGrantSchema, heritageFields)(defaultValues, undefined, {
          fields: {},
          shouldUseNativeValidation: false,
        })
      ).errors,
      heritageFields,
    )

    const presentationPaths = issues.map((issue) => issue.presentationPath ?? issue.path)
    expect(presentationPaths).toContain('options.0.grantGroups.0.grants.0.grant.weaponSlugs')
    expect(presentationPaths).toContain('options.0.grantGroups.0.grants.1.feet')
    expect(presentationPaths.some((path) => path.includes('language'))).toBe(false)
    expect(presentationPaths.some((path) => path.includes('senseType'))).toBe(false)
    expect(presentationPaths.some((path) => path.includes('spellAbility'))).toBe(false)
  })

  it('starting equipment item grants surface combobox validation on presentation paths', async () => {
    const user = userEvent.setup()
    const optionFields = [
      {
        kind: 'array' as const,
        name: 'options',
        fields: startingEquipmentOptionItemFields(ctx),
      },
    ]
    const invalidOption = {
      label: 'Standard',
      items: [
        {
          id: 'starting-equipment-item-test',
          itemKind: 'grant',
          grantTargetSource: 'equipment',
          equipmentSlug: '',
          quantity: 1,
        },
      ],
    }

    render(
      <Form
        schema={startingEquipmentGrantSchema}
        fields={optionFields}
        defaultValues={{ options: [invalidOption] }}
        onSubmit={vi.fn()}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    const issues = prepareFormIssues(
      (
        await makeResolver(startingEquipmentGrantSchema, optionFields)(
          { options: [invalidOption] },
          undefined,
          { fields: {}, shouldUseNativeValidation: false },
        )
      ).errors,
      optionFields,
    )

    expect(issues.map((issue) => issue.presentationPath ?? issue.path)).toContain(
      'options.0.items.0.equipmentSlug',
    )
  })

  it('subclass add feature then add grant keeps JSON-serializable schema-shaped values', async () => {
    const user = userEvent.setup()

    render(
      <Form
        schema={createSubclassFormSchema()}
        fields={buildSubclassFields(ctx)}
        defaultValues={createSubclassFormSchema().parse({ name: 'Berserker', features: [] })}
        onSubmit={vi.fn()}
        footer={
          <>
            <CaptureFormValues />
            <button type="submit">Save</button>
          </>
        }
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add feature' }))
    await user.click(screen.getByRole('button', { name: 'Add grant group' }))
    await user.click(screen.getByRole('menuitem', { name: 'New grant group' }))
    await user.click(screen.getByRole('button', { name: 'Add grant' }))
    await user.click(
      await screen.findByRole('menuitem', {
        name: new RegExp(GRANT_TYPE_LABELS.weaponProficiency, 'i'),
      }),
    )

    await waitFor(() => {
      expect(formValuesCapture.read?.()).toBeDefined()
    })

    const latestValues = formValuesCapture.read?.()
    expect(() => JSON.stringify(latestValues)).not.toThrow()

    const values = latestValues as {
      features: Array<{ grantGroups: Array<{ grants: Array<Record<string, unknown>> }> }>
    }
    expect(values.features).toHaveLength(1)
    expect(values.features[0]?.grantGroups).toHaveLength(1)
    expect(values.features[0]?.grantGroups[0]?.grants).toHaveLength(1)
    expect(values.features[0]?.grantGroups[0]?.grants[0]).toMatchObject({
      kind: 'weaponProficiency',
      grant: { kind: 'fixed' },
    })
    expect(values.features[0]?.grantGroups[0]?.grants[0]).not.toHaveProperty('nativeEvent')
  })
})
