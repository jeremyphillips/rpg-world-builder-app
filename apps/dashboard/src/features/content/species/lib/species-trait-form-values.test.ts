import {
  createSpeciesInputSchema,
  resolutionEffectIdSchema,
  savingThrowResolutionSchema,
} from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import {
  createTraitRowDefaultValues,
  traitFromFormRow,
  traitToFormRow,
  traitsFromFormValues,
} from './species-trait-form-values'
import type { TraitRowForm } from './species-trait-form-schema'

describe('createTraitRowDefaultValues', () => {
  it('seeds a complete custom row', () => {
    expect(createTraitRowDefaultValues()).toMatchObject({
      kind: 'custom',
      overrideDisplay: false,
      name: '',
      description: '',
      grantGroups: [],
    })
  })
})

describe('trait form row hydration', () => {
  it('always supplies kind for custom and grant traits', () => {
    expect(
      traitToFormRow({
        kind: 'custom',
        id: 'keen-senses',
        name: 'Keen Senses',
      }).kind,
    ).toBe('custom')

    expect(
      traitToFormRow({
        kind: 'grant',
        id: 'darkvision',
        grantGroups: [
          { grants: [{ id: 'sense-1', kind: 'sense', type: 'darkvision', range: 60 }] },
        ],
      }).kind,
    ).toBe('grant')
  })

  it('preserves grant kind after editing grant fields', () => {
    const row = traitToFormRow({
      kind: 'grant',
      id: 'darkvision',
      grantGroups: [{ grants: [{ id: 'sense-2', kind: 'sense', type: 'darkvision', range: 60 }] }],
    })
    const senseRow = row.grantGroups
      .flatMap((group) => group.grants)
      .find((grant) => grant.kind === 'sense')
    expect(senseRow).toBeDefined()
    senseRow!.range = 120

    const saved = traitsFromFormValues([row])
    expect(saved[0]?.kind).toBe('grant')
    expect(
      saved[0]?.kind === 'grant' &&
        saved[0].grantGroups[0]?.grants.some(
          (grant) => grant.kind === 'sense' && grant.type === 'darkvision' && grant.range === 120,
        ),
    ).toBe(true)
  })
})

describe('save trait form round-trip', () => {
  const effectId = resolutionEffectIdSchema.parse('pulse')

  it('round-trips resolution through form values and publish input', () => {
    const persisted = traitToFormRow({
      kind: 'save',
      id: 'heat',
      name: 'Heat Pulse',
      resolution: savingThrowResolutionSchema.parse({
        selectionMode: 'targets',
        target: { count: 1, kind: 'creature', proximity: { kind: 'reach' } },
        method: {
          kind: 'saving-throw',
          ability: 'con',
          dcSource: { kind: 'fixed', dc: 13 },
        },
        effects: [
          {
            id: effectId,
            kind: 'damage',
            roll: { dice: { count: 2, faces: 6 } },
            damageType: 'fire',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId, amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId, amount: 'half' }],
          },
        ],
      }),
    })
    expect(persisted.kind).toBe('save')

    const row = { ...persisted, id: 'heat' }
    const saved = traitsFromFormValues([row])
    expect(saved[0]).toMatchObject({ kind: 'save', name: 'Heat Pulse' })

    const resolution = savingThrowResolutionSchema.parse(row.resolution)
    const unlinkedId = resolutionEffectIdSchema.parse('unlinked')
    const [effect] = resolution.effects ?? []
    const edited = {
      ...row,
      resolution: {
        ...resolution,
        effects: [...(resolution.effects ?? []), { ...effect, id: unlinkedId }],
        outcomes: [...(resolution.outcomes ?? [])].reverse(),
      },
    } as typeof row
    expect(traitsFromFormValues([edited])).toEqual(saved)

    const publishCheck = createSpeciesInputSchema.safeParse({
      slug: 'test-folk',
      name: 'Test Folk',
      creatureType: 'humanoid',
      sizes: ['medium'],
      movement: { walk: 30 },
      traits: saved,
    })
    expect(publishCheck.success).toBe(true)

    const rehydrated = traitToFormRow(traitFromFormRow({ ...persisted, id: 'heat' }))
    expect(rehydrated.resolution).toEqual(persisted.resolution)
  })
})

