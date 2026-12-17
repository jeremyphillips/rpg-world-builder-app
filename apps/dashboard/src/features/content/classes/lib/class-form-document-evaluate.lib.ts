import type { ContentValidationIntent } from '@rpg/contracts'

import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { evaluateContentFormDocumentForWire } from '../../lib/forms/validation/content-form-wire-evaluate.lib'
import type { ClassFormParsedValues, ClassFormRawValues } from './class-form-fields'
import { classFormDef } from './class-form-def'

export function evaluateClassFormDocument(
  raw: ClassFormRawValues,
  formCtx: ContentFormCtx,
  validationIntent: ContentValidationIntent = 'publish',
): ClassFormParsedValues {
  return evaluateContentFormDocumentForWire<ClassFormParsedValues>(
    classFormDef,
    raw,
    formCtx,
    validationIntent,
  )
}
