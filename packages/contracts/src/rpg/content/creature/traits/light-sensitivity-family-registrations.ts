import { lightSensitivityConfigSchema } from '../light-sensitivity'
import {
  createMechanicalDefinition,
  type PresetFamilyHandle,
} from '../../preset-family/define-family'

const lightSensitivityDraftSchema = lightSensitivityConfigSchema
const lightSensitivityPublishSchema = lightSensitivityConfigSchema

export const lightSensitivityTemplateDefinition = createMechanicalDefinition({
  namespace: 'creature-trait',
  id: 'light-sensitivity',
  label: 'Light Sensitivity',
  hosts: ['species', 'monster'],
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
    },
    presets: [
      {
        id: 'light-sensitivity',
        label: 'Light Sensitivity',
        initialConfig: { exposureKind: 'illumination', illuminationLevel: 'bright' },
      },
      {
        id: 'sunlight-sensitivity',
        label: 'Sunlight Sensitivity',
        initialConfig: {
          exposureKind: 'sunlight',
          rollTargets: ['attack', 'ability-check'],
        },
      },
      {
        id: 'sunlight-weakness',
        label: 'Sunlight Weakness',
        initialConfig: {
          exposureKind: 'sunlight',
          rollTargets: ['attack', 'ability-check', 'saving-throw'],
        },
      },
    ],
  })
