import { AcquisitionSelection } from '../../../preset-family/acquisition-selection'
import { getRegisteredMechanicalDefinition } from '../../../preset-family/mechanical-definition-registry'
import { defaultCreatureTraitPresetConfig } from '../../../monster/traits/presets/default-creature-trait-preset-config'
import { defaultCreatureTraitTemplateConfig, type CreatureTraitTemplateHost } from '../templates'

type DirectCreatureTraitOffer =
  | { kind: 'template'; definitionId: string }
  | { kind: 'monster-trait'; definitionId: string }

export function getDirectCreatureTraitOffer(
  host: CreatureTraitTemplateHost,
  offer: DirectCreatureTraitOffer,
): AcquisitionSelection | undefined {
  const definition = getRegisteredMechanicalDefinition('creature-trait', offer.definitionId)
  if (!definition?.hosts.includes(host)) return undefined

  const target = definition.acquisitionTarget
  if (offer.kind === 'template' && target.definition === 'trait-template') {
    return new AcquisitionSelection({
      target,
      draftConfig: defaultCreatureTraitTemplateConfig(target.templateId) ?? {},
    })
  }
  if (
    offer.kind === 'monster-trait' &&
    target.definition === 'monster-trait' &&
    definition.families.size === 0
  ) {
    return new AcquisitionSelection({
      target,
      draftConfig: defaultCreatureTraitPresetConfig(target.definitionId) ?? {},
    })
  }
  return undefined
}
