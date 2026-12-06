import { lightSensitivityConfigSchema } from '../profile/light-sensitivity'
import {
  createMechanicalDefinition,
  type PresetFamilyHandle,
} from '../../preset-family/define-family'
import { CREATURE_TRAIT_TEMPLATE_ENTRIES, type CreatureTraitTemplateId } from './templates'

const lightSensitivityDraftSchema = lightSensitivityConfigSchema
const lightSensitivityPublishSchema = lightSensitivityConfigSchema

const lightSensitivityTemplate = CREATURE_TRAIT_TEMPLATE_ENTRIES['light-sensitivity']

export const lightSensitivityTemplateDefinition = createMechanicalDefinition({
  namespace: 'creature-trait',
  id: 'light-sensitivity',
  label: 'Light Sensitivity',
  hosts: lightSensitivityTemplate.hosts,
  schemas: {
    publishSchema: lightSensitivityPublishSchema,
    draftSchema: lightSensitivityDraftSchema,
  },
  acquisitionTarget: { definition: 'trait-template', templateId: 'light-sensitivity' },
})

export type LightSensitivityPresetId =
  | 'light-sensitivity'
  | 'sunlight-sensitivity'
  | 'sunlight-weakness'

export const lightSensitivityFamily: PresetFamilyHandle<LightSensitivityPresetId> =
  lightSensitivityTemplateDefinition.defineFamily({
    id: 'light-sensitivity',
    label: 'Light Sensitivity',
    generic: {
      description: 'Configure light exposure and affected rolls.',
      initialConfig: {},
      searchTerms: ['disadvantage', 'light'],
    },
    presets: [
      {
        id: 'light-sensitivity',
        label: 'Light Sensitivity',
        description: 'Disadvantage on attacks and checks in Bright Light.',
        searchTerms: ['bright light', 'disadvantage', 'illumination'],
        initialConfig: { exposureKind: 'illumination', illuminationLevel: 'bright' },
      },
      {
        id: 'sunlight-sensitivity',
        label: 'Sunlight Sensitivity',
        description: 'Disadvantage on attacks and checks in sunlight.',
        searchTerms: ['sunlight sensitivity', 'sun', 'sunlight', 'disadvantage'],
        initialConfig: {
          exposureKind: 'sunlight',
          rollTargets: ['attack', 'ability-check'],
        },
      },
      {
        id: 'sunlight-weakness',
        label: 'Sunlight Weakness',
        description: 'Disadvantage on D20 Tests in sunlight.',
        searchTerms: ['sunlight weakness', 'sun', 'sunlight', 'disadvantage'],
        initialConfig: {
          exposureKind: 'sunlight',
          rollTargets: ['attack', 'ability-check', 'saving-throw'],
        },
      },
    ],
  })

export const creatureTraitTemplateDefinitions = Object.freeze([
  lightSensitivityTemplateDefinition.snapshot(),
  ...(Object.keys(CREATURE_TRAIT_TEMPLATE_ENTRIES) as CreatureTraitTemplateId[])
    .filter((templateId) => templateId !== 'light-sensitivity')
    .map((templateId) => {
      const template = CREATURE_TRAIT_TEMPLATE_ENTRIES[templateId]
      return createMechanicalDefinition({
        namespace: 'creature-trait',
        id: templateId,
        label: template.label,
        schemas: {
          publishSchema: template.configSchema,
          draftSchema: template.configSchema,
        },
        acquisitionTarget: { definition: 'trait-template', templateId },
        hosts: template.hosts,
      }).snapshot()
    }),
])
