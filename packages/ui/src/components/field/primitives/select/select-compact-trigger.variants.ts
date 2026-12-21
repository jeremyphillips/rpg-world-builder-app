import { cn } from '../../../../lib/utils'
import type { FieldDigits } from '../../anatomy/field-digit-metrics'
import type { FieldSize } from '../../anatomy/field-root.lib'
import { fieldControlTriggerVariants } from '../../anatomy/field-control.variants'
import {
  resolveFieldGroupCaretSlotClass,
  resolveFieldGroupSizeClass,
  UI_FIELD_GROUP_VALUE_SLOT_FILL_CLASS,
} from '../../groups/field-group.styles'
import {
  groupedSegmentShellClasses,
  resolveGroupedSegmentSurface,
  resolveGroupedValueSlotPadding,
  type GroupedSegmentPosition,
  type GroupedSegmentSurface,
  type GroupedSurfaceRole,
  type GroupedValueSlotPosition,
  type GroupedValueSlotTrailing,
} from '../../groups/grouped-segment.variants'

function selectValueDigitsClass(digits: FieldDigits): string {
  return `ui-select-value--digits-${digits}`
}

export type { GroupedValueSlotPosition, GroupedValueSlotTrailing }

/** Grouped select segment shell — height, corners, wash; no padding. */
export function groupedSelectSegmentShellClasses(
  size: FieldSize,
  position: Extract<GroupedSegmentPosition, 'start' | 'end'>,
  options: {
    surface?: GroupedSegmentSurface
    surfaceRole?: GroupedSurfaceRole
  } = {},
): string {
  const surface = options.surface ?? resolveGroupedSegmentSurface(options.surfaceRole ?? 'value')

  return groupedSegmentShellClasses(size, { position, surface })
}

/** Grouped fixed-label segment shell — height, end wash; no padding. */
export function groupedEndLabelSegmentShellClasses(size: FieldSize): string {
  return groupedSegmentShellClasses(size, {
    position: 'end',
    surface: resolveGroupedSegmentSurface('unit'),
  })
}

/** Shell classes — border, radius, bg, focus; no padding. */
export function selectTriggerShellClasses(
  size: FieldSize,
  options: { grouped: boolean; groupedPosition: 'start' | 'end' },
): string {
  if (options.grouped) {
    return groupedSelectSegmentShellClasses(size, options.groupedPosition, {
      surfaceRole: options.groupedPosition === 'end' ? 'unit' : 'value',
    })
  }

  return cn(fieldControlTriggerVariants({ size }), 'items-stretch')
}

export function groupedValueSlotClasses(
  size: FieldSize,
  options: {
    position: GroupedValueSlotPosition
    trailing?: GroupedValueSlotTrailing
    digits?: FieldDigits
    textSizing?: boolean
    prose?: boolean
  },
): string {
  const padding = resolveGroupedValueSlotPadding(size, options.position, {
    trailing: options.trailing,
  })

  if (options.digits != null) {
    return cn(padding, 'shrink-0 tabular-nums', selectValueDigitsClass(options.digits))
  }

  if (options.textSizing) {
    return cn(padding, 'ui-select-value', 'shrink-0')
  }

  // Fill only for standalone prose triggers; grouped slots stay content-sized so joined
  // pairs keep intrinsic segment width and caret columns inside the shell.
  return cn(
    padding,
    options.prose && options.position === 'standalone' && UI_FIELD_GROUP_VALUE_SLOT_FILL_CLASS,
  )
}

export function selectValueSlotGhostClasses(_size: FieldSize): string {
  return 'ui-select-value__ghost'
}

export function selectValueSlotOverlayClasses(): string {
  return 'ui-select-value__overlay'
}

export function selectCaretSlotClasses(
  size: FieldSize,
  options: { groupedStart: boolean },
): string {
  return cn(
    resolveFieldGroupSizeClass(size),
    resolveFieldGroupCaretSlotClass({ groupedStart: options.groupedStart }),
  )
}
