import {
  characterBuilderStepSelectionMessages,
  formatFieldMessage,
  type CharacterClass,
  type ResolvedSpellcastingProgressionConfig,
} from '@rpg/contracts'
import { Badge, Button, Text } from '@rpg/ui'

import { buildClassContentDisplayImageInput, getContentDisplayImage } from '@/features/content'

import {
  formatClassCardOption,
  resolveClassCardSummaryBadge,
} from '../../../../lib/builder/builder-option-display.lib'
import { OptionCardImage } from '../../../option-card-image/option-card-image'

const DETAILS_LABEL = 'Details'
const CHANGE_CLASS_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.changeClass())

export type BuilderClassCommittedSummaryProps = {
  characterClass: CharacterClass
  spellcastingProgression: ResolvedSpellcastingProgressionConfig
  compact?: boolean
  subclassLabel?: string
  onOpenDetails: () => void
  onChangeClass: () => void
}

export function BuilderClassCommittedSummary({
  characterClass,
  spellcastingProgression,
  compact = false,
  subclassLabel,
  onOpenDetails,
  onChangeClass,
}: BuilderClassCommittedSummaryProps) {
  const card = formatClassCardOption(characterClass)
  const summaryBadge = resolveClassCardSummaryBadge(characterClass, spellcastingProgression)
  const display = getContentDisplayImage(buildClassContentDisplayImageInput(characterClass))

  return (
    <div className={compact ? 'mb-4' : 'mb-6'}>
      <h3 className="sr-only">{characterClass.name}</h3>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        {display ? (
          <div className={compact ? 'w-16 shrink-0' : 'w-24 shrink-0'}>
            <OptionCardImage display={display} />
          </div>
        ) : null}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <Text as="p" variant="body" className="font-body-emphasis text-foreground">
              {characterClass.name}
            </Text>
            {summaryBadge ? (
              <Badge appearance="soft" tone="neutral" title={summaryBadge.tooltip}>
                {summaryBadge.label}
              </Badge>
            ) : null}
          </div>
          {card.description ? (
            <Text as="p" variant="supporting">
              {card.description}
            </Text>
          ) : null}
          {subclassLabel ? (
            <Text as="p" variant="supporting">
              {subclassLabel}
            </Text>
          ) : null}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onOpenDetails}>
              {DETAILS_LABEL}
            </Button>
            {!compact ? (
              <Button type="button" variant="outline" size="sm" onClick={onChangeClass}>
                {CHANGE_CLASS_LABEL}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
