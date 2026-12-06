/**
 * Species form def — round-trip and type-level drift guard.
 *
 * For each SRD species fixture, verifies that
 *   `toFormValues(entity) → toInput → createSpeciesInputSchema.parse`
 * succeeds without throwing. This catches:
 * - Missing required schema fields with no corresponding form field
 * - `toInput` producing values that don't satisfy the contract schema
 * - Accidental type widening in `toInput`'s return type
 */
import { describe, expect, expectTypeOf, it } from 'vitest'
import { loadSeedSpecies } from '@rpg/catalog/species'
import {
  createSpeciesInputSchema,
  deriveContentKey,
  resolvedDisplayNameName,
  resolveTraitDisplayName,
  type CreateSpeciesInput,
} from '@rpg/contracts'

import { speciesFormDef, speciesDraftFormSchema, type SpeciesFormValues } from './species-form-def'
import { createHeritageOptionCampaignAccessDefaults } from './species-trait-form-schema'
import { createTraitRowDefaultValues } from './species-trait-form-values'

const SRD_SPECIES = loadSeedSpecies('srd-cc-5.2.1')

// ---------------------------------------------------------------------------
// Type-level drift guard (compile-time — runs in the vitest type-checker pass)
// ---------------------------------------------------------------------------

it('type: toInput return type matches CreateSpeciesInput', () => {
  expectTypeOf(speciesFormDef.toInput).returns.toEqualTypeOf<CreateSpeciesInput>()
})

// ---------------------------------------------------------------------------
// Round-trip tests
// ---------------------------------------------------------------------------

describe('speciesFormDef round-trips', () => {
  for (const species of SRD_SPECIES) {
    it(`${species.slug}: toFormValues → toInput → schema.parse`, () => {
      const formValues = speciesFormDef.toFormValues(species) as SpeciesFormValues
      const input = speciesFormDef.toInput(formValues)
      expect(() => createSpeciesInputSchema.parse(input)).not.toThrow()
    })

    it(`${species.slug}: name and slug are preserved`, () => {
      const formValues = speciesFormDef.toFormValues(species) as SpeciesFormValues
      const input = speciesFormDef.toInput(formValues)
      expect(input.name).toBe(species.name)
      expect(input.slug).toBe(species.slug)
    })

    it(`${species.slug}: creatureType, sizes, and movement are preserved`, () => {
      const formValues = speciesFormDef.toFormValues(species) as SpeciesFormValues
      const input = speciesFormDef.toInput(formValues)
      expect(input.creatureType).toBe(species.creatureType)
      expect(input.sizes).toEqual(species.sizes)
      expect(input.movement).toEqual(species.movement)
    })

    it(`${species.slug}: trait count is preserved`, () => {
      const formValues = speciesFormDef.toFormValues(species) as SpeciesFormValues
      const input = speciesFormDef.toInput(formValues)
      expect(input.traits).toHaveLength(species.traits.length)
    })

    it(`${species.slug}: trait ids and resolved names are preserved`, () => {
      const formValues = speciesFormDef.toFormValues(species) as SpeciesFormValues
      const input = speciesFormDef.toInput(formValues, { entity: species })
      for (let i = 0; i < species.traits.length; i++) {
        expect(input.traits[i]?.id).toBe(species.traits[i]?.id)
        expect(resolvedDisplayNameName(resolveTraitDisplayName(input.traits[i]!))).toBe(
          resolvedDisplayNameName(resolveTraitDisplayName(species.traits[i]!)),
        )
      }
    })
  }

  it('dragonborn: draconic ancestry heritage is preserved', () => {
    const dragonborn = SRD_SPECIES.find((s) => s.slug === 'dragonborn')!
    const formValues = speciesFormDef.toFormValues(dragonborn) as SpeciesFormValues
    const input = speciesFormDef.toInput(formValues)
    expect(input.heritage?.id).toBe('draconic-ancestry')
    expect(input.heritage?.name).toBe('Draconic Ancestry')
    expect(input.heritage?.options.length).toBeGreaterThan(0)
  })

  it('dragonborn: ancestry option resistances are preserved (grantGroups)', () => {
    const dragonborn = SRD_SPECIES.find((s) => s.slug === 'dragonborn')!
    const formValues = speciesFormDef.toFormValues(dragonborn) as SpeciesFormValues
    const input = speciesFormDef.toInput(formValues)
    const firstOption = input.heritage?.options[0]
    const defaultGrants =
      firstOption && (firstOption.kind === 'grant' || firstOption.kind === 'custom')
        ? (firstOption.grantGroups?.[0]?.grants ?? [])
        : []
    expect(
      defaultGrants.some((g) => g.kind === 'resistances' && g.damageTypes.includes('acid')),
    ).toBe(true)
    expect(
      defaultGrants.some((g) => g.kind === 'damageType' && g.damageTypes.includes('acid')),
    ).toBe(true)
  })

  it('dwarf: languageAffinities round-trip through form values', () => {
    const dwarf = SRD_SPECIES.find((s) => s.slug === 'dwarf')!
    const formValues = speciesFormDef.toFormValues(dwarf) as SpeciesFormValues
    expect(formValues.languageAffinities).toEqual(['dwarvish'])

    const input = speciesFormDef.toInput(formValues)
    expect(input.languageAffinities).toEqual(['dwarvish'])
  })

  it('tiefling: omits languageAffinities when empty on save', () => {
    const tiefling = SRD_SPECIES.find((s) => s.slug === 'tiefling')!
    const formValues = speciesFormDef.toFormValues(tiefling) as SpeciesFormValues
    expect(formValues.languageAffinities).toEqual([])

    const input = speciesFormDef.toInput(formValues)
    expect(input.languageAffinities).toBeUndefined()
  })

  it('elf: darkvision sense template is preserved', () => {
    const elf = SRD_SPECIES.find((s) => s.slug === 'elf')!
    const formValues = speciesFormDef.toFormValues(elf) as SpeciesFormValues
    const input = speciesFormDef.toInput(formValues)
    const darkvisionTrait = input.traits.find((t) => t.id === 'darkvision')
    expect(darkvisionTrait).toMatchObject({
      kind: 'template',
      templateId: 'sense-darkvision',
      config: { range: 60 },
    })
  })
})

