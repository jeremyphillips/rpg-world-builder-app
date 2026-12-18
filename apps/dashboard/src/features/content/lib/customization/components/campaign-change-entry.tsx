import { Badge, Text } from '@rpg/ui'

import { CUSTOMIZATION_ENTRY_BADGE_LABEL } from '../customization-labels'
import type {
  DescribedCustomizationEntry,
  DescribedCustomizationFieldComparison,
} from '../customization.types'
import { CampaignChangeComparison } from './campaign-change-comparison'

const ENTRY_BADGE_TONE = {
  changed: 'neutral',
  added: 'success',
  removed: 'destructive',
} as const

function indentClasses(level: 0 | 1 | 2): string {
  if (level === 0) return ''
  if (level === 1) return 'pl-4'
  return 'pl-8'
}

function isFieldGroupLabel(field: DescribedCustomizationFieldComparison): boolean {
  return field.comparison.seedText === '' && field.comparison.campaignText === ''
}

export type CampaignChangeEntryProps = {
  entry: DescribedCustomizationEntry
  /** Story / nested presentation only — described entries default to section root. */
  indentLevel?: 0 | 1 | 2
}

function FieldComparisonRow({ field }: { field: DescribedCustomizationFieldComparison }) {
  const level = field.nestingLevel === 2 ? 2 : 1

  if (isFieldGroupLabel(field)) {
    return (
      <div className={indentClasses(level)}>
        <Text variant="body-compact" className="font-medium">
          {field.fieldLabel}
        </Text>
      </div>
    )
  }

  return (
    <div className={cnStack(level)}>
      <Text variant="body-compact" className="font-medium">
        {field.fieldLabel}
      </Text>
      <CampaignChangeComparison comparison={field.comparison} />
    </div>
  )
}

function cnStack(level: 1 | 2): string {
  return `${indentClasses(level)} flex flex-col gap-1 border-t ui-border--subtle pt-2`
}

export function CampaignChangeEntry({ entry, indentLevel = 0 }: CampaignChangeEntryProps) {
  const showComparison =
    entry.kind === 'changed' &&
    (entry.comparison != null || entry.orderedListComparison != null) &&
    !entry.fieldComparisons?.length

  return (
    <article className={`flex flex-col gap-2 ${indentClasses(indentLevel)}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Text variant="body-compact" className="font-medium">
            {entry.title}
          </Text>
          {entry.caption ? (
            <Text variant="caption" className="text-muted-foreground">
              {entry.caption}
            </Text>
          ) : null}
        </div>
        <Badge appearance="soft" size="sm" tone={ENTRY_BADGE_TONE[entry.kind]}>
          {CUSTOMIZATION_ENTRY_BADGE_LABEL[entry.kind]}
        </Badge>
      </div>

      {showComparison ? (
        <CampaignChangeComparison
          comparison={entry.comparison!}
          orderedListComparison={entry.orderedListComparison}
        />
      ) : null}

      {entry.fieldComparisons?.length ? (
        <div className="flex flex-col gap-2">
          {entry.fieldComparisons.map((field) => (
            <FieldComparisonRow key={`${field.fieldLabel}-${field.nestingLevel}`} field={field} />
          ))}
        </div>
      ) : null}
    </article>
  )
}
