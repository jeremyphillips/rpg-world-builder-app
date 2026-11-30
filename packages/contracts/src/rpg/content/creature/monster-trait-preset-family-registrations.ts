import { z } from 'zod'

import { GRAPPLE_DAMAGE_RELATIONSHIP_IDS } from '../../vocab/grapple-damage-relationship'
import {
  createMechanicalDefinition,
  type DefineFamilyInput,
  type PresetFamilyHandle,
} from '../preset-family/define-family'
import { rollSchema } from '../../primitives/mechanics/roll'
import { weaponDamageDraftSchema } from '../equipment/weapon-variant'
import { damageAuraAffectedSchema } from '../../vocab/damage-aura-affected'
import { elementalFormSpaceSchema } from '../../vocab/elemental-form-space'
import { overlayOrderedList } from '../lib/system-overlay/overlay-presets'
import { grappleDamageRelationshipSchema } from '../../vocab/grapple-damage-relationship'
import { traitTurnTimingSchema } from '../../vocab/trait-turn-timing'
import { damageTypeIdSchema } from '../../vocab/damage/vocabulary'
import {
  traitPresetPassageWidthDraftField,
  traitPresetPassageWidthField,
} from './trait-preset-passage-width'
import {
  traitPresetSaveBodyDraftSchema,
  traitPresetSaveBodyPublishSchema,
} from './trait-preset-save-body-schema'
import { CREATURE_TRAIT_DURATION_MINUTE_MAX, CREATURE_TRAIT_DURATION_UNITS } from './trait-duration'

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

const durationUnitField = z.enum(CREATURE_TRAIT_DURATION_UNITS)

const amphibiousnessMechanicalPublish = z
  .object({
    submersionCount: z.number().int().min(1).max(CREATURE_TRAIT_DURATION_MINUTE_MAX).optional(),
    submersionUnit: durationUnitField.optional(),
  })
  .strict()

const amphibiousnessMechanicalDraft = z
  .object({
    submersionCount: z.number().optional(),
    submersionUnit: z.string().optional(),
  })
  .strict()

const damageAbsorptionMechanicalPublish = z
  .object({
    damageTypeId: damageTypeIdSchema,
    negateTriggeringDamage: z.literal(true).optional(),
  })
  .strict()

const damageAbsorptionMechanicalDraft = z
  .object({
    damageTypeId: z.string().optional(),
    negateTriggeringDamage: z.boolean().optional(),
  })
  .strict()

const damageAuraMechanicalPublish = z
  .object({
    emanationFeet: z.number().int().min(5).max(120),
    timing: traitTurnTimingSchema,
    affected: damageAuraAffectedSchema,
    damageRoll: rollSchema,
    damageTypeId: damageTypeIdSchema,
  })
  .strict()

const damageAuraMechanicalDraft = z
  .object({
    emanationFeet: z.number().optional(),
    timing: z.string().optional(),
    affected: z.string().optional(),
    damageRoll: weaponDamageDraftSchema.optional(),
    damageTypeId: z.string().optional(),
  })
  .strict()

const flexibleFormMechanicalPublish = z
  .object({
    passageWidth: traitPresetPassageWidthField,
  })
  .strict()

const flexibleFormMechanicalDraft = z
  .object({
    passageWidth: traitPresetPassageWidthDraftField,
  })
  .strict()

const elementalFormMechanicalPublish = z
  .object({
    passageWidth: traitPresetPassageWidthField,
    occupiedSpace: elementalFormSpaceSchema,
  })
  .strict()

const elementalFormMechanicalDraft = z
  .object({
    passageWidth: traitPresetPassageWidthDraftField,
    occupiedSpace: z.string().optional(),
  })
  .strict()

const deathBurstMechanicalPublish = z
  .object({
    save: traitPresetSaveBodyPublishSchema.optional(),
  })
  .strict()

const deathBurstMechanicalDraft = z
  .object({
    save: traitPresetSaveBodyDraftSchema.optional(),
  })
  .strict()

const grappleDamageMechanicalPublish = z
  .object({
    relationships: overlayOrderedList(grappleDamageRelationshipSchema).min(1),
    damageRoll: rollSchema,
    damageTypeId: damageTypeIdSchema,
  })
  .strict()

const grappleDamageMechanicalDraft = z
  .object({
    relationships: overlayOrderedList(grappleDamageRelationshipSchema).optional(),
    damageRoll: weaponDamageDraftSchema.optional(),
    damageTypeId: z.string().optional(),
  })
  .strict()

