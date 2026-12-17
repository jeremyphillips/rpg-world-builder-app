'use client'

import * as React from 'react'

import { Button } from '../../button/button.client'
import { Field, type FieldSize, useFieldRootContext } from '../anatomy/field.client'
import { wrapFieldAnatomyChrome } from '../anatomy/field-chrome-shell'
import { FieldLayout } from '../anatomy/field-layout'
import { FormFieldLabel } from '../../../form/presentation/form-field-label.client'
import { Input } from '../primitives/input/input.client'
import { InputActionGroup } from '../primitives/input/input-action-group.client'
import { Text } from '../../typography/text'
import { resolveAttachedButtonSize } from '../anatomy/field-sizing.variants'
import type { FieldWidth } from '../anatomy/field-control.variants'
import type { FieldHintPosition } from '../anatomy/field.variants'

import type { FieldChrome } from '../anatomy/field-chrome.variants'
import type { TrailingFieldActionConfig } from '../../../form/field-config/field-base.types'

export type TextFieldTrailingActionProps = {
  id: string
  label: string
  error?: string
  invalid?: boolean
  describedBy?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: React.ReactNode
  required?: boolean
  width?: FieldWidth
  size?: FieldSize
  controlSize?: FieldSize
  chrome?: FieldChrome
  trailingAction: TrailingFieldActionConfig
  disabled?: boolean
  type?: string
  inputProps: Omit<React.ComponentProps<typeof Input>, 'id' | 'size' | 'disabled' | 'type'>
}

function TextFieldTrailingActionError({
  actionErrorId,
  error,
}: {
  actionErrorId: string
  error: string
}) {
  return (
    <Text id={actionErrorId} variant="destructive" role="alert">
      {error}
    </Text>
  )
}

export function TextFieldTrailingActionControl({
  id,
  size = 'md',
  inputInvalid,
  disabled,
  fieldDescribedBy,
  required,
  trailingAction,
  actionDisabled,
  actionErrorId,
  type,
  inputProps,
  ref,
}: {
  id: string
  size: FieldSize
  inputInvalid: boolean
  disabled?: boolean
  fieldDescribedBy?: string
  required?: boolean
  trailingAction: TrailingFieldActionConfig
  actionDisabled: boolean
  actionErrorId?: string
  type?: string
  inputProps: TextFieldTrailingActionProps['inputProps']
  ref: React.ForwardedRef<HTMLInputElement>
}) {
  const { describedBy: contextDescribedBy } = useFieldRootContext('TextFieldTrailingActionControl')
  const describedBy = fieldDescribedBy ?? contextDescribedBy
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <InputActionGroup
        size={size}
        invalid={inputInvalid}
        disabled={Boolean(disabled)}
        aria-labelledby={`${id}-label`}
      >
        <Input
          ref={ref}
          grouped
          id={id}
          size={size}
          type={type}
          disabled={disabled}
          aria-describedby={describedBy}
          aria-invalid={inputInvalid || undefined}
          aria-required={required || undefined}
          {...inputProps}
        />
        <InputActionGroup.Action disabled={actionDisabled} aria-describedby={actionErrorId}>
          <Button
            variant="attached"
            size={resolveAttachedButtonSize(size)}
            type="button"
            onClick={() => void trailingAction.onAction()}
          >
            <span className="inline-flex items-center gap-1.5">
              {trailingAction.icon ? (
                <span className="inline-flex shrink-0" aria-hidden="true">
                  {trailingAction.icon}
                </span>
              ) : null}
              {trailingAction.label}
            </span>
          </Button>
        </InputActionGroup.Action>
      </InputActionGroup>
      {trailingAction.error && actionErrorId ? (
        <TextFieldTrailingActionError actionErrorId={actionErrorId} error={trailingAction.error} />
      ) : null}
    </div>
  )
}

/** Text field with a joined trailing action — separate from default TextField to keep complexity low. */
export const TextFieldTrailingAction = React.forwardRef<
  HTMLInputElement,
  TextFieldTrailingActionProps
>(
  (
    {
      id,
      label,
      error,
      invalid,
      describedBy: fieldDescribedBy,
      hint,
      hintPosition,
      info,
      required,
      width,
      size = 'md',
      controlSize,
      chrome,
      trailingAction,
      disabled,
      type,
      inputProps,
    },
    ref,
  ) => {
    const actionErrorId = trailingAction.error ? `${id}-action-error` : undefined
    const actionDisabled = trailingAction.disabled || trailingAction.pending || Boolean(disabled)
    const inputInvalid = invalid ?? Boolean(error)

    return wrapFieldAnatomyChrome({
      chrome,
      size,
      children: (
        <Field.Root
          id={id}
          error={error}
          invalid={invalid}
          describedBy={fieldDescribedBy}
          hint={hint}
          hintPosition={hintPosition}
          required={required}
          size={size}
          controlSize={controlSize}
          width={width}
          anatomy
        >
          <FieldLayout
            wrapControl={false}
            label={
              <FormFieldLabel
                id={`${id}-label`}
                htmlFor={id}
                label={label}
                info={info}
                required={required}
              />
            }
            control={
              <TextFieldTrailingActionControl
                ref={ref}
                id={id}
                size={controlSize ?? size}
                inputInvalid={inputInvalid}
                disabled={disabled}
                fieldDescribedBy={fieldDescribedBy}
                required={required}
                trailingAction={trailingAction}
                actionDisabled={actionDisabled}
                actionErrorId={actionErrorId}
                type={type}
                inputProps={inputProps}
              />
            }
            size={size}
            controlSize={controlSize}
          />
        </Field.Root>
      ),
    })
  },
)
TextFieldTrailingAction.displayName = 'TextFieldTrailingAction'
