import type { ZodType } from 'zod'

import { GRAPPLE_DAMAGE_RELATIONSHIP_IDS } from '../../vocab/grapple-damage-relationship'
import {
  createMechanicalDefinition,
  type DefineFamilyInput,
  type PresetFamilyHandle,
} from '../preset-family/define-family'
import {
  amphibiousnessMechanicalDraft,
  amphibiousnessMechanicalPublish,
  damageAbsorptionMechanicalDraft,
  damageAbsorptionMechanicalPublish,
  damageAuraMechanicalDraft,
  damageAuraMechanicalPublish,
  deathBurstMechanicalDraft,
  deathBurstMechanicalPublish,
  elementalFormMechanicalDraft,
  elementalFormMechanicalPublish,
  flexibleFormMechanicalDraft,
  flexibleFormMechanicalPublish,
  grappleDamageMechanicalDraft,
  grappleDamageMechanicalPublish,
} from './trait-preset-initialization-schemas'
import { registerTraitPresetSaveTargetingDefinition } from '../lib/resolution/trait-preset-save-targeting-definition'

const DAMAGE_AURA_GENERIC = {
  emanationFeet: 10,
  timing: 'start' as const,
  affected: 'each' as const,
  damageRoll: { dice: { count: 1, faces: 6 } },
  damageTypeId: 'fire' as const,
}

const GRAPPLE_DAMAGE_GENERIC = {
  relationships: [...GRAPPLE_DAMAGE_RELATIONSHIP_IDS],
  damageRoll: { dice: { count: 1, faces: 6 } },
  damageTypeId: 'piercing' as const,
}

const FLEXIBLE_FORM_GENERIC = {
  passageWidth: { value: 1, unit: 'in' as const },
}

const ELEMENTAL_FORM_GENERIC = {
  passageWidth: { value: 1, unit: 'in' as const },
  occupiedSpace: 'any' as const,
}

function registerFamily<TPresetId extends string>(input: {
  definitionId: string
  label: string
  publishSchema: ZodType
  draftSchema: ZodType
  family: DefineFamilyInput<TPresetId>
}): PresetFamilyHandle<TPresetId> {
  const definition = createMechanicalDefinition({
    namespace: 'creature-trait',
    id: input.definitionId,
    label: input.label,
    schemas: {
      publishSchema: input.publishSchema,
      draftSchema: input.draftSchema,
    },
    acquisitionTarget: { definition: 'monster-trait', definitionId: input.definitionId },
    hosts: ['monster'],
  })
  return definition.defineFamily(input.family)
}

export const amphibiousnessFamily = registerFamily({
  definitionId: 'amphibiousness',
  label: 'Amphibiousness',
  publishSchema: amphibiousnessMechanicalPublish,
  draftSchema: amphibiousnessMechanicalDraft,
  family: {
    id: 'amphibiousness',
    label: 'Amphibiousness',
    generic: {
      description: 'Configure amphibious breathing.',
      initialConfig: {},
      searchTerms: [],
    },
    presets: [
      {
        id: 'amphibious',
        label: 'Amphibious',
        description: 'Breathe air and water.',
        searchTerms: ['amphibious', 'air', 'water', 'breathe', 'aquatic', 'swim'],
        initialConfig: {},
      },
      {
        id: 'limited-amphibiousness',
        label: 'Limited Amphibiousness',
        description: 'Breathe air and water; submerge regularly.',
        searchTerms: ['amphibious', 'air', 'water', 'breathe', 'aquatic', 'swim', 'submerge'],
        initialConfig: { submersionCount: 1, submersionUnit: 'hour' },
      },
    ],
  },
})

export const damageAbsorptionFamily = registerFamily({
  definitionId: 'damage-absorption',
  label: 'Damage Absorption',
  publishSchema: damageAbsorptionMechanicalPublish,
  draftSchema: damageAbsorptionMechanicalDraft,
  family: {
    id: 'damage-absorption',
    label: 'Damage Absorption',
    generic: {
      description: 'Configure absorption of a damage type.',
      initialConfig: { damageTypeId: 'fire' },
      searchTerms: ['heal', 'absorb', 'regain hp'],
    },
    presets: [
      {
        id: 'fire-absorption',
        label: 'Fire Absorption',
        description: 'Regain Hit Points from Fire damage.',
        searchTerms: ['fire absorption', 'fire', 'heal', 'absorb', 'regain hp'],
        initialConfig: { damageTypeId: 'fire' },
      },
      {
        id: 'lightning-absorption',
        label: 'Lightning Absorption',
        description: 'Regain Hit Points from Lightning damage.',
        searchTerms: ['lightning absorption', 'lightning', 'heal', 'absorb', 'regain hp'],
        initialConfig: { damageTypeId: 'lightning' },
      },
      {
        id: 'acid-absorption',
        label: 'Acid Absorption',
        description: 'Regain Hit Points from Acid damage.',
        searchTerms: ['acid absorption', 'acid', 'heal', 'absorb', 'regain hp', 'immune acid'],
        initialConfig: { damageTypeId: 'acid' },
      },
    ],
  },
})

