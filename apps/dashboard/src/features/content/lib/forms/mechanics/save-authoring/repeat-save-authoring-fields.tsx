import { getResolutionRepeatSaveFailureTierLabel } from '@rpg/contracts'
import { qualifyEnvelopeSaveAuthoringRowPath } from './envelope-save-authoring-binding'
import type { FieldVisibility, FormItem } from '@rpg/ui/form'

import { savingThrowOutcomeEffectsFields } from '../../../effects/saving-throw-outcome-effects-fields'
import type { ContentFormCtx } from '../../registry/content-form-registry'
import { RepeatSaveField } from './slots/repeat-save-field.slot'
import { RepeatSaveRemoveControl } from './slots/repeat-save-controls'
import { REPEAT_SAVE_ELIGIBILITY_LABEL } from './repeat-save-authoring-copy'
import { repeatSaveShellIsOpen } from './saving-throw-outcomes'

/**
 * Failed-save body under the **Failed save** subsection legend.
 *
 * Compose order (repeat off → on):
 *   first-tier effects → repeat add
 *   first failure (field legend) → first-tier effects → eligibility → second failure (legend remove) → second-tier effects
 *
 * Hosts must use {@link structuredFailedSaveSubsectionFields} only — do not interleave first-tier arrays and repeat mechanics manually.
 */
export function repeatSaveShellVisibility(repeatWatchPath: string): FieldVisibility {
  return {
    dependsOn: [repeatWatchPath],
    visibleWhen: (values) => repeatSaveShellIsOpen(values[repeatWatchPath]),
  }
}

export function repeatSaveShellClosedVisibility(repeatWatchPath: string): FieldVisibility {
  return {
    dependsOn: [repeatWatchPath],
    visibleWhen: (values) => !repeatSaveShellIsOpen(values[repeatWatchPath]),
  }
}

export type StructuredFailedSaveSubsectionInput = {
  ctx: ContentFormCtx
  rowScopePrefix: string
  repeatPath: string
  repeatWatchPath: string
  secondFailureEffectsPath: string
  precedingEffectsPath?: string
  repeatSlotName?: string
  controlIdPrefix?: string
  libraryPath: string
  outcomesPath: string
  successEffectsPath: string
  /** First-tier failed-save outcome effects (invoked once per visibility branch). */
  buildFirstTierEffectFields: () => FormItem[]
  buildSecondTierEffectFields?: () => FormItem[]
}

export function structuredFailedSaveSubsectionFields(
  input: StructuredFailedSaveSubsectionInput,
): FormItem[] {
  const firstFailureLegend = getResolutionRepeatSaveFailureTierLabel('firstFailure')
  const secondFailureLegend = getResolutionRepeatSaveFailureTierLabel('secondFailure')
  const repeatOpen = repeatSaveShellVisibility(input.repeatWatchPath)
  const repeatClosed = repeatSaveShellClosedVisibility(input.repeatWatchPath)
  const slotName = input.repeatSlotName ?? '_saveRepeatSave'
  const controlIdPrefix =
    input.controlIdPrefix ??
    (input.repeatWatchPath.replaceAll(/[.[\]]/g, '-').replace(/^-+/, '') || 'repeat-save')
  const qualify = (path: string) => qualifyEnvelopeSaveAuthoringRowPath(input.rowScopePrefix, path)

  const secondFailureFields =
    input.buildSecondTierEffectFields?.() ??
    savingThrowOutcomeEffectsFields({
      ctx: input.ctx,
      arrayName: input.secondFailureEffectsPath,
      listPath: qualify(input.secondFailureEffectsPath),
      libraryPath: qualify(input.libraryPath),
      outcomesPath: qualify(input.outcomesPath),
      successEffectsPath: qualify(input.successEffectsPath),
      precedingEffectsPath: input.precedingEffectsPath,
      outcomeRole: 'none',
    })

  return [
    {
      kind: 'group',
      heading: { label: firstFailureLegend },
      headingScale: 'field',
      visibility: repeatOpen,
      fields: input.buildFirstTierEffectFields(),
    },
    {
      kind: 'group',
      visibility: repeatClosed,
      fields: input.buildFirstTierEffectFields(),
    },
    {
      kind: 'slot',
      composition: 'content',
      name: slotName,
      sharedBindingNames: [input.repeatWatchPath],
      visibility: repeatClosed,
      render: ({ namePrefix: rowPrefix }) => (
        <RepeatSaveField
          namePrefix={rowPrefix ?? input.rowScopePrefix}
          outcomesPath={input.outcomesPath}
          controlIdPrefix={controlIdPrefix}
        />
      ),
    },
    {
      type: 'textarea',
      name: `${input.repeatPath}.eligibilityNote`,
      label: REPEAT_SAVE_ELIGIBILITY_LABEL,
      visibility: repeatOpen,
      optionalDisclosure: { intent: 'add', actionSubject: 'eligibility note' },
    },
    {
      kind: 'slot',
      composition: 'content',
      name: `${input.repeatSlotName ?? '_saveRepeatSave'}Remove`,
      sharedBindingNames: [input.outcomesPath ?? ''],
      visibility: repeatOpen,
      render: ({ namePrefix: rowPrefix }) => (
        <RepeatSaveRemoveControl
          namePrefix={rowPrefix ?? input.rowScopePrefix}
          relativeOutcomesPath={input.outcomesPath}
          relativeRepeatPath={input.repeatPath}
          controlIdPrefix={controlIdPrefix}
        />
      ),
    },
    {
      kind: 'group',
      id: `${controlIdPrefix}-repeat-save-section`,
      heading: { label: secondFailureLegend },
      headingScale: 'field',
      visibility: repeatOpen,
      fields: secondFailureFields,
    },
  ]
}
