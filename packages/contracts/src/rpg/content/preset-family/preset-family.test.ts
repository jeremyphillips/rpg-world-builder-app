import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import '../mechanical-definition-registrations'
import {
  savePresetDraftSchema,
  savePresetPublishSchema,
} from '../action/action-preset-family-schemas'
import {
  buildBreathPresetResolution,
  buildGenericFixedAreaSaveDraftShell,
} from '../action/save-breath-initialization'
import {
  breathWeaponFamily,
  naturalAttackFamily,
} from '../action/action-preset-family-registrations'
import { lightSensitivityFamily } from '../creature/traits/creature-trait-template-mechanical-registrations'
import { createMechanicalDefinition, CUSTOM_CONFIGURATION_LABEL } from './define-family'
import { isAcquisitionSelection } from './acquisition-selection'
import { getFlatRecognizedPreset, getPresetFamily } from './mechanical-definition-registry'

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

  it('registers a family with an empty preset list', () => {
    const definition = createMechanicalDefinition({
      namespace: 'creature-trait',
      id: 'empty-family-probe',
      label: 'Empty Family Probe',
      schemas: { publishSchema: z.object({}).strict(), draftSchema: z.object({}).strict() },
      acquisitionTarget: { definition: 'trait-template', templateId: 'empty-family-probe' },
      hosts: ['species'],
    })
    const emptyHandle = definition.defineFamily({
      id: 'empty-only',
      label: 'Empty Only',
      presets: [],
      generic: { description: 'Configure without named presets.', initialConfig: {} },
    })
    const registered = getPresetFamily('creature-trait', 'empty-family-probe', 'empty-only')
    expect(registered?.presets).toEqual([])

    const emptyDraft = emptyHandle.generic().createDraft('empty-row')
    expect(emptyDraft).toMatchObject({
      id: 'empty-row',
      templateId: 'empty-family-probe',
      familyId: 'empty-only',
    })
    expect(emptyDraft).not.toHaveProperty('recognizedPresetId')

    const siblingHandle = definition.defineFamily({
      id: 'with-preset',
      label: 'With Preset',
      generic: { description: 'Configure without named presets.', initialConfig: {} },
      presets: [{ id: 'named', label: 'Named', initialConfig: {} }],
    })
    const siblingDraft = siblingHandle.generic().createDraft('sibling-row')
    expect(siblingDraft).toMatchObject({
      id: 'sibling-row',
      templateId: 'empty-family-probe',
      familyId: 'with-preset',
    })
    expect(siblingDraft).not.toHaveProperty('recognizedPresetId')
    expect(emptyDraft).toMatchObject({
      kind: (siblingDraft as { kind: string }).kind,
    })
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
