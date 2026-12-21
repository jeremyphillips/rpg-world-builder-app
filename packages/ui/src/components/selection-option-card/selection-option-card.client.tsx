'use client'

import type { ReactNode } from 'react'
import { Slot } from '@radix-ui/react-slot'

import { cn } from '../../lib/utils'
import { Button } from '../button/button.client'
import { RowActionsMenu, type RowActionMenuItem } from '../data-table/data-table.client'
import {
  SelectionOptionCardAnatomy,
  SelectionOptionCardHeaderEyebrow,
  resolveSelectionOptionCardHeaderActionSize,
  type SelectionOptionCardDensity,
} from './selection-option-card-anatomy.client'
import type { EyebrowVariantProps } from '../typography/eyebrow.variants'
import {
  cardSurfaceVariants,
  resolveOptionCardSurfaceDensity,
  type CardElevation,
} from '../card/card.variants'
import {
  optionCardEmbeddedSlotClassName,
  type OptionCardEmbeddedSlotTone,
} from './selection-option-card.lib'

export type { SelectionOptionCardDensity } from './selection-option-card-anatomy.client'

export type SelectionOptionCardHeaderActionDescriptor = {
  label: string
  onClick: () => void
  ariaLabel?: string
}

export type SelectionOptionCardHeaderMenuDescriptor = {
  items: RowActionMenuItem[]
  triggerLabel: string
  disabled?: boolean
}

/**
 * Static selected option card — same density scale as radio chooser cards.
 *
 * **Visual parity vs structural parity:** density controls typography and rhythm
 * (title, description, summary, eyebrow). Selected cards may omit the radio
 * control, use summary-shell padding, expose header actions, and condense layout
 * without changing density scale when transitioning from chooser → selected.
 */
export type SelectionOptionCardProps = {
  selected: boolean
  disabled?: boolean
  asChild?: boolean
  density?: SelectionOptionCardDensity
  /** Shell depth — defaults raised so chooser cards keep depth after tone/elevation split. */
  elevation?: CardElevation
  headerStartSlot?: ReactNode
  /** Renders a density-scaled eyebrow in the header row (preferred over raw `Eyebrow` in `headerStartSlot`). */
  headerEyebrow?: string
  headerEyebrowSize?: EyebrowVariantProps['size']
  headerAction?: SelectionOptionCardHeaderActionDescriptor
  headerMenu?: SelectionOptionCardHeaderMenuDescriptor
  label: string
  /** Inline content after the title. Callers pass `SelectionOptionCardTitleMeta`. */
  titleAdornment?: ReactNode
  description?: string
  summaryLines?: string[]
  /** Rich summary under the description, in normal flow (not the equal-height badge row). */
  summaryContent?: ReactNode
  /**
   * Nested region below the description. The card owns the chrome via
   * `optionCardEmbeddedSlotClassName`.
   */
  embedded?: ReactNode
  embeddedTone?: OptionCardEmbeddedSlotTone
  className?: string
}

function resolveSelectionOptionCardHeaderMenuTriggerSize(
  density: SelectionOptionCardDensity,
): 'default' | 'compact' {
  return density === 'spacious' ? 'default' : 'compact'
}

function SelectionOptionCardHeaderEnd({
  density,
  headerAction,
  headerMenu,
}: {
  density: SelectionOptionCardDensity
  headerAction?: SelectionOptionCardHeaderActionDescriptor
  headerMenu?: SelectionOptionCardHeaderMenuDescriptor
}) {
  if (!headerAction && !headerMenu) {
    return null
  }

  const actionSize = resolveSelectionOptionCardHeaderActionSize(density)
  const menuTriggerSize = resolveSelectionOptionCardHeaderMenuTriggerSize(density)

  return (
    <div className="ui-selection-option-card__header-action-slot">
      <span className="flex items-center gap-1">
        {headerAction ? (
          <SelectionOptionCardHeaderAction
            label={headerAction.label}
            onClick={headerAction.onClick}
            ariaLabel={headerAction.ariaLabel}
            size={actionSize}
          />
        ) : null}
        {headerMenu ? (
          <RowActionsMenu
            items={headerMenu.items}
            triggerLabel={headerMenu.triggerLabel}
            triggerSize={menuTriggerSize}
            disabled={headerMenu.disabled}
          />
        ) : null}
      </span>
    </div>
  )
}

function SelectionOptionCardHeaderRow({
  density = 'comfortable',
  headerEyebrow,
  headerEyebrowSize,
  headerStartSlot,
  headerAction,
  headerMenu,
}: Pick<
  SelectionOptionCardProps,
  | 'density'
  | 'headerEyebrow'
  | 'headerEyebrowSize'
  | 'headerStartSlot'
  | 'headerAction'
  | 'headerMenu'
>) {
  const startSlot = headerEyebrow ? (
    <SelectionOptionCardHeaderEyebrow density={density} size={headerEyebrowSize}>
      {headerEyebrow}
    </SelectionOptionCardHeaderEyebrow>
  ) : (
    headerStartSlot
  )

  const endSlot = (
    <SelectionOptionCardHeaderEnd
      density={density}
      headerAction={headerAction}
      headerMenu={headerMenu}
    />
  )

  if (!startSlot && !headerAction && !headerMenu) {
    return null
  }

  return (
    <div className="ui-selection-option-card__header-row">
      {startSlot ? <div className="min-w-0">{startSlot}</div> : null}
      {endSlot}
    </div>
  )
}

export type SelectionOptionCardHeaderActionProps = {
  label: string
  onClick: () => void
  ariaLabel?: string
  size: 'xs' | 'sm'
}

/** Compact link action for the selection card header row. */
export function SelectionOptionCardHeaderAction({
  label,
  onClick,
  ariaLabel,
  size,
}: SelectionOptionCardHeaderActionProps) {
  return (
    <Button
      type="button"
      variant="text"
      size={size}
      className="shrink-0"
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {label}
    </Button>
  )
}

export function SelectionOptionCard({
  selected,
  disabled = false,
  asChild = false,
  density = 'comfortable',
  elevation = 'raised',
  headerStartSlot,
  headerEyebrow,
  headerEyebrowSize,
  headerAction,
  headerMenu,
  label,
  titleAdornment,
  description,
  summaryLines,
  summaryContent,
  embedded,
  embeddedTone = 'divider',
  className,
}: SelectionOptionCardProps) {
  const Comp = asChild ? Slot : 'div'
  const headerRow =
    headerStartSlot || headerEyebrow || headerAction || headerMenu ? (
      <SelectionOptionCardHeaderRow
        density={density}
        headerEyebrow={headerEyebrow}
        headerEyebrowSize={headerEyebrowSize}
        headerStartSlot={headerStartSlot}
        headerAction={headerAction}
        headerMenu={headerMenu}
      />
    ) : undefined

  return (
    <Comp
      className={cn(
        cardSurfaceVariants({
          tone: 'strong',
          elevation,
          density: resolveOptionCardSurfaceDensity(density),
          selected,
          disabled,
        }),
        className,
      )}
      aria-disabled={disabled || undefined}
    >
      <div className="ui-selection-option-card__body">
        <SelectionOptionCardAnatomy
          density={density}
          headerRow={headerRow}
          label={label}
          titleAdornment={titleAdornment}
          description={description}
          summaryLines={summaryLines}
          summaryContent={summaryContent}
          embedded={
            embedded ? (
              <div className={optionCardEmbeddedSlotClassName(embeddedTone)}>{embedded}</div>
            ) : undefined
          }
          useSummaryTitle
        />
      </div>
    </Comp>
  )
}
