import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import '../../mechanical-definition-registrations'
import {
  savePresetDraftSchema,
  savePresetPublishSchema,
} from '../../monster/action/presets/action-preset-family-schemas'
import {
  buildBreathPresetResolution,
  buildGenericFixedAreaSaveDraftShell,
} from '../../monster/action/presets/save-breath-initialization'
import {
  breathWeaponFamily,
  naturalAttackFamily,
} from '../../monster/action/presets/action-preset-family-registrations'
import { lightSensitivityFamily } from '../../creature/traits/creature-trait-template-mechanical-registrations'
import { createMechanicalDefinition, CUSTOM_CONFIGURATION_LABEL } from '../define-family'
import { isAcquisitionSelection } from '../acquisition-selection'
import {
  getFlatRecognizedPreset,
  getPresetFamily,
  getRegisteredMechanicalDefinition,
} from '../mechanical-definition-registry'

describe('preset family registration', () => {
  it('parses a generic fixed-area save draft shell for assignment', () => {
    const shell = buildGenericFixedAreaSaveDraftShell()
    expect(savePresetDraftSchema.safeParse({ resolution: shell }).success).toBe(true)
    expect(shell).toMatchObject({ selectionMode: 'self' })
    expect(shell).not.toHaveProperty('target')
    const draft = breathWeaponFamily.generic().createDraft('generic-breath')
    expect(draft).toMatchObject({ kind: 'save', familyId: 'breath-weapon' })
    expect(draft).not.toHaveProperty('resolution')
  })

  it('exposes a generic selection without recognizedPresetId', () => {
    const selection = naturalAttackFamily.generic()
    expect(isAcquisitionSelection(selection)).toBe(true)
    const draft = selection.createDraft('row-1')
    expect(draft).toMatchObject({
      id: 'row-1',
      kind: 'natural-weapon',
      familyId: 'natural-attack',
    })
    expect(draft).not.toHaveProperty('recognizedPresetId')
  })

  it('isolates registered defaults from inputs, lookups, and acquired drafts', () => {
    const schema = z.object({ nested: z.object({ values: z.array(z.number()) }) })
    const target = { definition: 'monster-action', kind: 'custom' } as const
    const input = { nested: { values: [1] } }
    const searchTerms = ['original']
    const definition = createMechanicalDefinition({
      namespace: 'monster-action',
      id: 'immutable-probe',
      label: 'Immutable Probe',
      schemas: { publishSchema: schema, draftSchema: schema },
      acquisitionTarget: target,
      hosts: ['monster'],
    })
    const handle = definition.defineFamily({
      id: 'immutable-family',
      label: 'Immutable Family',
      generic: { description: 'Configure.', initialConfig: input, searchTerms },
      presets: [],
    })
    input.nested.values.push(2)
    searchTerms.push('changed')

    const lookup = getRegisteredMechanicalDefinition('monster-action', 'immutable-probe')
    expect(lookup).toBeDefined()
    expect(Reflect.set(lookup?.acquisitionTarget ?? {}, 'kind', 'save')).toBe(false)
    expect(Reflect.set(lookup?.hosts ?? [], '0', 'species')).toBe(false)
    Reflect.apply(Map.prototype.clear, lookup?.families, [])

    const registration = getPresetFamily('monster-action', 'immutable-probe', handle.id)
    expect(registration?.generic.searchTerms).toEqual(['original'])
    const draft = handle.generic().createDraft('first')
    const nested = draft.nested as typeof input.nested
    nested.values.push(3)
    expect(handle.generic().createDraft('second')).toMatchObject({
      kind: 'custom',
      nested: { values: [1] },
    })
  })

  it('rejects unknown keys on strict registration parse', () => {
    const definition = createMechanicalDefinition({
      namespace: 'monster-action',
      id: 'probe',
      label: 'Probe',
      schemas: {
        publishSchema: z.object({ a: z.number() }).strict(),
        draftSchema: z.object({}).strict(),
      },
      acquisitionTarget: { definition: 'monster-action', kind: 'custom' },
      hosts: ['monster'],
    })
    expect(() =>
      definition.defineFamily({
        id: 'probe-family',
        label: 'Probe Family',
        generic: { description: CUSTOM_CONFIGURATION_LABEL, initialConfig: {} },
        presets: [
          {
            id: 'bad',
            label: 'Bad',
            // @ts-expect-error — exercises runtime unknown-key rejection
            initialConfig: { a: 1, unexpected: true },
          },
        ],
      }),
    ).toThrow(/unknown key/i)
  })

  it('registers a family with an empty preset list when family id matches the definition id', () => {
    const familyProbeId = 'empty-family-probe'
    const definition = createMechanicalDefinition({
      namespace: 'creature-trait',
      id: familyProbeId,
      label: 'Empty Family Probe',
      schemas: { publishSchema: z.object({}).strict(), draftSchema: z.object({}).strict() },
      acquisitionTarget: { definition: 'trait-template', templateId: familyProbeId },
      hosts: ['species'],
    })
    const emptyHandle = definition.defineFamily({
      id: familyProbeId,
      label: 'Empty Family Probe',
      presets: [],
      generic: { description: 'Configure without named presets.', initialConfig: {} },
    })
    const registered = getPresetFamily('creature-trait', familyProbeId, familyProbeId)
    expect(registered?.presets).toEqual([])

    const emptyDraft = emptyHandle.generic().createDraft('empty-row')
    expect(emptyDraft).toMatchObject({
      id: 'empty-row',
      templateId: familyProbeId,
      familyId: familyProbeId,
    })
    expect(emptyDraft).not.toHaveProperty('recognizedPresetId')

    const lightGeneric = lightSensitivityFamily.generic().createDraft('ls-generic')
    expect(lightGeneric).toMatchObject({
      templateId: 'light-sensitivity',
      familyId: 'light-sensitivity',
    })
    expect(lightGeneric).not.toHaveProperty('recognizedPresetId')
    expect(emptyDraft).toMatchObject({ kind: (lightGeneric as { kind: string }).kind })
  })

  it('throws when the same namespace and definition id registers twice', () => {
    expect(() =>
      createMechanicalDefinition({
        namespace: 'creature-trait',
        id: 'pack-tactics',
        label: 'Pack Tactics',
        schemas: { publishSchema: z.object({}).strict(), draftSchema: z.object({}).strict() },
        acquisitionTarget: { definition: 'trait-template', templateId: 'pack-tactics' },
        hosts: ['species', 'monster'],
      }),
    ).toThrow(/Duplicate mechanical definition/)
  })

  it('does not copy generic description onto presets that omit description', () => {
    const definition = createMechanicalDefinition({
      namespace: 'monster-action',
      id: 'description-ownership-probe',
      label: 'Description Probe',
      schemas: {
        publishSchema: z.object({ value: z.number() }).strict(),
        draftSchema: z.object({}).strict(),
      },
      acquisitionTarget: { definition: 'monster-action', kind: 'custom' },
      hosts: ['monster'],
    })
    definition.defineFamily({
      id: 'description-ownership',
      label: 'Description Ownership',
      generic: {
        description: 'Generic configuration sentence.',
        initialConfig: {},
      },
      presets: [{ id: 'undescribed', label: 'Undescribed', initialConfig: { value: 1 } }],
    })
    const family = getPresetFamily(
      'monster-action',
      'description-ownership-probe',
      'description-ownership',
    )
    expect(family?.generic.description).toBe('Generic configuration sentence.')
    const preset = family?.presets[0]
    expect(preset?.description).toBeUndefined()
    expect(preset?.description).not.toBe(family?.generic.description)
  })

  it('keeps assignment description in publishConfig separate from registry acquisition description', () => {
    const BREATH_WEAPON_DC_SOURCE = {
      kind: 'ability',
      reference: { kind: 'ability', ability: 'con' },
      proficient: true,
    } as const
    const BREATH_WEAPON_RECHARGE = { kind: 'recharge', minRoll: 5 } as const
    const acquisitionHint = 'Exhale cold for damage (acquisition menu).'
    const assignmentDescription = 'Ancient dragons use a 90-foot cone.'
    const definition = createMechanicalDefinition({
      namespace: 'monster-action',
      id: 'save-assignment-description-probe',
      label: 'Save Assignment Description',
      schemas: {
        publishSchema: savePresetPublishSchema,
        draftSchema: savePresetDraftSchema,
      },
      acquisitionTarget: { definition: 'monster-action', kind: 'save' },
      hosts: ['monster'],
    })
    const handle = definition.defineFamily({
      id: 'assignment-description',
      label: 'Assignment Description',
      generic: {
        description: 'Configure area, saving throws, and effects.',
        initialConfig: {},
      },
      presets: [
        {
          id: 'cold-breath-probe',
          label: 'Cold Breath Probe',
          description: acquisitionHint,
          initialConfig: {
            resolution: buildBreathPresetResolution('cold-breath', {
              dcSource: BREATH_WEAPON_DC_SOURCE,
            }),
            limitedUse: BREATH_WEAPON_RECHARGE,
            description: assignmentDescription,
          },
        },
      ],
    })
    const family = getPresetFamily(
      'monster-action',
      'save-assignment-description-probe',
      'assignment-description',
    )
    const preset = family?.presets[0]
    expect(preset?.description).toBe(acquisitionHint)
    expect(preset?.publishConfig).toMatchObject({ description: assignmentDescription })
    expect(preset?.publishConfig.description).not.toBe(preset?.description)

    const draft = handle.preset('cold-breath-probe').createDraft('row-cold')
    expect(draft).toMatchObject({
      id: 'row-cold',
      kind: 'save',
      familyId: 'assignment-description',
      recognizedPresetId: 'cold-breath-probe',
      description: assignmentDescription,
    })
  })

  it('persists preset and generic acquisition metadata on registered families', () => {
    const deathBurst = getPresetFamily('creature-trait', 'death-burst', 'death-burst')
    expect(deathBurst?.generic).toMatchObject({
      description: 'Configure a damaging effect on death.',
      searchTerms: ['explode', 'death', 'burst'],
    })
    expect(deathBurst?.presets[0]).toMatchObject({
      id: 'death-throes',
      description: 'Damage nearby creatures on death.',
    })
    expect(deathBurst?.generic.searchTerms).not.toEqual(expect.arrayContaining(['abyss', 'fire']))

    const constrict = getFlatRecognizedPreset('monster-action', 'save', 'constrict')
    expect(constrict?.description).toBe('Squeeze a creature and deal damage.')
  })

  it('registers sunlight sensitivity on the light-sensitivity template family', () => {
    const selection = lightSensitivityFamily.preset('sunlight-sensitivity')
    const draft = selection.createDraft('sunlight')
    expect(draft).toMatchObject({
      kind: 'template',
      templateId: 'light-sensitivity',
      familyId: 'light-sensitivity',
      recognizedPresetId: 'sunlight-sensitivity',
      config: { exposureKind: 'sunlight', rollTargets: ['attack', 'ability-check'] },
    })
  })
})
