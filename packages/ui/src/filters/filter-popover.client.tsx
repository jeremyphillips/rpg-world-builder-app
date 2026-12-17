'use client'

import * as PopoverPrimitive from '@radix-ui/react-popover'
import * as React from 'react'

import { Button } from '../components/button/button.client'
import { CheckboxOption } from '../components/choice/checkbox-option.client'
import { PopoverLayerPortal } from '../components/layer-portal/layer-portal-container.client'
import { popoverContentVariants } from '../components/popover/popover-content.variants'
import { Text } from '../components/typography/text'
import { FilterToolbarLabelSizer } from './filter-toolbar-label-sizer.client'

export type FilterPopoverGroup = {
  id: string
  label: string
  options: readonly { value: string; label: string }[]
  selectedValues: readonly string[]
  onSelectedValuesChange: (values: string[]) => void
}

export type FilterPopoverProps = {
  triggerLabel: string
  /** Widest-label reserve. The live label stays `triggerLabel`. */
  sizingLabels?: readonly string[]
  triggerAriaLabel: string
  groups: readonly FilterPopoverGroup[]
  triggerSize?: 'sm' | 'md'
  disabled?: boolean
  contentClassName?: string
  gridClassName?: string
  primaryColumnClassName?: string
  secondaryColumnClassName?: string
}

function resolveFilterPopoverTriggerSize(triggerSize: 'sm' | 'md'): 'sm' | 'default' {
  return triggerSize === 'md' ? 'default' : 'sm'
}

export function FilterPopover({
  triggerLabel,
  sizingLabels,
  triggerAriaLabel,
  groups,
  triggerSize = 'sm',
  disabled = false,
  contentClassName = popoverContentVariants({ tone: 'filter' }),
  gridClassName = 'grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]',
  primaryColumnClassName = 'min-w-0',
  secondaryColumnClassName = 'min-w-0 space-y-4',
}: FilterPopoverProps) {
  const [open, setOpen] = React.useState(false)

  const toggleValue = (
    selectedValues: readonly string[],
    value: string,
    onSelectedValuesChange: (values: string[]) => void,
  ) => {
    if (selectedValues.includes(value)) {
      onSelectedValuesChange(selectedValues.filter((entry) => entry !== value))
      return
    }
    onSelectedValuesChange([...selectedValues, value])
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <Button
          type="button"
          variant="outline"
          size={resolveFilterPopoverTriggerSize(triggerSize)}
          aria-label={triggerAriaLabel}
          title={triggerLabel}
          disabled={disabled}
          aria-disabled={disabled || undefined}
        >
          {sizingLabels && sizingLabels.length > 0 ? (
            <FilterToolbarLabelSizer labels={sizingLabels}>{triggerLabel}</FilterToolbarLabelSizer>
          ) : (
            triggerLabel
          )}
        </Button>
      </PopoverPrimitive.Trigger>
      <PopoverLayerPortal>
        <PopoverPrimitive.Content align="start" className={contentClassName}>
          <div className={gridClassName}>
            {groups.map((group, index) => (
              <div
                key={group.id}
                className={index === 0 ? primaryColumnClassName : secondaryColumnClassName}
              >
                <Text as="p" variant="caption" className="mb-2 font-body-emphasis">
                  {group.label}
                </Text>
                <div className="space-y-2">
                  {group.options.map((option) => {
                    const checked = group.selectedValues.includes(option.value)
                    const checkboxId = `${group.id}-${option.value}`
                    return (
                      <CheckboxOption
                        key={option.value}
                        id={checkboxId}
                        label={option.label}
                        checked={checked}
                        onCheckedChange={() =>
                          toggleValue(
                            group.selectedValues,
                            option.value,
                            group.onSelectedValuesChange,
                          )
                        }
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </PopoverPrimitive.Content>
      </PopoverLayerPortal>
    </PopoverPrimitive.Root>
  )
}
