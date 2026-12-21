'use client'

import * as React from 'react'
import { cn } from '../../../lib/utils'
import { ActionButton } from '../../button/action-button.client'
import { Badge } from '../../status/badge'
import {
  cardSurfaceVariants,
  resolveOptionCardSurfaceDensity,
  type CardSurfaceTone,
} from '../../card/card.variants'
import { Collapsible, CollapsibleContent } from '../../collapsible/collapsible.client'
import { DisclosureChevronTrigger } from '../../icon/disclosure-chevron-trigger.client'
import {
  SelectionOptionCardAnatomy,
  SelectionOptionCardTitleMeta,
  type SelectionOptionCardCopyWidth,
  type SelectionOptionCardDensity,
} from '../../selection-option-card/selection-option-card-anatomy.client'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../../popover/tooltip.client'
import { RadioOptionCardLeadingControl } from './radio-option-card-controls.client'
import {
  radioCardGroupItemRowClasses,
  radioCardLeadingControlTitleLineClassName,
  type RadioCardVariant,
  type RadioCardVisualControl,
} from '../../choice/radio-card.variants'
import { useRadioGroupItemSelected } from '../../choice/radio-group.client'
import {
  SelectionTarget,
  SelectionTargetRadio,
  SelectionTargetRaised,
} from '../../choice/selection-target.client'
import {
  optionCardEmbeddedSlotClassName,
  type OptionCardEmbeddedSlotTone,
} from '../../selection-option-card/selection-option-card.lib'
import { resolveEntityRowInlineIconActionButtonSize } from '../../list/entity-row-inline-icon-action-button-size.lib'

export type RadioOptionCardEmbeddedSlotTone = OptionCardEmbeddedSlotTone

export type RadioOptionCardSummaryBadge = {
  label: string
  tooltip?: string
}

export type RadioOptionCardProps = {
  id?: string
  value: string
  disabled?: boolean
  label: string
  description?: string
  summaryItems?: string[]
  summaryLines?: string[]
  summaryContent?: React.ReactNode
  density?: SelectionOptionCardDensity
  variant?: RadioCardVariant
  visualControl?: RadioCardVisualControl
  icon?: React.ReactNode
  titleAdornment?: React.ReactNode
  embedded?: React.ReactNode
  footer?: React.ReactNode
  embeddedTone?: RadioOptionCardEmbeddedSlotTone
  media?: React.ReactNode
  summaryBadge?: RadioOptionCardSummaryBadge
  reserveSummaryBadgeRow?: boolean
  copyWidth?: SelectionOptionCardCopyWidth
  details?: React.ReactNode
  onDetails?: () => void
  onClick?: React.MouseEventHandler<HTMLButtonElement>
  className?: string
  /** Card chrome ladder; defaults to subtle for standalone choice cards. */
  tone?: CardSurfaceTone
}

function resolveRadioCardDetailsAriaLabel(label: string): string {
  return `View ${label} details`
}

