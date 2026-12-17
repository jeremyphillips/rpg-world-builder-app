import type { ContentValidationIntent } from '@rpg/contracts'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { evaluateContentFormDocumentForWire } from '../../../lib/forms/validation/content-form-wire-evaluate.lib'
import {
  buildSubclassFields,
  type SubclassFormParsedValues,
  type SubclassFormRawValues,
} from './subclass-form-fields'
import { subclassFormDef } from './subclass-form-values'

const subclassFormWireEvaluateDef = {
  get schema() {
    return subclassFormDef.schema
  },
  buildFields: buildSubclassFields,
}

export function evaluateSubclassFormDocument(
  raw: SubclassFormRawValues,
  formCtx: ContentFormCtx,
  validationIntent: ContentValidationIntent = 'publish',
): SubclassFormParsedValues {
  return evaluateContentFormDocumentForWire<SubclassFormParsedValues>(
    subclassFormWireEvaluateDef,
    raw,
    formCtx,
    validationIntent,
  )
}
