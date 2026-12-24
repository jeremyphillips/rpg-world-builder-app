'use client'

import * as React from 'react'
import type { DefaultValues, FieldValues, UseFormReturn } from 'react-hook-form'
import type { ZodType } from 'zod'

import { createValidateSilently, makeResolver } from '../config/form-resolver'
import { buildDefaultValues, type FormItem } from '../field-config'
import { mergeCallerDefaultsIntoSynthesized } from './merge-caller-form-defaults.lib'

/** `useForm` return for schema-driven shells — alias preserves resolver inference without narrowing public assignability. */
export type SchemaFormUseFormReturn<TFieldValues extends FieldValues> = UseFormReturn<TFieldValues>

/** Merges synthesized field defaults with caller overrides (mount-time capture only). */
function mergeSchemaFormDefaultValues<TFieldValues extends FieldValues>(
  fields: FormItem[],
  defaultValues?: DefaultValues<TFieldValues>,
): DefaultValues<TFieldValues> {
  const synthesized = buildDefaultValues(fields)
  if (defaultValues === undefined) {
    return synthesized as DefaultValues<TFieldValues>
  }
  return mergeCallerDefaultsIntoSynthesized(
    synthesized,
    defaultValues as Record<string, unknown>,
  ) as DefaultValues<TFieldValues>
}

/** One-time mount capture; remount via `key` when caller defaults change. */
export function useMountCapturedSchemaFormDefaults<TFieldValues extends FieldValues>(
  fields: FormItem[],
  defaultValues?: DefaultValues<TFieldValues>,
): DefaultValues<TFieldValues> {
  const [formDefaults] = React.useState(() => mergeSchemaFormDefaultValues(fields, defaultValues))
  return formDefaults
}

export function useSchemaFormResolver<TFieldValues extends FieldValues>(
  schema: ZodType<TFieldValues>,
  fields: FormItem[],
) {
  return React.useMemo(() => makeResolver<TFieldValues>(schema, fields), [schema, fields])
}

export function useSchemaFormValidateSilently(schema: ZodType<FieldValues>, fields: FormItem[]) {
  return React.useMemo(() => createValidateSilently(schema, fields), [schema, fields])
}

/**
 * Submit handlers read a stale `formState` snapshot unless the shell render subscribes to
 * `isDirty` (same pattern as RHF docs for external submit buttons).
 */
export function touchSchemaFormDirtySnapshot<TFieldValues extends FieldValues>(
  form: SchemaFormUseFormReturn<TFieldValues>,
): void {
  void form.formState.isDirty
}
