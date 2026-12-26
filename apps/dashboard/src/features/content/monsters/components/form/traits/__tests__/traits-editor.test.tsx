import { useEffect } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { getMonsterBySlug } from '@rpg/catalog/monsters'
import { SYSTEM_OVERLAY_INTENT_FIELD } from '@rpg/contracts'
import { describe, expect, it, vi } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import { prepareMonsterTraitDraftRow } from '../../../../../facing/adapters/monster-trait-draft.adapter'
import { resolveMonsterTraitDraftFacing } from '../../../../../facing/domains/trait/resolve-trait-facing'
import { makeContentFormCtx } from '../../../../../lib/fixtures/content-form-ctx'
import { buildMonsterInput, monsterToFormValues } from '../../../../lib/form/monster-form-values'
import { serializeContentFormInput } from '../../../../../lib/forms/registry/content-form-serialize-input.lib'
import type { ContentFormCtx } from '../../../../../lib/forms/registry/content-form-registry'
import {
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '../../../../lib/form/monster-form-values'
import { monsterFormDef } from '../../../../lib/form/monster-form-def'
import { resolveTraitStatBlockRulesFacingForFormRow } from '../../../../lib/presentation/resolve-trait-stat-block-rules-facing'
import { isAcquisitionFamilyOption } from '../../../../../lib/acquisition'
import { monsterTraitTemplateAcquisitionOptions } from '../../../../lib/traits/monster-trait-acquisition'
import { MonsterTraitsEditor } from '../traits-editor'

/** Mirrors `buttonDropdownFamilyOptionCountCopy` from `@rpg/ui` button-dropdown.lib. */
function buttonDropdownFamilyOptionCountCopy(count: number): string {
  return count === 1 ? '1 option' : `${count} options`
}

async function selectTraitFamilyChild(
  user: ReturnType<typeof userEvent.setup>,
  familyLabel: string,
  optionCount: number,
  childName: RegExp,
) {
  await user.click(
    screen.getByRole('menuitem', {
      name: `${familyLabel}, ${buttonDropdownFamilyOptionCountCopy(optionCount)}`,
    }),
  )
  await user.click(screen.getByRole('menuitem', { name: childName }))
}

async function selectTraitFamilyCustomConfiguration(
  user: ReturnType<typeof userEvent.setup>,
  familyLabel: string,
  optionCount: number,
) {
  await selectTraitFamilyChild(user, familyLabel, optionCount, /Custom configuration/i)
}

async function replaceDiceCount(user: ReturnType<typeof userEvent.setup>, count: string) {
  const countField = await screen.findByLabelText('Number of dice')
  await user.tripleClick(countField)
  await user.keyboard(count)
  await waitFor(() => expect(countField).toHaveValue(Number(count)))
}

function Host({
  values,
  formRef,
  formCtx,
  onSubmit,
}: {
  values?: MonsterFormValues
  formRef?: { current: UseFormReturn<MonsterFormValues> | null }
  formCtx?: ContentFormCtx
  onSubmit?: (values: MonsterFormValues) => void
}) {
  const form = useForm<MonsterFormValues>({
    defaultValues: values ?? { ...resolveMonsterCreateDefaultValues(), name: 'Owl' },
  })
  useEffect(() => {
    if (!formRef) return
    formRef.current = form
  }, [form, formRef])
  const ctx: ContentFormCtx = formCtx ?? {
    entityCatalogLayer: 'homebrew',
    damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
  }
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit((submitted) => onSubmit?.(submitted))}>
        {onSubmit ? (
          <label>
            Monster name
            <input {...form.register('name')} />
          </label>
        ) : null}
        <MonsterTraitsEditor ctx={ctx} />
        {onSubmit ? <button type="submit">Save changes</button> : null}
      </form>
    </FormProvider>
  )
}

