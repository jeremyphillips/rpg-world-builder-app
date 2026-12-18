import type { ContentValidationIntent } from '@rpg/contracts'
import { getFormSessionBaseline, readFormValuePath } from '@rpg/ui/form'
import type { FieldValues, UseFormReturn } from 'react-hook-form'

import {
  serializeContentFormInput,
  type ContentFormSerializeOperation,
  type SerializeContentFormInputOptions,
} from '../../../registry/content-form-serialize-input.lib'
import type {
  AnyContentFormDef,
  ContentFormCtx,
  ContentFormInputCtx,
} from '../../../registry/content-form-registry'
import {
  assertContentPreparedWritePairing,
  buildIdentityPreparedWrite,
  type ContentPreparedWrite,
} from './content-prepared-write.types'

export type PrepareSerializedContentFormWriteInput<TValues extends FieldValues> = {
  def: Pick<
    AnyContentFormDef,
    | 'supportsManagedMedia'
    | 'mediaDomain'
    | 'routeKey'
    | 'toInput'
    | 'normalizeOverlayBody'
    | 'serializePreparedWrite'
  >
  values: TValues
  form: UseFormReturn<TValues>
  inputCtx: ContentFormInputCtx<unknown> | undefined
  /** Layout context for overlay serialize evaluation; required for system overlay saves. */
  formCtx?: ContentFormCtx
  validationIntent: ContentValidationIntent
  operation: ContentFormSerializeOperation
  rulesetId?: string
  prepareFormValues?: (values: TValues) => TValues
  serializeOptions?: Omit<SerializeContentFormInputOptions, 'operation' | 'rulesetId'>
}

export function prepareSerializedContentFormWrite<TValues extends FieldValues>(
  input: PrepareSerializedContentFormWriteInput<TValues>,
): ContentPreparedWrite<Record<string, unknown>> {
  if (input.def.serializePreparedWrite) {
    const prepared = input.def.serializePreparedWrite(
      input as PrepareSerializedContentFormWriteInput<FieldValues>,
    )
    assertContentPreparedWritePairing(prepared as ContentPreparedWrite<Record<string, unknown>>)
    return prepared
  }

  const preparedValues = input.prepareFormValues?.(input.values) ?? input.values
  const baselineDocument =
    getFormSessionBaseline(input.form.control)?.baseline ?? input.form.formState.defaultValues
  const baselineMedia =
    input.serializeOptions?.baselineMedia ?? readFormValuePath(baselineDocument, 'media')

  const payload = serializeContentFormInput(
    input.def,
    preparedValues,
    input.inputCtx,
    input.validationIntent,
    {
      operation: input.operation,
      rulesetId: input.rulesetId,
      baselineMedia,
      formCtx: input.formCtx,
      ...input.serializeOptions,
    },
  )

  const prepared = buildIdentityPreparedWrite(payload)
  assertContentPreparedWritePairing(prepared)
  return prepared
}