function RadioOptionCardSummaryBadgeSlot({ badge }: { badge: RadioOptionCardSummaryBadge }) {
  const badgeNode = (
    <Badge appearance="soft" tone="neutral" size="sm">
      {badge.label}
    </Badge>
  )

  if (!badge.tooltip) {
    return badgeNode
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">{badgeNode}</span>
        </TooltipTrigger>
        <TooltipContent>{badge.tooltip}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function RadioOptionCardDetailsAction({
  ariaLabel,
  density,
  onDetails,
}: {
  ariaLabel: string
  density: SelectionOptionCardDensity
  onDetails: () => void
}) {
  return (
    <SelectionTargetRaised>
      <TooltipProvider>
        <Tooltip>
          {/*
            Wrap the ActionButton: TooltipTrigger asChild merges cursor utilities onto
            the child, and Button rejects those as consumer chrome. The button already
            owns pointer cursor via ui-button.
          */}
          <TooltipTrigger asChild>
            <span className="ui-radio-card__details-action inline-flex">
              <ActionButton
                action="details"
                variant="text"
                tone="neutral"
                size={resolveEntityRowInlineIconActionButtonSize(density)}
                aria-label={ariaLabel}
                onClick={onDetails}
              />
            </span>
          </TooltipTrigger>
          <TooltipContent>View details</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </SelectionTargetRaised>
  )
}

function resolveRadioOptionCardTitleEndSlot(
  label: string,
  details: React.ReactNode | undefined,
  onDetails: (() => void) | undefined,
  density: SelectionOptionCardDensity,
): React.ReactNode {
  if (details) {
    return <DisclosureChevronTrigger label={`${label} details`} />
  }
  if (onDetails) {
    return (
      <RadioOptionCardDetailsAction
        ariaLabel={resolveRadioCardDetailsAriaLabel(label)}
        density={density}
        onDetails={onDetails}
      />
    )
  }
  return undefined
}

function resolveRadioOptionCardShellClassName({
  variant,
  density,
  tone,
  selected,
  disabled,
  media,
  className,
}: {
  variant: RadioCardVariant
  density: SelectionOptionCardDensity
  tone: CardSurfaceTone
  selected: boolean
  disabled?: boolean
  media?: React.ReactNode
  className?: string
}): string {
  if (variant === 'row') {
    return cn(
      radioCardGroupItemRowClasses({ density }),
      'group ui-radio-card ui-radio-card--row',
      density === 'compact' ? 'ui-radio-card--row-compact' : 'ui-radio-card--row-comfortable',
      selected && 'ui-interactive-row--selected-bordered',
      disabled && 'opacity-50',
      className,
    )
  }

  return cn(
    cardSurfaceVariants({
      tone,
      density: resolveOptionCardSurfaceDensity(density),
      interactive: !disabled,
      selected,
      disabled,
    }),
    'group ui-radio-card',
    density === 'compact' ? 'ui-radio-card--compact' : 'ui-radio-card--comfortable',
    media && 'ui-radio-card--media',
    className,
  )
}

type RadioOptionCardInteriorProps = Pick<
  RadioOptionCardProps,
  | 'id'
  | 'value'
  | 'label'
  | 'description'
  | 'summaryItems'
  | 'summaryLines'
  | 'summaryContent'
  | 'density'
  | 'variant'
  | 'visualControl'
  | 'icon'
  | 'titleAdornment'
  | 'embedded'
  | 'footer'
  | 'embeddedTone'
  | 'media'
  | 'summaryBadge'
  | 'reserveSummaryBadgeRow'
  | 'copyWidth'
  | 'details'
  | 'onDetails'
  | 'disabled'
  | 'onClick'
> & {
  selected: boolean
}

function RadioOptionCardBodyExtras({
  embeddedTone,
  selected,
  embedded,
  footer,
}: Pick<RadioOptionCardInteriorProps, 'embeddedTone' | 'selected' | 'embedded' | 'footer'>) {
  return (
    <>
      {selected && embedded ? (
        <div
          className={cn('ui-radio-card__embedded', optionCardEmbeddedSlotClassName(embeddedTone))}
        >
          {embedded}
        </div>
      ) : null}
      {footer ? <div className="ui-radio-card__footer">{footer}</div> : null}
    </>
  )
}

function RadioOptionCardPrimaryRow(props: RadioOptionCardInteriorProps) {
  const {
    id,
    value,
    label,
    description,
    summaryItems,
    summaryLines,
    summaryContent,
    density = 'comfortable',
    variant = 'card',
    visualControl = 'radio',
    icon,
    titleAdornment,
    media,
    summaryBadge,
    reserveSummaryBadgeRow = false,
    copyWidth = 'fill',
    details,
    onDetails,
    disabled,
    onClick,
  } = props

  const summaryBadgeNode = summaryBadge ? (
    <RadioOptionCardSummaryBadgeSlot badge={summaryBadge} />
  ) : null

  const leadingIndicator =
    visualControl === 'icon' && icon ? (
      <RadioOptionCardLeadingControl
        visualControl="icon"
        icon={icon}
        variant={variant}
        density={density}
      />
    ) : undefined

  const titleEndSlot = resolveRadioOptionCardTitleEndSlot(label, details, onDetails, density)

  const leadingControl = (
    <SelectionTargetRadio
      id={id}
      value={value}
      disabled={disabled}
      indicator={leadingIndicator}
      aria-label={label}
      aria-describedby={description ? `${id}-description` : undefined}
      onClick={onClick}
    />
  )

  return (
    <SelectionOptionCardAnatomy
      density={density}
      leadingControl={
        variant === 'card' ? (
          <div
            className={radioCardLeadingControlTitleLineClassName({
              density,
              titleEnd: titleEndSlot != null,
            })}
          >
            {leadingControl}
          </div>
        ) : (
          leadingControl
        )
      }
      leadingMedia={variant === 'row' ? media : undefined}
      label={label}
      titleAdornment={titleAdornment}
      titleEndSlot={titleEndSlot}
      description={description}
      summaryItems={summaryItems}
      summaryLines={summaryLines}
      summaryContent={summaryContent}
      summaryBadge={summaryBadgeNode}
      reserveSummaryBadgeRow={reserveSummaryBadgeRow || summaryBadge != null}
      copyWidth={copyWidth}
    />
  )
}

function RadioOptionCardInterior(props: RadioOptionCardInteriorProps) {
  const { id, variant = 'card', media, embedded, footer, embeddedTone, selected } = props
  const showCardMedia = Boolean(media && variant === 'card')

  return (
    <SelectionTarget htmlFor={id}>
      {showCardMedia ? <div className="ui-radio-card__media">{media}</div> : null}
      <div className={cn('ui-radio-card__body', showCardMedia && 'flex min-h-0 flex-1 flex-col')}>
        <RadioOptionCardPrimaryRow {...props} />
        <RadioOptionCardBodyExtras
          embeddedTone={embeddedTone}
          selected={selected}
          embedded={embedded}
          footer={footer}
        />
      </div>
    </SelectionTarget>
  )
}

export const RadioOptionCard = React.forwardRef<HTMLDivElement, RadioOptionCardProps>(
  (props, ref) => {
    const {
      className,
      density = 'comfortable',
      variant = 'card',
      details,
      disabled,
      value,
      id,
      media,
      tone = 'subtle',
    } = props
    const selected = useRadioGroupItemSelected(value)
    const detailsBodyId = details && id ? `${id}-details` : undefined
    const shellClassName = resolveRadioOptionCardShellClassName({
      variant,
      density,
      tone,
      selected,
      disabled,
      media,
      className,
    })
    const cardInterior = <RadioOptionCardInterior {...props} selected={selected} />

    if (details) {
      return (
        <Collapsible>
          <div ref={ref} className={shellClassName} data-disabled={disabled ? true : undefined}>
            {cardInterior}
            <CollapsibleContent id={detailsBodyId} className="ui-radio-card__details">
              {details}
            </CollapsibleContent>
          </div>
        </Collapsible>
      )
    }

    return (
      <div ref={ref} className={shellClassName} data-disabled={disabled ? true : undefined}>
        {cardInterior}
      </div>
    )
  },
)
RadioOptionCard.displayName = 'RadioOptionCard'

export function RadioOptionCardTitleAdornment({
  badge,
  titleMeta,
}: {
  badge?: string
  titleMeta?: string
}) {
  if (!badge && !titleMeta) {
    return null
  }

  return (
    <>
      {titleMeta ? <SelectionOptionCardTitleMeta>{titleMeta}</SelectionOptionCardTitleMeta> : null}
      {badge ? (
        <Badge appearance="soft" tone="info" size="sm">
          {badge}
        </Badge>
      ) : null}
    </>
  )
}
