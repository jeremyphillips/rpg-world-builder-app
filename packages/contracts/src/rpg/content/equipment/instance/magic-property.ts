import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import {
  attackOnHitDraftSchema,
  attackOnHitSchema,
} from '../../../primitives/mechanics/attack-on-hit'
import { magicPropertyCategorySchema } from '../../../vocab/magic-property/category'
import { equipmentBonusEffectSchema } from './effect'

export const MAGIC_PROPERTY_APPLIES_TO = ['weapon', 'armor', 'shield'] as const

export const magicPropertyAppliesToSchema = z.enum(MAGIC_PROPERTY_APPLIES_TO)

export type MagicPropertyAppliesTo = z.infer<typeof magicPropertyAppliesToSchema>

export const magicPropertyConfigurationSchema = z
  .object({
    kind: z.literal('on-hit'),
  })
  .strict()

export type MagicPropertyConfiguration = z.infer<typeof magicPropertyConfigurationSchema>

function refineMagicPropertyDefinition(
  value: {
    configuration?: MagicPropertyConfiguration
    effects?: { length: number }
    onHit?: unknown
  },
  ctx: z.RefinementCtx,
): void {
  const configurableOnHit = value.configuration?.kind === 'on-hit'
  if (configurableOnHit) {
    if ((value.effects?.length ?? 0) > 0) {
      addCustomRefinementIssue(
        ctx,
        'Configurable on-hit magic properties cannot define equipment bonus effects.',
        ['effects'],
      )
    }
    if (value.onHit !== undefined) {
      addCustomRefinementIssue(
        ctx,
        'Configurable on-hit magic properties cannot define a fixed on-hit rider on the definition.',
        ['onHit'],
      )
    }
    return
  }
  if (value.configuration !== undefined) {
    addCustomRefinementIssue(ctx, 'Unknown magic property configuration.', ['configuration'])
  }
}

export const magicPropertyDefinitionSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string().min(1),
    category: magicPropertyCategorySchema,
    appliesTo: z.array(magicPropertyAppliesToSchema).min(1),
    effects: z.array(equipmentBonusEffectSchema).default([]),
    /** Unconditional on-hit riders. Conditional activation stays in `description`. */
    onHit: attackOnHitSchema.optional(),
    configuration: magicPropertyConfigurationSchema.optional(),
  })
  .strict()
  .superRefine(refineMagicPropertyDefinition)

export type MagicPropertyDefinition = z.infer<typeof magicPropertyDefinitionSchema>

export const equipmentMagicPropertyPresetEntrySchema = z
  .object({
    kind: z.literal('preset'),
    propertyId: z.string().min(1),
    onHit: attackOnHitDraftSchema.optional(),
  })
  .strict()

export const equipmentMagicPropertyCustomEntrySchema = z
  .object({
    kind: z.literal('custom'),
    customId: z.string().min(1),
    name: z.string().min(1),
    description: z.string().min(1),
  })
  .strict()

export const equipmentMagicPropertyEntrySchema = z.discriminatedUnion('kind', [
  equipmentMagicPropertyPresetEntrySchema,
  equipmentMagicPropertyCustomEntrySchema,
])

export type EquipmentMagicPropertyEntry = z.infer<typeof equipmentMagicPropertyEntrySchema>

export type MagicPropertyDefinitionProvider = (id: string) => MagicPropertyDefinition | undefined

export type PresetPropertyBrowseAction = 'add' | 'replace' | 'added'

export type PresetPropertyBrowseChoice = {
  action: PresetPropertyBrowseAction
  replacePropertyId?: string
}

export function equipmentMagicPropertyPresetBrowseChoice(args: {
  magicProperties: readonly EquipmentMagicPropertyEntry[] | undefined
  propertyId: string
  definition: MagicPropertyDefinition | undefined
  provider: MagicPropertyDefinitionProvider
}): PresetPropertyBrowseChoice {
  const { magicProperties, propertyId, definition, provider } = args
  const presets = (magicProperties ?? []).filter(
    (row): row is Extract<EquipmentMagicPropertyEntry, { kind: 'preset' }> => row.kind === 'preset',
  )
  const alreadyAdded = presets.some((row) => row.propertyId === propertyId)
  if (alreadyAdded) {
    return { action: 'added', replacePropertyId: propertyId }
  }

  if (definition?.category === 'enhancement') {
    const existingEnhancement = presets.find((row) => {
      const rowDefinition = provider(row.propertyId)
      return rowDefinition?.category === 'enhancement'
    })
    if (existingEnhancement && existingEnhancement.propertyId !== propertyId) {
      return { action: 'replace', replacePropertyId: existingEnhancement.propertyId }
    }
  }

  return { action: 'add' }
}

export function isConfigurableOnHitMagicProperty(
  definition: MagicPropertyDefinition | undefined,
): boolean {
  return definition?.configuration?.kind === 'on-hit'
}