function registerFamily<TPresetId extends string>(input: {
  definitionId: string
  label: string
  publishSchema: z.ZodType
  draftSchema: z.ZodType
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

export const MONSTER_TRAIT_FAMILY_DEFINITION_IDS = new Set([
  'amphibiousness',
  'damage-absorption',
  'damage-aura',
  'flexible-form',
  'elemental-form',
  'death-burst',
  'grapple-damage',
])

export const amphibiousnessFamily = registerFamily({
  definitionId: 'amphibiousness',
  label: 'Amphibiousness',
  publishSchema: amphibiousnessMechanicalPublish,
  draftSchema: amphibiousnessMechanicalDraft,
  family: {
    id: 'amphibiousness',
    label: 'Amphibiousness',
    generic: {
      description: 'Breathe air and water.',
      initialConfig: {},
    },
    presets: [
      { id: 'amphibious', label: 'Amphibious', initialConfig: {} },
      {
        id: 'limited-amphibiousness',
        label: 'Limited Amphibiousness',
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
      description: 'Regain Hit Points when subjected to a selected damage type.',
      initialConfig: { damageTypeId: 'fire' },
    },
    presets: [
      {
        id: 'fire-absorption',
        label: 'Fire Absorption',
        initialConfig: { damageTypeId: 'fire' },
      },
      {
        id: 'lightning-absorption',
        label: 'Lightning Absorption',
        initialConfig: { damageTypeId: 'lightning' },
      },
      {
        id: 'acid-absorption',
        label: 'Acid Absorption',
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
      description: 'Deal damage to nearby creatures at a specified time.',
      initialConfig: DAMAGE_AURA_GENERIC,
    },
    presets: [
      {
        id: 'fire-aura',
        label: 'Fire Aura',
        initialConfig: DAMAGE_AURA_GENERIC,
      },
      {
        id: 'heat-aura',
        label: 'Heat Aura',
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
      description: 'Moves through narrow spaces without extra movement.',
      initialConfig: FLEXIBLE_FORM_GENERIC,
    },
    presets: [
      { id: 'amorphous', label: 'Amorphous', initialConfig: FLEXIBLE_FORM_GENERIC },
      { id: 'compression', label: 'Compression', initialConfig: FLEXIBLE_FORM_GENERIC },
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
      description: 'Move through narrow spaces and occupy other creatures’ spaces.',
      initialConfig: ELEMENTAL_FORM_GENERIC,
    },
    presets: [
      { id: 'air-form', label: 'Air Form', initialConfig: ELEMENTAL_FORM_GENERIC },
      { id: 'water-form', label: 'Water Form', initialConfig: ELEMENTAL_FORM_GENERIC },
      { id: 'fire-form', label: 'Fire Form', initialConfig: ELEMENTAL_FORM_GENERIC },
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
      description: 'Produce a damaging effect when the creature dies.',
      initialConfig: {},
    },
    presets: [{ id: 'death-throes', label: 'Death Throes', initialConfig: {} }],
  },
})

export const grappleDamageFamily = registerFamily({
  definitionId: 'grapple-damage',
  label: 'Grapple Damage',
  publishSchema: grappleDamageMechanicalPublish,
  draftSchema: grappleDamageMechanicalDraft,
  family: {
    id: 'grapple-damage',
    label: 'Grapple Damage',
    generic: {
      description: 'Deal damage to creatures involved in grappling.',
      initialConfig: GRAPPLE_DAMAGE_GENERIC,
    },
    presets: [{ id: 'barbed-hide', label: 'Barbed Hide', initialConfig: GRAPPLE_DAMAGE_GENERIC }],
  },
})

export const MONSTER_TRAIT_FAMILY_BY_DEFINITION_ID: Record<string, PresetFamilyHandle<string>> = {
  amphibiousness: amphibiousnessFamily,
  'damage-absorption': damageAbsorptionFamily,
  'damage-aura': damageAuraFamily,
  'flexible-form': flexibleFormFamily,
  'elemental-form': elementalFormFamily,
  'death-burst': deathBurstFamily,
  'grapple-damage': grappleDamageFamily,
}

export const MONSTER_TRAIT_FAMILY_PRESET_IDS: Readonly<
  Record<string, readonly { presetId: string; label: string }[]>
> = {
  amphibiousness: [
    { presetId: 'amphibious', label: 'Amphibious' },
    { presetId: 'limited-amphibiousness', label: 'Limited Amphibiousness' },
  ],
  'damage-absorption': [
    { presetId: 'fire-absorption', label: 'Fire Absorption' },
    { presetId: 'lightning-absorption', label: 'Lightning Absorption' },
    { presetId: 'acid-absorption', label: 'Acid Absorption' },
  ],
  'damage-aura': [
    { presetId: 'fire-aura', label: 'Fire Aura' },
    { presetId: 'heat-aura', label: 'Heat Aura' },
  ],
  'flexible-form': [
    { presetId: 'amorphous', label: 'Amorphous' },
    { presetId: 'compression', label: 'Compression' },
  ],
  'elemental-form': [
    { presetId: 'air-form', label: 'Air Form' },
    { presetId: 'water-form', label: 'Water Form' },
    { presetId: 'fire-form', label: 'Fire Form' },
  ],
  'death-burst': [{ presetId: 'death-throes', label: 'Death Throes' }],
  'grapple-damage': [{ presetId: 'barbed-hide', label: 'Barbed Hide' }],
}
