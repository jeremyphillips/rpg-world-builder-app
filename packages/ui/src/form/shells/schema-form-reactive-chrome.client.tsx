'use client'

import type { ReactNode } from 'react'
import { useFormState, useWatch, type FieldValues, type UseFormReturn } from 'react-hook-form'

import { resolveSchemaFormFooter } from './schema-form-shell.client'

/**
 * Re-renders function chrome when form values or dirty state change.
 * {@link Form} resolves footer/header once per parent render; without this
 * subscription, value-synced fields can update controls while function chrome
 * still reads stale `getValues()`.
 */
export function SchemaFormReactiveFooter<TFieldValues extends FieldValues>({
  footer,
  form,
}: {
  footer: ReactNode | ((form: UseFormReturn<TFieldValues>) => ReactNode)
  form: UseFormReturn<TFieldValues>
}): ReactNode {
  useFormState({ control: form.control })
  useWatch({ control: form.control })
  return resolveSchemaFormFooter(footer, form)
}

export function SchemaFormReactiveHeader<TFieldValues extends FieldValues>({
  header,
  form,
}: {
  header: ReactNode | ((form: UseFormReturn<TFieldValues>) => ReactNode)
  form: UseFormReturn<TFieldValues>
}): ReactNode {
  useFormState({ control: form.control })
  useWatch({ control: form.control })
  return resolveSchemaFormFooter(header, form)
}
