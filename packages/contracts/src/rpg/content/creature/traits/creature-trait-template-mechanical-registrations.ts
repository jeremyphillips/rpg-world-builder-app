import { createMechanicalDefinition } from '../../preset-family/define-family'
import { CREATURE_TRAIT_TEMPLATE_ENTRIES, type CreatureTraitTemplateId } from './templates'

const REGISTERED_TEMPLATE_MECHANICAL_IDS = new Set<string>(['light-sensitivity'])

export function registerCreatureTraitTemplateMechanicalDefinitions(): void {
  for (const templateId of Object.keys(
    CREATURE_TRAIT_TEMPLATE_ENTRIES,
  ) as CreatureTraitTemplateId[]) {
    if (REGISTERED_TEMPLATE_MECHANICAL_IDS.has(templateId)) continue
    const template = CREATURE_TRAIT_TEMPLATE_ENTRIES[templateId]
    createMechanicalDefinition({
      namespace: 'creature-trait',
      id: templateId,
      label: template.label,
      schemas: {
        publishSchema: template.configSchema,
        draftSchema: template.configSchema,
      },
      acquisitionTarget: { definition: 'trait-template', templateId },
      hosts: template.hosts,
    })
    REGISTERED_TEMPLATE_MECHANICAL_IDS.add(templateId)
  }
}

registerCreatureTraitTemplateMechanicalDefinitions()
