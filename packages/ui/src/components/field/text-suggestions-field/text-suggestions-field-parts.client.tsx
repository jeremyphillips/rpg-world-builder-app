'use client'

import { Chip } from '../../status/chip.client'
import { ChipGroup } from '../../status/chip-group.client'
import type { FieldSize } from '../anatomy/field.client'
import { fieldAnatomyStackVariants, fieldChipWrapGapClasses } from '../anatomy/field.variants'
import { formatTextSuggestionLabel } from './text-suggestions-field.lib'

const RECOMMENDED_LABEL_CLASS = 'text-fine-sm font-medium text-muted-foreground'

interface TextSuggestionsActionsProps {
  suggestions: readonly string[]
  onSelect: (term: string) => void
  disabled?: boolean
  presentationSize?: FieldSize
}

/** Inline advisory suggestion chips shown beneath an empty text-suggestions field. */
export function TextSuggestionsActions({
  suggestions,
  onSelect,
  disabled = false,
  presentationSize = 'md',
}: TextSuggestionsActionsProps) {
  if (suggestions.length === 0) return null

  return (
    <div className={fieldAnatomyStackVariants({ size: presentationSize })}>
      <span className={RECOMMENDED_LABEL_CLASS}>Recommended</span>
      <ChipGroup className={fieldChipWrapGapClasses}>
        {suggestions.map((term) => (
          <Chip
            key={term}
            mode="selectable"
            size="xs"
            selected={false}
            disabled={disabled}
            leadingIcon={null}
            onSelectedChange={(selected) => {
              if (selected) onSelect(term)
            }}
          >
            {formatTextSuggestionLabel(term)}
          </Chip>
        ))}
      </ChipGroup>
    </div>
  )
}
