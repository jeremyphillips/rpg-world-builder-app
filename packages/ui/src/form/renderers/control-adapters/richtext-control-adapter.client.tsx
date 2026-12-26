'use client'

import {
  useOptionalFieldDescribedBy,
  useOptionalFieldRootHasError,
  type FieldSize,
} from '../../../components/field/anatomy/field.client'
import { RichTextEditor } from '../../../components/rich-text/rich-text-editor.client'
import type {
  RichTextLinkPickerContentTypeOption,
  RichTextLinkPickerInternalOption,
} from '../../../components/rich-text/rich-text-link-picker.client'

export type RichTextControlAdapterProps = {
  id: string
  label: string
  controlSize?: FieldSize
  presentationSize?: FieldSize
  invalid?: boolean
  describedBy?: string
  linkable?: boolean
  codeBlocks?: boolean
  tables?: boolean
  internalLinkOptions?: RichTextLinkPickerInternalOption[]
  contentTypeOptions?: RichTextLinkPickerContentTypeOption[]
  disabled?: boolean
  value?: string
  onChange?: (html: string) => void
  onBlur?: () => void
}

/**
 * Interactive rich-text editor only — no `Field.Root` / `FieldLayout`.
 * Must not read optional disclosure or presence state.
 */
export function RichTextControlAdapter({
  id,
  label,
  controlSize,
  presentationSize = 'md',
  invalid,
  describedBy,
  linkable,
  codeBlocks,
  tables,
  internalLinkOptions,
  contentTypeOptions,
  disabled,
  value,
  onChange,
  onBlur,
}: RichTextControlAdapterProps) {
  const contextDescribedBy = useOptionalFieldDescribedBy()
  const contextHasError = useOptionalFieldRootHasError()
  const resolvedDescribedBy = describedBy ?? contextDescribedBy
  const resolvedInvalid = invalid ?? contextHasError

  return (
    <RichTextEditor
      id={id}
      aria-label={label}
      size={controlSize ?? presentationSize}
      aria-invalid={resolvedInvalid || undefined}
      aria-describedby={resolvedDescribedBy}
      linkable={linkable}
      codeBlocks={codeBlocks}
      tables={tables}
      internalLinkOptions={internalLinkOptions}
      contentTypeOptions={contentTypeOptions}
      disabled={disabled}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
    />
  )
}
