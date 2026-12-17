'use client'

import type { ReactElement } from 'react'

import { TextSuggestionsField } from '../../../components/field/text-suggestions-field/text-suggestions-field.client'
import { fieldDefaultValue, type TextSuggestionsFieldConfig } from '../../field-config'
import type { TextSuggestionsControlProjection } from '../presence/standard-control-projections'
import type { RegisteredFieldChrome } from '../presence/field-presence.types'

export function renderTextSuggestionsField({
  control,
  shell,
  field,
  resolvedSuggestions,
  config,
}: { control: TextSuggestionsControlProjection } & RegisteredFieldChrome): ReactElement {
  const suggestions = resolvedSuggestions ?? []
  const textConfig = config as TextSuggestionsFieldConfig
  const emptyValue = fieldDefaultValue(textConfig)

  return (
    <TextSuggestionsField
      {...shell}
      suggestions={suggestions}
      placeholder={control.placeholder}
      value={field.value ?? emptyValue}
      onValueChange={field.onChange}
      onBlur={field.onBlur}
    />
  )
}
