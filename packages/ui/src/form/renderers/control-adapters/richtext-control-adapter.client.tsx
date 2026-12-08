'use client'

import { RichTextEditor } from '../../../components/ui/rich-text-editor.client'
import type { FieldSize } from '../../../components/ui/field.client'
import type {
  RichTextLinkPickerContentTypeOption,
  RichTextLinkPickerInternalOption,
} from '../../../components/ui/rich-text-link-picker.client'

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
  return (
    <RichTextEditor
      id={id}
      aria-label={label}
      size={controlSize ?? presentationSize}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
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
