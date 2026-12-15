'use client'

import * as React from 'react'

import { cn } from '../../lib/utils'
import { Field } from './field.client'
import { wrapFieldAnatomyChrome } from './field-chrome-shell'
import { FieldLayout } from './field-layout'
import { FormFieldLabel } from '../../form/presentation/form-field-label.client'
import { MarkdownContent } from './markdown-content'
import { RichTextContent } from './rich-text-content'
import { looksLikeRichTextHtml } from './rich-text-html'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs.client'
import { Text } from './text'
import { Textarea } from './textarea.client'
import type { FieldSize } from './field.client'
import type { FieldWidth } from './field-control.variants'
import type { FieldHintPosition } from './field.variants'

const MARKDOWN_FIELD_TAB_WRITE = 'write'
const MARKDOWN_FIELD_TAB_PREVIEW = 'preview'
const MARKDOWN_PREVIEW_EMPTY = 'Nothing to preview'

import type { FieldChromeProps } from './field-chrome.variants'
import type { FieldValidationProps } from './field-validation-props'
import type { FieldLabelPresentationProps } from './field-label-props'

export interface MarkdownFieldProps
  extends FieldValidationProps, FieldChromeProps, FieldLabelPresentationProps {
  id: string
  hint?: string
  info?: React.ReactNode
  required?: boolean
  width?: FieldWidth
  size?: FieldSize
  controlSize?: FieldSize
  hintPosition?: FieldHintPosition
  rows?: number
  placeholder?: string
  disabled?: boolean
  value?: string
  onChange?: (value: string) => void
  onBlur?: () => void
}

function MarkdownFieldPreview({ value }: { value: string }) {
  const trimmed = value.trim()
  if (trimmed === '') {
    return <Text variant="supporting">{MARKDOWN_PREVIEW_EMPTY}</Text>
  }

  if (looksLikeRichTextHtml(trimmed)) {
    return <RichTextContent html={trimmed} size="md" />
  }

  return <MarkdownContent markdown={trimmed} size="md" />
}

/**
 * Markdown editor with Write / Preview tabs. Legacy HTML values preview via
 * `RichTextContent` until re-saved as markdown.
 */
export function MarkdownField({
  id,
  label,
  labelVisibility = 'visible',
  error,
  invalid,
  describedBy,
  hint,
  info,
  required,
  width,
  size = 'md',
  controlSize,
  hintPosition,
  rows = 8,
  placeholder,
  disabled,
  value = '',
  onChange,
  onBlur,
  chrome,
}: MarkdownFieldProps) {
  const [tab, setTab] = React.useState(MARKDOWN_FIELD_TAB_WRITE)
  const previewId = `${id}-preview`

  return wrapFieldAnatomyChrome({
    chrome,
    size,
    children: (
      <Field.Root
        id={id}
        error={error}
        invalid={invalid}
        describedBy={describedBy}
        hint={hint}
        hintPosition={hintPosition}
        required={required}
        width={width}
        size={size}
        controlSize={controlSize}
        labelVisibility={labelVisibility}
        anatomy
      >
        <FieldLayout
          wrapControl={false}
          controlBand="content-sized"
          label={<FormFieldLabel label={label} info={info} required={required} />}
          control={
            <Tabs value={tab} onValueChange={setTab} variant="line">
              <TabsList aria-label={`${label} mode`}>
                <TabsTrigger value={MARKDOWN_FIELD_TAB_WRITE}>Write</TabsTrigger>
                <TabsTrigger value={MARKDOWN_FIELD_TAB_PREVIEW}>Preview</TabsTrigger>
              </TabsList>
              <TabsContent value={MARKDOWN_FIELD_TAB_WRITE}>
                <Field.Control>
                  <Textarea
                    aria-label={label}
                    size={controlSize ?? size}
                    rows={rows}
                    placeholder={placeholder}
                    disabled={disabled}
                    value={value}
                    onChange={(event) => onChange?.(event.target.value)}
                    onBlur={onBlur}
                    className={cn('font-mono')}
                  />
                </Field.Control>
              </TabsContent>
              <TabsContent value={MARKDOWN_FIELD_TAB_PREVIEW} id={previewId} aria-live="polite">
                <MarkdownFieldPreview value={value} />
              </TabsContent>
            </Tabs>
          }
          size={size}
          controlSize={controlSize}
        />
      </Field.Root>
    ),
  })
}