describe('MonsterTraitsEditor', () => {
  it('preserves authored grant groups through a mounted custom trait save', async () => {
    const user = userEvent.setup()
    const seed = getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior')
    const values = monsterToFormValues(seed)
    const grantGroups = [
      {
        grants: [{ id: 'common-language', kind: 'languages' as const, languageIds: ['common'] }],
      },
    ]
    values.traits = [
      {
        id: 'custom-trait',
        kind: 'custom',
        name: 'Common speech',
        description: '<p>Speaks Common.</p>',
        grantGroups,
      },
    ]
    const onSubmit = vi.fn((form: MonsterFormValues) =>
      buildMonsterInput(form, { entity: seed }, 'draft'),
    )
    render(<Host values={values} onSubmit={onSubmit} />)
    expect(screen.getByRole('group', { name: 'Grant groups' })).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Monster name' }), ' edited')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.results[0]?.value).toMatchObject({
      traits: [{ id: 'custom-trait', kind: 'custom', grantGroups }],
    })
  })

  it('navigates mounted system rows and serializes only the intended name and homebrew removal', async () => {
    const user = userEvent.setup()
    const seed = getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior')
    const seedTraitIds = seed.traits?.map((trait) => trait.id) ?? []
    const homebrewId = 'persisted-homebrew-trait'
    const entity = {
      ...seed,
      catalogLayer: 'system' as const,
      status: 'published' as const,
      overlayVersion: 'traits-overlay-token-7',
      seedRowIdsByPath: { traits: seedTraitIds },
      overlayReadDiagnostics: {
        orphanedSeedOverrides: ['removed-seed-trait'],
        identityConflicts: [],
      },
      traits: [
        ...(seed.traits ?? []),
        {
          id: homebrewId,
          kind: 'custom' as const,
          name: 'Persisted Homebrew Trait',
          description: 'Authored outside the catalog.',
        },
      ],
    }
    const values = monsterFormDef.toFormValues(entity) as MonsterFormValues
    const baseline = monsterFormDef.normalizeOverlayBody!(
      values,
      { entity, armorClassRules: { mode: 'ascending', base: 10 } },
      'publish',
    )
    const payloads: Record<string, unknown>[] = []
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const ctx = {
      ...makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' }),
      entityCatalogLayer: 'system' as const,
      persistedIdentityRowIdsByPath: {
        traits: [...seedTraitIds, homebrewId],
      },
      embeddedSystemOriginRowIds: {
        traits: seedTraitIds,
      },
    }

    render(
      <Host
        values={values}
        formRef={formRef}
        formCtx={ctx}
        onSubmit={(draft) => {
          payloads.push(
            serializeContentFormInput(
              monsterFormDef,
              draft,
              { entity, armorClassRules: ctx.armorClassRules },
              'publish',
              {
                operation: 'update',
                entityId: entity.id,
                rulesetId: 'srd-cc-5.2.1',
                catalogSeed: seed as Record<string, unknown>,
                overlayBaseline: baseline,
                expectedOverlayVersion: entity.overlayVersion,
                seedRowIdsByPath: entity.seedRowIdsByPath,
              },
            ) as Record<string, unknown>,
          )
        }}
      />,
    )

    const seedTraits = seed.traits ?? []
    expect(seedTraits.length).toBeGreaterThanOrEqual(2)
    await user.click(screen.getByRole('button', { name: /Sunlight Sensitivity/i }))
    await user.click(screen.getByRole('button', { name: /Pack Tactics/i }))
    await user.click(screen.getByRole('button', { name: /Actions for Pack Tactics/i }))
    expect(screen.queryByRole('menuitem', { name: /Delete trait/i })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')

    await user.clear(screen.getByRole('textbox', { name: 'Monster name' }))
    await user.type(screen.getByRole('textbox', { name: 'Monster name' }), 'Renamed Kobold Warrior')
    await user.click(screen.getByRole('button', { name: /Save changes/i }))
    expect(payloads[0]?.[SYSTEM_OVERLAY_INTENT_FIELD]).toEqual({
      set: { name: 'Renamed Kobold Warrior' },
    })
    expect(payloads[0]).not.toHaveProperty('overlayReadDiagnostics')
    expect(payloads[0]?.expectedOverlayVersion).toBe('traits-overlay-token-7')

    await user.click(screen.getByRole('button', { name: /Persisted Homebrew Trait/i }))
    await user.click(screen.getByRole('button', { name: /Actions for Persisted Homebrew Trait/i }))
    expect(screen.getByRole('menuitem', { name: /Delete trait/i })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: /Delete trait/i }))
    await user.click(screen.getByRole('button', { name: /^Delete$/ }))
    await user.click(screen.getByRole('button', { name: /Save changes/i }))

    expect(payloads[1]?.[SYSTEM_OVERLAY_INTENT_FIELD]).toMatchObject({
      set: { name: 'Renamed Kobold Warrior' },
      collections: { traits: { removedIds: [homebrewId] } },
    })
    expect(entity.seedRowIdsByPath.traits).not.toContain(homebrewId)
    expect(ctx.persistedIdentityRowIdsByPath.traits).toContain(homebrewId)
    expect(vi.isMockFunction(serializeContentFormInput)).toBe(false)
  })

  it('does not offer species-only sense templates in the add menu', async () => {
    const user = userEvent.setup()
    render(<Host />)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('menuitem', { name: /Amphibiousness/i })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /^Darkvision$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /^Blindsight$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /^Tremorsense$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /^Truesight$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Senses,/i })).not.toBeInTheDocument()
  })

  it('titles custom configuration search hits with the family label', async () => {
    const user = userEvent.setup()
    render(<Host formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Search traits…' }),
      'Custom configuration',
    )
    const genericHit = screen.getByRole('menuitem', { name: /Light Sensitivity/i })
    expect(genericHit).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: /^Custom configuration$/i }),
    ).not.toBeInTheDocument()
  })

  it('keeps damage absorption drill-down available when fire is already taken', async () => {
    const user = userEvent.setup()
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Ember'
    values.traits = [{ id: 'absorb', definitionId: 'damage-absorption', damageTypeId: 'fire' }]
    render(<Host values={values} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(
      screen.getByRole('menuitem', { name: /Damage Absorption, 4 options/i }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: /Damage Absorption, 4 options/i }))
    expect(screen.getByRole('menuitem', { name: /Lightning Absorption/i })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Custom configuration/i })).toBeInTheDocument()
    const fireChild = screen.getByRole('menuitem', { name: /Fire Absorption/i })
    expect(fireChild).toHaveAttribute('aria-disabled', 'true')
  })

  it('finds the Fire Absorption preset from exact search terms', async () => {
    const user = userEvent.setup()
    render(<Host formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search traits…' }), 'Fire Absorption')
    expect(screen.getByRole('menuitem', { name: /Fire Absorption/i })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /^Damage Absorption,/ })).not.toBeInTheDocument()
  })

  it('nests light-sensitivity presets under one family acquisition option', () => {
    const options = monsterTraitTemplateAcquisitionOptions('srd-cc-5.2.1', [])
    const family = options.find(isAcquisitionFamilyOption)
    expect(family?.kind).toBe('family')
    if (!family) return
    expect(family.label).toBe('Light Sensitivity')
    expect(family.children.map((child: { label: string }) => child.label)).toEqual(
      expect.arrayContaining([
        'Custom configuration',
        'Light Sensitivity',
        'Sunlight Sensitivity',
        'Sunlight Weakness',
      ]),
    )
  })

  it('adds sunlight sensitivity from the shared family acquisition selection', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })} />)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await selectTraitFamilyChild(user, 'Light Sensitivity', 4, /Sunlight Sensitivity/i)
    expect(formRef.current?.getValues('traits.0')).toMatchObject({
      kind: 'template',
      templateId: 'light-sensitivity',
      familyId: 'light-sensitivity',
      recognizedPresetId: 'sunlight-sensitivity',
      config: { exposureKind: 'sunlight', rollTargets: ['attack', 'ability-check'] },
    })
  })

  it('finds Flyby from its discovery description', async () => {
    const user = userEvent.setup()
    render(<Host />)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search traits…' }), 'flying')
    expect(screen.getByRole('menuitem', { name: /Flyby/ })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Pack Tactics/ })).not.toBeInTheDocument()
  })

  it('shows the generated sentence for a preset and keeps custom fields editable', async () => {
    const user = userEvent.setup()
    render(<Host />)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.click(screen.getByRole('menuitem', { name: /Flyby/ }))
    const preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent('Flyby')
    expect(preview).toHaveTextContent(/The owl doesn't provoke an Opportunity Attack/)

    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.click(screen.getByRole('menuitem', { name: /Custom trait/ }))
    expect(screen.getByRole('textbox', { name: 'Rules text' })).toBeInTheDocument()
    expect(screen.queryByText('Preview')).not.toBeInTheDocument()
  })

  it('previews legendary resistance with the stat-block heading when lair is enabled', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Lich'
    values.lair = { enabled: true, experience: { mode: 'suggested' } }
    values.traits = [
      {
        kind: 'template',
        id: 'lr',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 4, inLair: 5 } },
      },
    ]
    render(<Host values={values} />)
    const preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent('Legendary Resistance (4/Day, or 5/Day in Lair)')
    expect(preview).toHaveTextContent('fails a saving throw')
    const listRow = screen.getByRole('button', { current: true })
    expect(listRow).toHaveTextContent('Legendary Resistance')
    expect(listRow).not.toHaveTextContent('4/Day')
  })

  it('lists kobold seed light sensitivity as Sunlight Sensitivity with hydrated roll targets', async () => {
    const seed = getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior')
    const values = monsterFormDef.toFormValues(seed) as MonsterFormValues
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(
      <Host
        values={values}
        formRef={formRef}
        formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })}
      />,
    )
    const user = userEvent.setup()
    await user.click(screen.getAllByRole('button', { name: /Sunlight Sensitivity/ })[0]!)
    expect(
      screen.getByRole('button', { name: /Sunlight Sensitivity/, current: true }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^light-sensitivity$/i })).not.toBeInTheDocument()
    const lightRow = formRef.current?.getValues('traits.1')
    expect(lightRow).toMatchObject({
      id: 'light-sensitivity',
      templateId: 'light-sensitivity',
      config: { exposureKind: 'sunlight', rollTargets: ['attack', 'ability-check'] },
    })
    const preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent('Sunlight Sensitivity')
    expect(preview).toHaveTextContent(/sunlight/)
  })

  it('selects all unrestricted roll targets when the D20 Tests chip is chosen', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Shadow'
    values.traits = [
      {
        kind: 'template',
        id: 'ls',
        templateId: 'light-sensitivity',
        familyId: 'light-sensitivity',
        recognizedPresetId: 'sunlight-sensitivity',
        config: { exposureKind: 'sunlight', rollTargets: ['attack', 'ability-check'] },
      },
    ]
    render(
      <Host
        values={values}
        formRef={formRef}
        formCtx={makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })}
      />,
    )
    await user.click(screen.getAllByRole('button', { name: /Sunlight Sensitivity/ })[0]!)
    expect(screen.getByText('All D20 Tests')).toBeInTheDocument()
    await user.click(screen.getByText('All D20 Tests'))
    await waitFor(() => {
      expect(formRef.current?.getValues('traits.0.config.rollTargets')).toEqual([
        'attack',
        'ability-check',
        'saving-throw',
      ])
    })
    const preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent(/D20 Tests/i)
  })

  it('round-trips kobold light sensitivity through publish input and back to form values', () => {
    const seed = getMonsterBySlug('srd-cc-5.2.1', 'kobold-warrior')
    const values = monsterFormDef.toFormValues(seed) as MonsterFormValues
    const published = buildMonsterInput(values, undefined, 'publish')
    const roundTrip = monsterToFormValues({
      ...seed,
      traits: published.traits,
    }) as MonsterFormValues
    const light = roundTrip.traits?.find(
      (trait) => 'templateId' in trait && trait.templateId === 'light-sensitivity',
    )
    expect(light).toMatchObject({
      templateId: 'light-sensitivity',
      config: { exposureKind: 'sunlight', rollTargets: ['attack', 'ability-check'] },
    })
    expect(light).toBeDefined()
    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: light!,
      monster: { name: 'Kobold Warrior', movement: [{ mode: 'walk', feet: 30 }] },
    })
    expect(facing?.proseText).toContain('sunlight')
    expect(facing?.proseText).toContain('attack rolls')
  })

  it('previews grapple damage and damage absorption from the add menu without unsupported preview errors', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} />)

    await user.click(screen.getByRole('button', { name: 'Add' }))
    await selectTraitFamilyCustomConfiguration(user, 'Grapple Damage', 2)

    let preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toBeInTheDocument()
    expect(preview).not.toHaveTextContent(/unsupported/i)

    await replaceDiceCount(user, '2')
    await user.click(screen.getByRole('combobox', { name: 'Damage type' }))
    const damageTypeSearch = screen.getByRole('searchbox', { name: /search damage types/i })
    await user.type(damageTypeSearch, 'fire')
    await user.click(screen.getByRole('option', { name: 'Fire' }))

    await waitFor(() => {
      preview = screen.getByText('Preview').closest('.ui-panel')
      expect(preview).toHaveTextContent('Fire damage')
      expect(preview).toHaveTextContent(/start of each of its turns/i)
    })
    expect(preview).not.toHaveTextContent(/unsupported/i)
    expect(formRef.current?.getValues('traits.0')).toMatchObject({
      definitionId: 'grapple-damage',
      relationships: ['grappling', 'grappled-by'],
      damageTypeId: 'fire',
    })

    await user.click(screen.getByRole('button', { name: 'Add' }))
    await selectTraitFamilyChild(user, 'Damage Absorption', 4, /Fire Absorption/i)

    preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).not.toHaveTextContent(/unsupported/i)

    await waitFor(() => {
      preview = screen.getByText('Preview').closest('.ui-panel')
      expect(preview).toHaveTextContent('Fire damage')
      expect(preview).toHaveTextContent('Hit Points')
    })
    expect(preview).not.toHaveTextContent(/unsupported/i)
  })

  it('previews damage absorption and damage aura when required fields are set', () => {
    const ctx = makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' })
    const absorbValues = resolveMonsterCreateDefaultValues()
    absorbValues.name = 'Phoenix'
    absorbValues.traits = [
      { id: 'absorb', definitionId: 'damage-absorption', damageTypeId: 'fire' },
    ]
    const { unmount } = render(<Host values={absorbValues} formCtx={ctx} />)
    let preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent('Fire damage')
    expect(preview).toHaveTextContent('Hit Points')
    unmount()

    const auraValues = resolveMonsterCreateDefaultValues()
    auraValues.name = 'Remorhaz'
    auraValues.traits = [
      {
        id: 'aura',
        definitionId: 'damage-aura',
        emanationFeet: 5,
        timing: 'end',
        affected: 'each',
        damageRoll: { dice: { count: 3, faces: 10 } },
        damageTypeId: 'fire',
      },
    ]
    render(<Host values={auraValues} formCtx={ctx} />)
    preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent('Fire damage')
    expect(preview).toHaveTextContent(/Emanation/i)
  })

  it('rejects publishing damage absorption without a damage type', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Phoenix'
    values.traits = [{ id: 'absorb', definitionId: 'damage-absorption' }]
    expect(() => buildMonsterInput(values, undefined, 'publish')).toThrow()
  })

  it('previews a template trait and offers supplemental details only', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Kobold Warrior'
    values.traits = [
      {
        id: 'pack-tactics',
        kind: 'template',
        templateId: 'pack-tactics',
      },
    ]
    render(<Host values={values} />)

    expect(screen.getByRole('button', { current: true, name: /Pack Tactics/ })).toBeInTheDocument()
    const preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent('The kobold warrior')
    expect(preview).toHaveTextContent('its allies')
    expect(preview).not.toHaveTextContent('This creature')
    expect(
      screen.queryByRole('switch', { name: 'Override generated name and description' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit name' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add details' })).toBeInTheDocument()
  })

  it('shows a Tunneler advisory only on that trait', async () => {
    const user = userEvent.setup()
    const values = resolveMonsterCreateDefaultValues()
    values.name = 'Ankheg'
    values.traits = [
      { id: 'note', kind: 'custom', name: 'Note', description: 'Custom.' },
      { id: 'tunnel', definitionId: 'tunneler' },
    ]
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host values={values} formRef={formRef} />)
    expect(
      screen.queryByText(/Tunneler uses half the creature's Burrow Speed/),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Tunneler/ }))
    const preview = screen.getByText('Preview')
    const alert = screen.getByText(/Tunneler uses half the creature's Burrow Speed/)
    expect(preview.compareDocumentPosition(alert) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(alert.closest('.ui-alert')).toHaveClass('ui-alert--warning')
    expect(preview.closest('.ui-panel')).toHaveTextContent('Tunneler')
    expect(preview.closest('.ui-panel')).toHaveTextContent(/burrow through solid rock/)

    formRef.current?.setValue('movement', [{ mode: 'burrow', feet: 20 }])
    await waitFor(() => {
      expect(
        screen.queryByText(/Tunneler uses half the creature's Burrow Speed/),
      ).not.toBeInTheDocument()
    })
    expect(formRef.current?.getValues('traits.1')).toMatchObject({
      id: 'tunnel',
      definitionId: 'tunneler',
    })

    await user.click(screen.getByRole('button', { name: /Note/ }))
    expect(screen.queryByText('Preview')).not.toBeInTheDocument()
  })

  it('keeps water breathing duration behind a checkbox and out of the stored row when off', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} />)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.click(screen.getByRole('menuitem', { name: /Water Breathing/ }))
    expect(screen.getAllByText(/can breathe only underwater/).length).toBeGreaterThan(0)
    expect(screen.getByText('Preview').closest('.ui-panel')).not.toHaveTextContent('outside water')
    expect(screen.queryByRole('group', { name: 'Duration' })).not.toBeInTheDocument()
    const checkbox = screen.getByRole('checkbox', { name: 'Hold breath outside water' })
    expect(checkbox).not.toBeChecked()
    expect(formRef.current?.getValues('traits.0')).not.toHaveProperty('outsideWaterBreathEnabled')

    await user.click(checkbox)
    await waitFor(() => {
      expect(
        screen.getAllByText(/hold its breath for 1 hour outside water/).length,
      ).toBeGreaterThan(0)
    })
    expect(formRef.current?.getValues('traits.0')).toMatchObject({
      definitionId: 'water-breathing',
      outsideWaterBreathAmount: 1,
      outsideWaterBreathUnit: 'hour',
    })

    await user.click(screen.getByRole('checkbox', { name: 'Hold breath outside water' }))
    await waitFor(() => {
      expect(screen.getByText('Preview').closest('.ui-panel')).not.toHaveTextContent(
        'outside water',
      )
    })
    const cleared = formRef.current?.getValues('traits.0')
    expect(cleared).not.toHaveProperty('outsideWaterBreathAmount')
    expect(cleared).not.toHaveProperty('outsideWaterBreathUnit')
    expect(cleared).not.toHaveProperty('outsideWaterBreathEnabled')
  })

  it('builds regeneration rules from hit points, 0 HP, and interrupting damage types', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} />)
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.click(screen.getByRole('menuitem', { name: /Regeneration/ }))

    const preview = () => screen.getByText('Preview').closest('.ui-panel')
    expect(preview()).toHaveTextContent(
      'The owl regains 10 Hit Points at the start of each of its turns if it has at least 1 Hit Point.',
    )
    expect(preview()).not.toHaveTextContent("doesn't regenerate")
    expect(screen.getByRole('checkbox', { name: 'Regenerates at 0 HP' })).not.toBeChecked()
    expect(formRef.current?.getValues('traits.0')).toMatchObject({
      definitionId: 'regeneration',
      hitPoints: 10,
      regeneratesAtZeroHp: false,
      interruptedByDamageTypes: [],
    })

    await user.click(screen.getByRole('checkbox', { name: 'Regenerates at 0 HP' }))
    await waitFor(() => {
      expect(preview()).toHaveTextContent(
        "The owl regains 10 Hit Points at the start of each of its turns. The owl dies only if it starts its turn with 0 Hit Points and doesn't regenerate.",
      )
    })
    expect(preview()).not.toHaveTextContent('at least 1 Hit Point')

    await user.click(
      screen.getByRole('combobox', { name: 'Damage types that interrupt regeneration' }),
    )
    await user.click(screen.getByRole('option', { name: 'Acid' }))
    const damageSearch = screen.getByRole('searchbox', { name: /search damage types/i })
    await user.type(damageSearch, 'fire')
    expect(screen.getByRole('option', { name: 'Fire' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Cold' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: 'Fire' }))
    await waitFor(() => {
      expect(preview()).toHaveTextContent(
        "If the owl takes Acid or Fire damage, this trait doesn't function on the owl's next turn.",
      )
    })
    expect(preview()).toHaveTextContent("doesn't regenerate")
    expect(formRef.current?.getValues('traits.0')).toMatchObject({
      regeneratesAtZeroHp: true,
      interruptedByDamageTypes: ['acid', 'fire'],
    })

    await user.click(screen.getByRole('checkbox', { name: 'Regenerates at 0 HP' }))
    await waitFor(() => {
      expect(preview()).toHaveTextContent('at least 1 Hit Point')
    })
    expect(preview()).toHaveTextContent('Acid or Fire')
    expect(preview()).not.toHaveTextContent("doesn't regenerate")
    expect(formRef.current?.getValues('traits.0')).toMatchObject({
      regeneratesAtZeroHp: false,
      interruptedByDamageTypes: ['acid', 'fire'],
    })
    expect(screen.getByRole('button', { name: /^Regeneration/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Acid' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Fire' })).toBeInTheDocument()
  })
})

