import type { ReactNode } from 'react'

import { type FieldSize } from '../anatomy/field.client'
import { FormField } from '../anatomy/form-field'
import { RichTextControlAdapter } from '../../../form/renderers/control-adapters/richtext-control-adapter.client'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldHintPosition } from '../anatomy/field.variants'
import type {
  RichTextLinkPickerContentTypeOption,
  RichTextLinkPickerInternalOption,
} from '../../rich-text/rich-text-link-picker.client'

import type { FieldChromeProps } from '../anatomy/field-chrome.variants'
import type { FieldValidationProps } from '../anatomy/field-validation-props'
import type { FieldLabelPresentationProps } from '../anatomy/field-label-props'

export interface RichTextFieldProps
  extends FieldValidationProps, FieldChromeProps, FieldLabelPresentationProps {
  id: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: ReactNode
  required?: boolean
  width?: FieldWidth
  size?: FieldSize
  controlSize?: FieldSize
  linkable?: boolean
  /** Opt in to inline/code-block marks, toolbar buttons, and backtick input rules (off by default). */
  codeBlocks?: boolean
  /** Opt in to structured table embed blocks and the Table toolbar button (off by default). */
  tables?: boolean
  internalLinkOptions?: RichTextLinkPickerInternalOption[]
  contentTypeOptions?: RichTextLinkPickerContentTypeOption[]
  disabled?: boolean
  value?: string
  onChange?: (html: string) => void
  onBlur?: () => void
}

/**
 * Labelled rich-text field bound to the compound `Field`. The editable surface
 * is named via `aria-label` (a contenteditable is not a labelable element); id
 * and aria wiring are injected by `Field.Control`.
 */
export function RichTextField({
  id,
  label,
  labelVisibility = 'visible',
  error,
  invalid,
  describedBy,
  hint,
  hintPosition,
  info,
  required,
  width,
  size = 'md',
  controlSize,
  linkable,
  codeBlocks,
  tables,
  internalLinkOptions,
  contentTypeOptions,
  disabled,
  value,
  onChange,
  onBlur,
  chrome,
}: RichTextFieldProps) {
  return (
    <FormField
      id={id}
      label={label}
      labelVisibility={labelVisibility}
      error={error}
      invalid={invalid}
      describedBy={describedBy}
      hint={hint}
      hintPosition={hintPosition}
      info={info}
      required={required}
      width={width}
      size={size}
      controlSize={controlSize}
      chrome={chrome}
      controlBand="content-sized"
    >
      <RichTextControlAdapter
        id={id}
        label={label}
        presentationSize={size}
        controlSize={controlSize}
        describedBy={describedBy}
        invalid={invalid}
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
    </FormField>
  )
}