describe('speciesFormDef create vs update modes', () => {
  it('create: derives slug and assigns trait ids for new rows', () => {
    const formValues = {
      ...speciesFormDef.createDefaultValues,
      name: 'Custom Species',
      traits: [
        {
          kind: 'custom',
          name: 'Darkvision',
          overrideDisplay: false,
          grantGroups: [],
          available: true,
        },
      ],
    } as SpeciesFormValues
    const input = speciesFormDef.toInput(formValues)
    expect(input.slug).toBe(deriveContentKey('Custom Species'))
    expect(input.traits[0]?.id).toBe('darkvision')
  })

  it('update: omits slug and preserves trait ids when names change', () => {
    const elf = SRD_SPECIES.find((s) => s.slug === 'elf')!
    const formValues = speciesFormDef.toFormValues(elf) as SpeciesFormValues
    formValues.name = 'Renamed Elf'
    const customTrait = formValues.traits.find((t) => t.kind === 'custom')
    const customTraitId = elf.traits.find((t) => t.kind === 'custom')!.id
    customTrait!.name = 'Renamed Trait'
    const input = speciesFormDef.toInput(formValues, { entity: elf })
    expect(input).not.toHaveProperty('slug')
    expect(input.traits.find((t) => t.id === customTraitId)?.id).toBe(customTraitId)
  })

  it('update: preserves heritage option ids when names change', () => {
    const dragonborn = SRD_SPECIES.find((s) => s.slug === 'dragonborn')!
    const formValues = speciesFormDef.toFormValues(dragonborn) as SpeciesFormValues
    const optionId = dragonborn.heritage?.options[0]?.id
    formValues.heritage!.options[0]!.name = 'Renamed Ancestry'
    const input = speciesFormDef.toInput(formValues, { entity: dragonborn })
    expect(input.heritage?.options[0]?.id).toBe(optionId)
  })

  it('maps elf darkvision to the sense template trait row', () => {
    const elf = SRD_SPECIES.find((s) => s.slug === 'elf')!
    const formValues = speciesFormDef.toFormValues(elf) as SpeciesFormValues
    const darkvision = formValues.traits.find((t) => t.id === 'darkvision')
    expect(darkvision?.kind).toBe('template')
    expect(darkvision?.templateId).toBe('sense-darkvision')
    expect(darkvision?.overrideDisplay).toBe(false)
  })

  it('round-trips grant trait display overrides when overrideDisplay is enabled', () => {
    const human = SRD_SPECIES.find((s) => s.slug === 'human')!
    const formValues = speciesFormDef.toFormValues(human) as SpeciesFormValues
    formValues.traits = [
      {
        ...createTraitRowDefaultValues(),
        id: 'superior-darkvision',
        kind: 'grant',
        grantGroups: [
          { grants: [{ kind: 'resistances', id: 'resist-1', damageTypes: ['poison'] }] },
        ],
        overrideDisplay: true,
        nameOverride: 'Poison Resilience',
        details: '<p>Custom homebrew wording.</p>',
        available: true,
      },
    ]
    const input = speciesFormDef.toInput(formValues, { entity: human })
    const trait = input.traits.find((t) => t.kind === 'grant')
    expect(trait?.kind).toBe('grant')
    expect(trait?.kind === 'grant' && trait.nameOverride).toBe('Poison Resilience')
    expect(trait?.kind === 'grant' && trait.details).toBe('<p>Custom homebrew wording.</p>')
  })

  it('new authored trait defaults to custom and remains custom after save/reload', () => {
    const elf = SRD_SPECIES.find((s) => s.slug === 'elf')!
    const formValues = speciesFormDef.toFormValues(elf) as SpeciesFormValues
    formValues.traits = [{ ...createTraitRowDefaultValues(), name: 'Keen Senses' }]
    const input = speciesFormDef.toInput(formValues, { entity: elf })
    expect(input.traits).toHaveLength(1)
    expect(input.traits[0]?.kind).toBe('custom')

    const reloaded = speciesFormDef.toFormValues({
      ...elf,
      traits: input.traits,
    }) as SpeciesFormValues
    expect(reloaded.traits[0]?.kind).toBe('custom')
  })

  it('existing grant trait remains grant after grant edit and reload', () => {
    const human = SRD_SPECIES.find((s) => s.slug === 'human')!
    const formValues = speciesFormDef.toFormValues(human) as SpeciesFormValues
    formValues.traits = [
      {
        ...createTraitRowDefaultValues(),
        id: 'darkvision-grant',
        kind: 'grant',
        grantGroups: [
          {
            grants: [
              { kind: 'movement', id: 'move-1', mode: 'walk', operation: 'increase', feet: 5 },
            ],
          },
        ],
        available: true,
      },
    ]
    const movementTrait = formValues.traits[0]!
    const movementRow = movementTrait.grantGroups
      .flatMap((group) => group.grants)
      .find((grant) => grant.kind === 'movement' && grant.operation === 'increase')
    expect(movementRow).toBeDefined()
    movementRow!.feet = 10

    const input = speciesFormDef.toInput(formValues, { entity: human })
    const saved = input.traits.find((t) => t.kind === 'grant')
    expect(saved?.kind).toBe('grant')

    const reloaded = speciesFormDef.toFormValues({
      ...human,
      traits: input.traits,
    }) as SpeciesFormValues
    const reloadedGrant = reloaded.traits.find((t) => t.kind === 'grant')
    expect(reloadedGrant?.kind).toBe('grant')
    const reloadedMovement = reloadedGrant?.grantGroups
      .flatMap((group) => group.grants)
      .find((grant) => grant.kind === 'movement' && grant.operation === 'increase')
    expect(reloadedMovement?.feet).toBe(10)
  })

  it('heritage option create/save/reload stays custom', () => {
    const dragonborn = SRD_SPECIES.find((s) => s.slug === 'dragonborn')!
    const formValues = speciesFormDef.toFormValues(dragonborn) as SpeciesFormValues
    expect(formValues.heritage?.options.every((option) => option.kind === 'custom')).toBe(true)

    formValues.heritage!.options.push({
      ...createTraitRowDefaultValues(),
      kind: 'custom',
      name: 'Homebrew Ancestry',
      campaignAccess: createHeritageOptionCampaignAccessDefaults(),
    })
    const input = speciesFormDef.toInput(formValues, { entity: dragonborn })
    expect(input.heritage?.options.every((option) => option.kind === 'custom')).toBe(true)

    const reloaded = speciesFormDef.toFormValues({
      ...dragonborn,
      heritage: input.heritage,
    }) as SpeciesFormValues
    expect(reloaded.heritage?.options.every((option) => option.kind === 'custom')).toBe(true)
  })

  it('draft: accepts name and creature type only', () => {
    const input = speciesFormDef.toInput(
      {
        name: '',
        creatureType: 'humanoid',
        sizes: [],
        movement: [],
        traits: [],
      } as SpeciesFormValues,
      undefined,
      'draft',
    )
    expect(input.name).toBe('Untitled Species')
    expect(input.creatureType).toBe('humanoid')
    expect(input.sizes).toEqual([])
    expect(input.movement).toEqual({})
    expect(input.traits).toEqual([])
  })

  it('draft: omits in-progress movement rows on persist', () => {
    const input = speciesFormDef.toInput(
      {
        name: 'Draft Species',
        creatureType: 'humanoid',
        sizes: [],
        movement: [{ mode: '', feet: undefined }],
        traits: [],
      } as SpeciesFormValues,
      undefined,
      'draft',
    )
    expect(input.movement).toEqual({})
  })

  it('draft: persists complete movement rows and omits empty appended rows', () => {
    const input = speciesFormDef.toInput(
      {
        name: 'Draft Species',
        creatureType: 'humanoid',
        sizes: [],
        movement: [
          { mode: 'walk', feet: 30 },
          { mode: '', feet: undefined },
        ],
        traits: [],
      } as SpeciesFormValues,
      undefined,
      'draft',
    )
    expect(input.movement).toEqual({ walk: 30 })
  })

  it('draft form schema: allows heritage options with empty grant rows', () => {
    expect(() =>
      speciesDraftFormSchema.parse({
        name: 'Custom Species',
        creatureType: 'humanoid',
        sizes: [],
        movement: [],
        traits: [],
        heritage: {
          name: 'Lineage',
          choose: 1,
          options: [
            {
              kind: 'custom',
              overrideDisplay: false,
              grantGroups: [],
              campaignAccess: createHeritageOptionCampaignAccessDefaults(),
            },
          ],
        },
      }),
    ).not.toThrow()
  })

  it('draft form schema: retains incomplete grant-kind heritage options', () => {
    expect(
      speciesDraftFormSchema.safeParse({
        name: 'Custom Species',
        creatureType: 'humanoid',
        sizes: [],
        movement: [],
        traits: [],
        heritage: {
          name: 'Lineage',
          choose: 1,
          options: [{ kind: 'grant', overrideDisplay: false, grantGroups: [] }],
        },
      }).success,
    ).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// buildFields smoke test (no rendering needed)
// ---------------------------------------------------------------------------

describe('speciesFormDef.buildFields', () => {
  it('returns a non-empty array', () => {
    const fields = speciesFormDef.buildFields({})
    expect(fields.length).toBeGreaterThan(0)
  })

  it('schema has a parse function', () => {
    expect(speciesFormDef.schema.parse).toBeTypeOf('function')
  })

  it('queryKey returns non-empty array', () => {
    const key = speciesFormDef.queryKey('campaign-123')
    expect(Array.isArray(key)).toBe(true)
    expect(key.length).toBeGreaterThan(0)
  })
})

describe('speciesFormDef.buildTabs', () => {
  it('returns four tabs with expected ids', () => {
    const tabs = speciesFormDef.buildTabs!({})
    expect(tabs).toHaveLength(4)
    expect(tabs.map((tab) => tab.id)).toEqual(['basics', 'traits', 'heritage', 'rules'])
    expect(tabs.every((tab) => tab.leadingIcon)).toBe(true)
  })
})