describe('form value lifecycle (reproduce-mounted)', () => {
  const traitFacingHost = {
    name: 'Owl',
    movement: [{ mode: 'walk' as const, feet: 30 as const }],
  }

  it('keeps programmatic count-only rolls partial until the author edits count', () => {
    const values = resolveMonsterCreateDefaultValues()
    values.traits = [
      {
        id: 'g',
        definitionId: 'grapple-damage',
        relationships: ['grappling'],
        damageTypeId: 'fire',
        damageRoll: { dice: { count: 2 } },
      } as (typeof values.traits)[number],
    ]
    const facing = resolveMonsterTraitDraftFacing({
      row: prepareMonsterTraitDraftRow(values.traits[0]) as Record<string, unknown>,
      monster: traitFacingHost,
    })
    expect(facing.status).toBe('incomplete')
  })
})

describe('die size default commit (remediation)', () => {
  const traitFacingHost = {
    name: 'Owl',
    movement: [{ mode: 'walk' as const, feet: 30 as const }],
  }

  function lifecycleFormCtx(): ContentFormCtx {
    return {
      ...makeContentFormCtx({ rulesetId: 'srd-cc-5.2.1' }),
      damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
    }
  }

  it('finishes grapple damage preview after count entry without opening die size', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(<Host formRef={formRef} formCtx={lifecycleFormCtx()} />)

    await user.click(screen.getByRole('button', { name: 'Add' }))
    await selectTraitFamilyCustomConfiguration(user, 'Grapple Damage', 2)

    await replaceDiceCount(user, '2')
    await user.click(screen.getByRole('combobox', { name: 'Damage type' }))
    await user.type(screen.getByRole('searchbox', { name: /search damage types/i }), 'fire')
    await user.click(screen.getByRole('option', { name: 'Fire' }))

    await waitFor(() => {
      expect(formRef.current?.getValues('traits.0.damageRoll')).toEqual({
        dice: { count: 2, faces: 6 },
      })
    })

    const facing = resolveMonsterTraitDraftFacing({
      row: prepareMonsterTraitDraftRow(formRef.current!.getValues('traits.0')) as Record<
        string,
        unknown
      >,
      monster: traitFacingHost,
    })
    expect(facing.status).toBe('ready')

    const preview = screen.getByText('Preview').closest('.ui-panel')
    expect(preview).toHaveTextContent('Fire damage')
    expect(preview?.textContent ?? '').toMatch(/2d6/i)
  })

  it('finishes damage aura preview when only dice count is entered', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    const auraValues = resolveMonsterCreateDefaultValues()
    auraValues.name = 'Remorhaz'
    auraValues.traits = [
      {
        id: 'aura',
        definitionId: 'damage-aura',
        emanationFeet: 5,
        timing: 'end',
        affected: 'each',
        damageTypeId: 'fire',
      },
    ]
    render(<Host formRef={formRef} values={auraValues} formCtx={lifecycleFormCtx()} />)

    const countField = await screen.findByLabelText('Number of dice')
    await user.clear(countField)
    await user.type(countField, '3')

    await waitFor(() => {
      expect(formRef.current?.getValues('traits.0.damageRoll')).toEqual({
        dice: { count: 3, faces: 6 },
      })
    })

    const facing = resolveMonsterTraitDraftFacing({
      row: prepareMonsterTraitDraftRow(formRef.current!.getValues('traits.0')) as Record<
        string,
        unknown
      >,
      monster: traitFacingHost,
    })
    expect(facing.status).toBe('ready')
  })
})
