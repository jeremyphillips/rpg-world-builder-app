'use client'

import type { FieldLabelActionConfig } from '../../../form/field-config/field-base.types'
import { Button } from '../../button/button.client'
import type { FieldSize } from './field.client'
import { optionalDisclosureActionButtonProps } from '../../../form/optional-disclosure-action-size.lib'

export type FieldLabelActionsProps = {
  actions: readonly FieldLabelActionConfig[]
  fieldSize?: FieldSize
}

/** Shared label-row text actions for leaf fields. */
export function FieldLabelActions({ actions, fieldSize = 'md' }: FieldLabelActionsProps) {
  if (actions.length === 0) return null

  const buttonProps = optionalDisclosureActionButtonProps({
    placement: 'inlineWithLabel',
    fieldSize,
  })

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      {actions.map((action) => (
        <Button
          key={action.id}
          type="button"
          {...buttonProps}
          className="shrink-0"
          disabled={action.disabled}
          aria-label={action.accessibleName}
          onClick={() => {
            void action.onAction()
          }}
        >
          {action.label}
        </Button>
      ))}
    </div>
  )
}
