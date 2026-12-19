import { useId } from 'react'

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Icon,
  ModificationIndicator,
  Text,
} from '@rpg/ui'

import type { CustomizationSection } from '../customization.types'
import { CampaignChangeEntry } from './campaign-change-entry'

export type CampaignChangesDrawerSectionProps = {
  section: CustomizationSection
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  /** When false, renders a static section header (single-section drawer). */
  collapsible?: boolean
}

function CampaignChangesDrawerSectionEntries({ section }: { section: CustomizationSection }) {
  return (
    <>
      {section.entries.map((entry) => (
        <div
          key={`${entry.title}-${entry.kind}`}
          className="border-b ui-border--subtle pb-3 last:border-b-0 last:pb-0"
        >
          <CampaignChangeEntry entry={entry} />
        </div>
      ))}
    </>
  )
}

export function CampaignChangesDrawerSection({
  section,
  expanded,
  onExpandedChange,
  collapsible = true,
}: CampaignChangesDrawerSectionProps) {
  const contentId = useId()
  const label = section.title ?? 'Changes'

  if (!collapsible) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 border-b ui-border--subtle pb-2">
          <Text variant="label" className="min-w-0 flex-1">
            {label}
          </Text>
          <ModificationIndicator count={section.count} size="sm" />
        </div>
        <CampaignChangesDrawerSectionEntries section={section} />
      </div>
    )
  }

  return (
    <Collapsible open={expanded} onOpenChange={onExpandedChange} className="flex flex-col">
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-2 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-expanded={expanded}
          aria-controls={contentId}
        >
          <Icon
            name="chevron-down"
            className={`size-4 shrink-0 text-muted-foreground transition-transform ${expanded ? '' : '-rotate-90'}`}
            aria-hidden
          />
          <Text variant="label" className="min-w-0 flex-1">
            {label}
          </Text>
          <ModificationIndicator count={section.count} size="sm" />
        </button>
      </CollapsibleTrigger>
      <div className="border-b ui-border--subtle" aria-hidden />
      <CollapsibleContent id={contentId} className="flex flex-col gap-3 py-3">
        <CampaignChangesDrawerSectionEntries section={section} />
      </CollapsibleContent>
    </Collapsible>
  )
}