export const damageAuraFamily = registerFamily({
  definitionId: 'damage-aura',
  label: 'Damage Aura',
  publishSchema: damageAuraMechanicalPublish,
  draftSchema: damageAuraMechanicalDraft,
  family: {
    id: 'damage-aura',
    label: 'Damage Aura',
    generic: {
      description: 'Configure damage dealt to nearby creatures.',
      initialConfig: DAMAGE_AURA_GENERIC,
      searchTerms: ['aura', 'emanation'],
    },
    presets: [
      {
        id: 'fire-aura',
        label: 'Fire Aura',
        description: 'Deal Fire damage to nearby creatures.',
        searchTerms: ['fire aura', 'fire', 'aura', 'emanation', 'burn'],
        initialConfig: DAMAGE_AURA_GENERIC,
      },
      {
        id: 'heat-aura',
        label: 'Heat Aura',
        description: 'Deal Fire damage to nearby creatures.',
        searchTerms: ['heat aura', 'heat', 'aura', 'emanation', 'burn'],
        initialConfig: { ...DAMAGE_AURA_GENERIC, damageTypeId: 'fire' as const },
      },
    ],
  },
})

export const flexibleFormFamily = registerFamily({
  definitionId: 'flexible-form',
  label: 'Flexible Form',
  publishSchema: flexibleFormMechanicalPublish,
  draftSchema: flexibleFormMechanicalDraft,
  family: {
    id: 'flexible-form',
    label: 'Flexible Form',
    generic: {
      description: 'Configure movement through narrow spaces.',
      initialConfig: FLEXIBLE_FORM_GENERIC,
      searchTerms: ['squeeze', 'narrow', 'inch'],
    },
    presets: [
      {
        id: 'amorphous',
        label: 'Amorphous',
        description: 'Move through spaces as narrow as 1 inch.',
        searchTerms: ['amorphous', 'squeeze', 'narrow', 'inch', 'ooze', 'slip through'],
        initialConfig: FLEXIBLE_FORM_GENERIC,
      },
      {
        id: 'compression',
        label: 'Compression',
        description: 'Move through spaces as narrow as 1 inch.',
        searchTerms: ['compression', 'squeeze', 'narrow', 'inch', 'compress', 'slip through'],
        initialConfig: FLEXIBLE_FORM_GENERIC,
      },
    ],
  },
})

export const elementalFormFamily = registerFamily({
  definitionId: 'elemental-form',
  label: 'Elemental Form',
  publishSchema: elementalFormMechanicalPublish,
  draftSchema: elementalFormMechanicalDraft,
  family: {
    id: 'elemental-form',
    label: 'Elemental Form',
    generic: {
      description: 'Configure movement through occupied spaces.',
      initialConfig: ELEMENTAL_FORM_GENERIC,
      searchTerms: ['occupy space', 'squeeze'],
    },
    presets: [
      {
        id: 'air-form',
        label: 'Air Form',
        description: 'Pass through narrow and occupied spaces.',
        searchTerms: ['air form', 'air', 'occupy space', 'squeeze'],
        initialConfig: ELEMENTAL_FORM_GENERIC,
      },
      {
        id: 'water-form',
        label: 'Water Form',
        description: 'Pass through narrow and occupied spaces.',
        searchTerms: ['water form', 'water', 'occupy space', 'squeeze'],
        initialConfig: ELEMENTAL_FORM_GENERIC,
      },
      {
        id: 'fire-form',
        label: 'Fire Form',
        description: 'Pass through narrow and occupied spaces.',
        searchTerms: ['fire form', 'fire', 'occupy space', 'squeeze'],
        initialConfig: ELEMENTAL_FORM_GENERIC,
      },
    ],
  },
})

export const deathBurstFamily = registerFamily({
  definitionId: 'death-burst',
  label: 'Death Burst',
  publishSchema: deathBurstMechanicalPublish,
  draftSchema: deathBurstMechanicalDraft,
  family: {
    id: 'death-burst',
    label: 'Death Burst',
    generic: {
      description: 'Configure a damaging effect on death.',
      initialConfig: {},
      searchTerms: ['explode', 'death', 'burst'],
    },
    presets: [
      {
        id: 'death-throes',
        label: 'Death Throes',
        description: 'Damage nearby creatures on death.',
        searchTerms: ['death throes', 'explode', 'death', 'burst', 'throes'],
        initialConfig: {},
      },
    ],
  },
})

registerTraitPresetSaveTargetingDefinition('death-burst')

export const grappleDamageFamily = registerFamily({
  definitionId: 'grapple-damage',
  label: 'Grapple Damage',
  publishSchema: grappleDamageMechanicalPublish,
  draftSchema: grappleDamageMechanicalDraft,
  family: {
    id: 'grapple-damage',
    label: 'Grapple Damage',
    generic: {
      description: 'Configure damage dealt while grappling.',
      initialConfig: GRAPPLE_DAMAGE_GENERIC,
      searchTerms: ['grapple'],
    },
    presets: [
      {
        id: 'barbed-hide',
        label: 'Barbed Hide',
        description: 'Deal damage to creatures in a grapple.',
        searchTerms: ['barbed hide', 'grapple', 'piercing', 'spines'],
        initialConfig: GRAPPLE_DAMAGE_GENERIC,
      },
    ],
  },
})
