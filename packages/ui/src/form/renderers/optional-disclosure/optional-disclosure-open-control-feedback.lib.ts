import {
  optionalDisclosureErrorId,
  optionalDisclosureHintId,
} from '../../../components/ui/optional-disclosure-open-feedback.lib'
import type { FieldHintPosition } from '../../../components/ui/field.variants'
import { resolveFieldDescribedBy } from '../../../components/ui/field-validation-props'

export type OptionalDisclosureOpenControlFeedback = {
  disclosureHint?: string
  disclosureError?: string
  controlHint?: string
  controlError?: string
  controlInvalid?: boolean
  controlDescribedBy?: string
}

/**
 * When an optional field is open with a control-only adapter, below-control guidance
 * and errors belong on the disclosure message track — not a nested field shell.
 */
export function resolveOptionalDisclosureOpenControlFeedback(input: {
  open: boolean
  controlId: string
  error?: string
  invalid?: boolean
  hint?: string
  hintPosition?: FieldHintPosition
  describedBy?: string
}): OptionalDisclosureOpenControlFeedback {
  if (!input.open) {
    return {
      disclosureHint: undefined,
      disclosureError: undefined,
      controlHint: input.hint,
      controlError: input.error,
      controlInvalid: input.invalid,
      controlDescribedBy: input.describedBy,
    }
  }

  const hintPosition = input.hintPosition ?? 'below-control'
  const errorId = optionalDisclosureErrorId(input.controlId)
  const hintId = optionalDisclosureHintId(input.controlId)
  const disclosureHint = hintPosition === 'below-control' ? input.hint : undefined
  const controlHint = hintPosition === 'below-label' ? input.hint : undefined
  const guidanceForAssociation = input.hint

  const controlDescribedBy = resolveFieldDescribedBy(
    input.error,
    input.invalid,
    guidanceForAssociation,
    input.describedBy,
    errorId,
    hintId,
    hintPosition,
  )

  return {
    disclosureHint,
    disclosureError: input.error,
    controlHint,
    controlError: input.error,
    controlInvalid: input.invalid,
    controlDescribedBy,
  }
}
