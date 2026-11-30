import { getResolutionRepeatSaveFailureTierLabel } from '@rpg/contracts'
import type { FieldVisibility, FormItem } from '@rpg/ui/form'

import { savingThrowOutcomeEffectsFields } from '../../effects/saving-throw-outcome-effects-fields'
import type { ContentFormCtx } from '../registry/content-form-registry'
import { RepeatSaveField } from '../slots/repeat-save-field.slot'
import { REPEAT_SAVE_ELIGIBILITY_LABEL } from './repeat-save-authoring-copy'
import { repeatSaveShellIsOpen } from './saving-throw-outcomes'

export function repeatSaveShellVisibility(repeatWatchPath: string): FieldVisibility {
  return {
    dependsOn: [repeatWatchPath],
    visibleWhen: (values) => repeatSaveShellIsOpen(values[repeatWatchPath]),
  }
}

export function repeatSaveAuthoringFields(input: {
  ctx: ContentFormCtx
  namePrefix: string
  repeatPath: string
  repeatWatchPath: string
  secondFailureEffectsPath: string
  precedingEffectsPath?: string
  repeatSlotName?: string
  libraryPath?: string
  outcomesPath?: string
  successEffectsPath?: string
  outcomeEffectsArrayName?: string
  secondFailureEffectFields?: FormItem[]
}): FormItem[] {
  const firstFailureLegend = getResolutionRepeatSaveFailureTierLabel('firstFailure')
  const secondFailureLegend = getResolutionRepeatSaveFailureTierLabel('secondFailure')
  const repeatShellVisibility = repeatSaveShellVisibility(input.repeatWatchPath)
  const slotName = input.repeatSlotName ?? '_saveRepeatSave'

  const secondFailureFields =
    input.secondFailureEffectFields ??
    savingThrowOutcomeEffectsFields({
      ctx: input.ctx,
      namePrefix: input.namePrefix,
      arrayName: input.secondFailureEffectsPath,
      precedingEffectsPath: input.precedingEffectsPath,
      libraryPath: input.libraryPath,
      outcomesPath: input.outcomesPath,
      successEffectsPath: input.successEffectsPath,
    })

  return [
    {
      kind: 'group',
      heading: { label: firstFailureLegend },
      headingScale: 'field',
      visibility: repeatShellVisibility,
      fields: [],
    },
    {
      kind: 'slot',
      name: slotName,
      sharedBindingNames: [input.repeatWatchPath],
      render: ({ namePrefix: rowPrefix }) => (
        <RepeatSaveField
          namePrefix={rowPrefix ?? input.namePrefix}
          outcomesPath={input.outcomesPath}
          repeatPath={input.repeatPath}
        />
      ),
    },
    {
      type: 'textarea',
      name: `${input.repeatPath}.eligibilityNote`,
      label: REPEAT_SAVE_ELIGIBILITY_LABEL,
      visibility: repeatShellVisibility,
      optionalDisclosure: { intent: 'add', actionSubject: 'eligibility note' },
    },
    {
      kind: 'group',
      heading: {
        label: secondFailureLegend,
      },
      headingScale: 'field',
      visibility: repeatShellVisibility,
      fields: secondFailureFields,
    },
  ]
}
