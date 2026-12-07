'use client'

import type { FieldSize } from '../../../components/ui/field.client'
import { Field } from '../../../components/ui/field.client'
import { Input } from '../../../components/ui/input.client'
import { fieldAnatomyStackVariants } from '../../../components/ui/field.variants'
import { TextSuggestionsActions } from '../../../components/ui/text-suggestions-field-parts.client'
import { useTextSuggestionsField } from '../../../components/ui/text-suggestions-field.use.client'

export type TextSuggestionsControlAdapterProps = {
  id: string
  label: string
  controlSize: FieldSize
  presentationSize: FieldSize
  suggestions: readonly string[]
  placeholder?: string
  disabled?: boolean
  value: string | undefined
  onValueChange: (value: string | undefined) => void
  onBlur?: () => void
  invalid?: boolean
  describedBy?: string
}

/** Text input + advisory suggestions — interactive node only (no field shell). */
export function TextSuggestionsControlAdapter({
  id,
  label,
  controlSize,
  presentationSize,
  suggestions,
  placeholder,
  disabled = false,
  value,
  onValueChange,
  onBlur,
  invalid,
  describedBy,
}: TextSuggestionsControlAdapterProps) {
  const field = useTextSuggestionsField({ value, onValueChange, onBlur })
  const showSuggestions = suggestions.length > 0 && !field.trimmedInput

  return (
    <div className={fieldAnatomyStackVariants({ size: presentationSize })}>
      <Field.Control>
        <Input
          id={id}
          size={controlSize}
          disabled={disabled}
          placeholder={placeholder}
          value={field.displayValue}
          aria-label={label}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={field.handleInputChange}
          onBlur={field.handleInputBlur}
        />
      </Field.Control>
      {showSuggestions ? (
        <TextSuggestionsActions
          suggestions={suggestions}
          disabled={disabled}
          presentationSize={presentationSize}
          onSelect={field.handleSuggestionSelect}
        />
      ) : null}
    </div>
  )
}
