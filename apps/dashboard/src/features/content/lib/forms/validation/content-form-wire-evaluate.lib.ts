import type { ContentValidationIntent } from '@rpg/contracts'
import type { FieldValues } from 'react-hook-form'

import {
  contentFormFields,
  type AnyContentFormDef,
  type ContentFormCtx,
} from '../registry/content-form-registry'
import {
  ContentFormValidationOperationFailure,
  evaluateContentFormSchema,
} from './normalize-content-form-issues.lib'

/** Single raw-to-parsed conversion before `toInput` / `normalizeOverlayBody`. */
export function evaluateContentFormDocumentForWire<TParsed extends FieldValues>(
  def: Pick<AnyContentFormDef, 'schema' | 'resolveSchema' | 'buildFields' | 'buildTabs'>,
  raw: FieldValues,
  formCtx: ContentFormCtx,
  validationIntent: ContentValidationIntent = 'publish',
): TParsed {
  const schema = def.resolveSchema?.(formCtx, validationIntent) ?? def.schema
  const fields = contentFormFields(def as AnyContentFormDef, formCtx)
  const evaluation = evaluateContentFormSchema(schema, raw, fields)
  if (evaluation.kind === 'operation-failure') {
    throw new ContentFormValidationOperationFailure(evaluation.message)
  }
  if (evaluation.kind !== 'parsed') {
    throw new Error('Form document is invalid for wire mapping.')
  }
  return evaluation.data as TParsed
}
