'use client'

import type { ReactElement } from 'react'

import { FormField } from '../../../components/field/anatomy/form-field'
import { useFieldRootContext, type FieldSize } from '../../../components/field/anatomy/field.client'
import { LazyRichTextControlAdapter } from '../control-adapters/lazy-richtext-control-adapter.client'
import { LazyFieldSuspense } from '../lazy-field.client'
import type { RichTextControlProjection } from '../presence/standard-control-projections'
import type { RegisteredFieldChrome } from '../presence/field-presence.types'

/** Adapter inside the one `FormField`. Message wiring comes from that shell. */
function RichTextRegistryControl({
  control,
  id,
  field,
  presentationSize,
  controlSize,
}: {
  control: RichTextControlProjection
  id: string
  field: RegisteredFieldChrome['field']
  presentationSize: FieldSize
  controlSize: FieldSize
}) {
  const { describedBy, hasError } = useFieldRootContext('RichTextRegistryControl')
  return (
    <LazyFieldSuspense>
      <LazyRichTextControlAdapter
        id={id}
        label={control.label}
        presentationSize={presentationSize}
        controlSize={controlSize}
        invalid={hasError || undefined}
        describedBy={describedBy}
        linkable={control.linkable}
        codeBlocks={control.codeBlocks}
        tables={control.tables}
        internalLinkOptions={control.internalLinkOptions}
        contentTypeOptions={control.contentTypeOptions}
        disabled={control.disabled}
        value={typeof field.value === 'string' ? field.value : ''}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
    </LazyFieldSuspense>
  )
}

export function renderRichTextField({
  control,
  shell,
  field,
  presentationSize,
  controlSize,
}: { control: RichTextControlProjection } & RegisteredFieldChrome): ReactElement {
  return (
    <FormField {...shell} controlBand="content-sized">
      <RichTextRegistryControl
        control={control}
        id={shell.id}
        field={field}
        presentationSize={presentationSize}
        controlSize={controlSize}
      />
    </FormField>
  )
}
