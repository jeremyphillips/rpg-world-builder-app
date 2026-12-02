import type { SaveMethodDcSourceKind } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { saveAbilityField } from './save-ability-field'
import type { AbilityReferencePreviewContext } from './ability-reference-form-slice'
import type { AbilityReferencePolicy } from './compose-envelope-save-authoring-fields'
import { saveDcSourceFields } from './save-dc-source-fields'
import { SAVING_THROW_CONFIGURATION_LEGEND } from './saving-throw-field-copy'

export function envelopeSaveConfigurationFields(input: {
  methodPrefix: string
  currentActionId: string
  abilityReferencePolicy: AbilityReferencePolicy
  dcModes?: readonly SaveMethodDcSourceKind[]
  previewContext?: AbilityReferencePreviewContext
}): FormItem {
  return {
    kind: 'group',
    headingScale: 'subsection',
    heading: { label: SAVING_THROW_CONFIGURATION_LEGEND },
    separator: 'subtle',
    fields: [
      saveAbilityField({ name: `${input.methodPrefix}.ability`, width: 'full' }),
      ...saveDcSourceFields({
        methodPrefix: input.methodPrefix,
        currentActionId: input.currentActionId,
        abilityReferencePolicy: input.abilityReferencePolicy,
        modes: input.dcModes,
        previewContext: input.previewContext,
      }),
    ],
  }
}

/** @deprecated Import `saveDcSourceFields` directly. */
export function envelopeSaveDcDependent(input: {
  methodPrefix: string
  currentActionId: string
  abilityReferencePolicy?: AbilityReferencePolicy
  abilityLabel?: string
}): FormItem[] {
  return saveDcSourceFields({
    ...input,
    abilityReferencePolicy: input.abilityReferencePolicy ?? 'ability-and-shared-casting',
  })
}
