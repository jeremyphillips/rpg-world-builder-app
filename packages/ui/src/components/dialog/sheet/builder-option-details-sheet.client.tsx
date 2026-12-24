'use client'

import * as React from 'react'

import { Eyebrow } from '../../typography/eyebrow'
import { Heading } from '../../typography/heading'
import { RichTextContent } from '../../rich-text/rich-text-content'
import { Sheet } from './sheet.client'
import { type SheetSurface } from './sheet.variants'
import { MetadataList } from '../../metadata-list/metadata-list'
import { Text } from '../../typography/text'
import { InfoTooltip } from '../../popover/tooltip.client'
import { dialogPanelActionRowClasses } from '../panel/dialog-panel.variants'
import { joinInlineMetadata } from '@rpg/contracts/primitives'

export type BuilderOptionPrimaryActionPlacement = 'header' | 'footer'

export type BuilderOptionDetailsMetadata = {
  label: string
  value: React.ReactNode
}

export type BuilderOptionDetailsSectionItem = {
  title: string
  body?: React.ReactNode
  /** Level-grouped grant summary lines rendered below the title. */
  summaryLines?: string[]
  metadata?: string[]
  optionPool?: {
    summary: string
    optionLabels: string[]
  }
}

export type BuilderOptionDetailsSection = {
  title: string
  description?: React.ReactNode
  items?: BuilderOptionDetailsSectionItem[]
}

export type BuilderOptionDetailsSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  eyebrow?: string
  /** HTML string rendered with RichTextContent when present. */
  descriptionHtml?: string
  metadata?: BuilderOptionDetailsMetadata[]
  sections?: BuilderOptionDetailsSection[]
  primaryAction?: React.ReactNode
  /** Where to render `primaryAction`. Defaults to `header`. */
  primaryActionPlacement?: BuilderOptionPrimaryActionPlacement
  /** Override the default lifted drawer plane when a feature needs a different shell fill. */
  surface?: SheetSurface
  /** Full-bleed artwork rendered above padded header/body content. */
  heroImage?: React.ReactNode
  /** Override Radix return-focus when the sheet is controlled without a Dialog trigger. */
  onCloseAutoFocus?: (event: Event) => void
}

function SectionItem({ item }: { item: BuilderOptionDetailsSectionItem }) {
  return (
    <li className="space-y-1">
      <Heading variant="subsection" as="h3">
        {item.title}
      </Heading>
      {item.summaryLines && item.summaryLines.length > 0 ? (
        item.summaryLines.map((line, index) => (
          <Text key={`${item.title}-summary-${index}`} variant="supporting">
            {line}
          </Text>
        ))
      ) : item.metadata && item.metadata.length > 0 ? (
        <Text variant="supporting">{joinInlineMetadata(item.metadata)}</Text>
      ) : null}
      {item.optionPool ? (
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
          <Text variant="muted" as="span">
            {item.optionPool.summary}
          </Text>
          <InfoTooltip aria-label={`${item.title} options`}>
            {item.optionPool.optionLabels.join(', ')}
          </InfoTooltip>
        </div>
      ) : item.summaryLines && item.summaryLines.length > 0 ? null : item.body ? (
        typeof item.body === 'string' ? (
          <RichTextContent html={item.body} size="md" tone="muted" />
        ) : (
          item.body
        )
      ) : null}
    </li>
  )
}

function DetailsSection({ section }: { section: BuilderOptionDetailsSection }) {
  const hasItems = section.items && section.items.length > 0

  return (
    <section className="space-y-2">
      <Heading variant="sheetSection" as="h2" className="mb-2">
        {section.title}
      </Heading>
      {section.description ? (
        typeof section.description === 'string' ? (
          <RichTextContent html={section.description} size="md" tone="muted" className="mb-4" />
        ) : (
          <div className="mb-4">{section.description}</div>
        )
      ) : null}
      {hasItems ? (
        <ul className="space-y-4" role="list">
          {section.items!.map((item) => (
            <SectionItem key={item.title} item={item} />
          ))}
        </ul>
      ) : null}
    </section>
  )
}

/**
 * Reusable detail sheet for character builder option cards (species, class, …).
 */
export function BuilderOptionDetailsSheet({
  open,
  onOpenChange,
  title,
  eyebrow,
  descriptionHtml,
  metadata,
  sections,
  primaryAction,
  primaryActionPlacement = 'header',
  surface = 'background',
  heroImage,
  onCloseAutoFocus,
}: BuilderOptionDetailsSheetProps) {
  const visibleMetadata = metadata?.filter((row) => row.value != null && row.value !== '')
  const visibleSections = sections?.filter(
    (section) => section.description || (section.items && section.items.length > 0),
  )
  const showHeaderAction = primaryAction != null && primaryActionPlacement === 'header'
  const hasMedia = heroImage != null

  const header = (
    <Sheet.Header
      kicker={eyebrow ? <Eyebrow size="xs">{eyebrow}</Eyebrow> : undefined}
      headline={title}
      endSlot={showHeaderAction ? primaryAction : undefined}
    />
  )

  const bodyContent = (
    <>
      {visibleMetadata && visibleMetadata.length > 0 ? (
        <MetadataList items={visibleMetadata} size="sm" />
      ) : null}
      {descriptionHtml ? (
        <RichTextContent
          id="builder-option-details-description"
          html={descriptionHtml}
          size="md"
          tone="muted"
        />
      ) : null}
      {visibleSections?.map((section) => (
        <DetailsSection key={section.title} section={section} />
      ))}
    </>
  )

  return (
    <Sheet.Root open={open} onOpenChange={onOpenChange}>
      <Sheet.Content
        surface={surface}
        hasMedia={hasMedia}
        aria-describedby={descriptionHtml ? 'builder-option-details-description' : undefined}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        {hasMedia ? (
          <Sheet.MediaScroll
            media={<div className="shrink-0 w-full overflow-hidden">{heroImage}</div>}
            header={header}
          >
            <div className="space-y-6">{bodyContent}</div>
          </Sheet.MediaScroll>
        ) : (
          <>
            {header}
            <Sheet.Body className="space-y-6">{bodyContent}</Sheet.Body>
          </>
        )}
        {primaryAction && primaryActionPlacement === 'footer' ? (
          <Sheet.Footer>
            <div className={dialogPanelActionRowClasses}>{primaryAction}</div>
          </Sheet.Footer>
        ) : null}
      </Sheet.Content>
    </Sheet.Root>
  )
}