describe('traitRowNameForIdAssignment', () => {
  it('keeps empty custom trait names in saved JSON', () => {
    const rows: TraitRowForm[] = [
      {
        kind: 'custom',
        name: '',
        description: '',
        grantGroups: [],
        overrideDisplay: false,
        available: true,
      },
      {
        kind: 'custom',
        name: '',
        description: '',
        grantGroups: [],
        overrideDisplay: false,
        available: true,
      },
    ]
    const saved = traitsFromFormValues(rows)
    expect(saved).toHaveLength(2)
    for (const trait of saved) {
      expect(trait.kind).toBe('custom')
      if (trait.kind === 'custom') {
        expect(trait.name).toBe('')
      }
    }
    expect(JSON.stringify(saved)).not.toMatch(/Trait \d/)
  })

  it('keeps stable ids and empty custom names after rename and reorder', () => {
    const rows: TraitRowForm[] = [
      {
        kind: 'custom',
        name: '',
        description: '',
        grantGroups: [],
        overrideDisplay: false,
        available: true,
      },
      {
        kind: 'custom',
        name: '',
        description: '',
        grantGroups: [],
        overrideDisplay: false,
        available: true,
      },
    ]
    const firstPass = traitsFromFormValues(rows)
    expect(firstPass).toHaveLength(2)
    const [firstId, secondId] = firstPass.map((trait) => trait.id)
    expect(firstId).toBeTruthy()
    expect(secondId).toBeTruthy()
    expect(firstId).not.toBe(secondId)

    const reordered: TraitRowForm[] = [
      {
        ...rows[1]!,
        id: secondId,
        name: 'Keen Hearing',
      },
      {
        ...rows[0]!,
        id: firstId,
        name: '',
      },
    ]
    const saved = traitsFromFormValues(reordered, firstPass)
    expect(saved.map((trait) => trait.id)).toEqual([secondId, firstId])
    expect(saved[0]).toMatchObject({ kind: 'custom', name: 'Keen Hearing' })
    expect(saved[1]).toMatchObject({ kind: 'custom', name: '' })
    expect(JSON.stringify(saved)).not.toMatch(/Trait \d/)
  })
})

describe('template trait form round-trip', () => {
  it('round-trips sense template range through configSchema', () => {
    const hydrated = traitToFormRow({
      kind: 'template',
      id: 'darkvision',
      templateId: 'sense-darkvision',
      config: { range: 120 },
    })
    expect(hydrated.config?.range).toBe(120)

    const saved = traitsFromFormValues([{ ...hydrated, id: 'darkvision' }])
    expect(saved[0]).toMatchObject({
      kind: 'template',
      templateId: 'sense-darkvision',
      config: { range: 120 },
    })
  })

  it('does not coerce a missing range to 60 on save', () => {
    const row = traitToFormRow({
      kind: 'template',
      id: 'darkvision',
      templateId: 'sense-darkvision',
    })
    const saved = traitsFromFormValues([{ ...row, id: 'darkvision' }])
    expect(saved[0]?.kind === 'template' && saved[0].config).toBeUndefined()
  })

  it('round-trips legendary resistance uses object', () => {
    const hydrated = traitToFormRow({
      kind: 'template',
      id: 'legendary-resistance',
      templateId: 'legendary-resistance',
      config: { uses: { normal: 3 } },
    })

    const saved = traitsFromFormValues([{ ...hydrated, id: 'legendary-resistance' }])
    expect(saved[0]).toMatchObject({
      kind: 'template',
      templateId: 'legendary-resistance',
      config: { uses: { normal: 3 } },
    })
  })
})
