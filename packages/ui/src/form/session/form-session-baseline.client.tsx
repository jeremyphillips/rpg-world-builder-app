'use client'

import * as React from 'react'
import {
  useFormState,
  useWatch,
  type Control,
  type DefaultValues,
  type FieldValues,
  type UseFormReturn,
} from 'react-hook-form'

import type { FormItem } from '../field-config'
import { cloneFormBaselineValue } from './form-baseline-clone.lib'
import { isFormDocumentDiverged } from './form-document-divergence.lib'

const RESET_WRAPPED = Symbol('rpgFormSessionBaselineResetWrapped')

type FormSessionBaselineRecord = {
  baseline: unknown
  generation: number
  items?: FormItem[]
}

const formSessionBaselineRegistry = new WeakMap<Control<FieldValues>, FormSessionBaselineRecord>()

export type FormSessionBaselineContextValue = {
  control: Control<FieldValues>
  baseline: unknown
  generation: number
  items?: FormItem[]
}

export const FormSessionBaselineContext =
  React.createContext<FormSessionBaselineContextValue | null>(null)

function bumpGeneration(record: FormSessionBaselineRecord): FormSessionBaselineRecord {
  return { ...record, generation: record.generation + 1 }
}

export function getFormSessionBaseline<TFieldValues extends FieldValues>(
  control: Control<TFieldValues> | undefined,
): FormSessionBaselineRecord | undefined {
  if (!control) return undefined
  return formSessionBaselineRegistry.get(control as unknown as Control<FieldValues>)
}

function installFormSessionResetWrapper<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
): void {
  const control = form.control as Control<FieldValues>
  const controlWithFlag = control as Control<FieldValues> & { [RESET_WRAPPED]?: boolean }
  if (controlWithFlag[RESET_WRAPPED]) return

  const originalReset = form.reset.bind(form)
  form.reset = ((values, options) => {
    const record = formSessionBaselineRegistry.get(control)
    if (record) {
      if (values !== undefined) {
        formSessionBaselineRegistry.set(control, {
          ...record,
          baseline: cloneFormBaselineValue(values),
          generation: record.generation + 1,
        })
      } else {
        formSessionBaselineRegistry.set(control, bumpGeneration(record))
      }
    }
    originalReset(values, options)
  }) as typeof form.reset

  controlWithFlag[RESET_WRAPPED] = true
}

export function registerFormSessionBaseline<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  initialBaseline: DefaultValues<TFieldValues>,
  items?: FormItem[],
): FormSessionBaselineRecord {
  const control = form.control as Control<FieldValues>
  const record: FormSessionBaselineRecord = {
    baseline: cloneFormBaselineValue(initialBaseline),
    generation: 0,
    items,
  }
  formSessionBaselineRegistry.set(control, record)
  installFormSessionResetWrapper(form)
  return record
}

export function useSchemaFormBaseline<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  initialBaseline: DefaultValues<TFieldValues>,
  items?: FormItem[],
): FormSessionBaselineContextValue {
  const registeredRef = React.useRef(false)
  if (!registeredRef.current) {
    registerFormSessionBaseline(form, initialBaseline, items)
    registeredRef.current = true
  }

  React.useEffect(() => {
    const control = form.control as Control<FieldValues>
    const record = formSessionBaselineRegistry.get(control)
    if (record && record.items !== items) {
      formSessionBaselineRegistry.set(control, { ...record, items })
    }
  }, [form.control, items])

  const { submitCount } = useFormState({ control: form.control })
  void submitCount

  const record = getFormSessionBaseline(form.control as Control<FieldValues>)
  if (!record) {
    throw new Error('Form session baseline was not registered for this control.')
  }

  return React.useMemo(
    () => ({
      control: form.control as Control<FieldValues>,
      baseline: record.baseline,
      generation: record.generation,
      items,
    }),
    [form.control, items, record.baseline, record.generation],
  )
}

export function useStandaloneFormBaseline<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  initialBaseline: DefaultValues<TFieldValues>,
  items?: FormItem[],
): FormSessionBaselineContextValue {
  return useSchemaFormBaseline(form, initialBaseline, items)
}

export function useOptionalFormSessionBaseline(
  control?: Control<FieldValues>,
): FormSessionBaselineContextValue | null {
  const context = React.useContext(FormSessionBaselineContext)
  if (!control) return context
  if (context && context.control === control) return context
  const record = getFormSessionBaseline(control)
  if (!record) return context
  return {
    control,
    baseline: record.baseline,
    generation: record.generation,
    items: record.items,
  }
}

export function useFormSessionBaseline(): FormSessionBaselineContextValue {
  const session = React.useContext(FormSessionBaselineContext)
  if (!session) {
    throw new Error('useFormSessionBaseline requires a schema form session baseline provider.')
  }
  return session
}

function resolveFormBodyUnsavedBaseline(input: {
  session: FormSessionBaselineContextValue | null
  baseline?: unknown
  formDefaultValues?: unknown
}): unknown {
  if (input.baseline !== undefined) return input.baseline
  if (input.session) return input.session.baseline
  return input.formDefaultValues
}

export function useFormBodyUnsaved<TFieldValues extends FieldValues = FieldValues>(options?: {
  control?: Control<TFieldValues>
  baseline?: unknown
  items?: FormItem[]
}): boolean {
  const contextSession = React.useContext(FormSessionBaselineContext)
  const control = (options?.control ?? contextSession?.control) as Control<FieldValues> | undefined
  const watchOptions = control ? { control } : { disabled: true as const }
  const watchedValues = useWatch(watchOptions)
  const session = useOptionalFormSessionBaseline(control)
  const items = options?.items ?? session?.items
  const generation = session?.generation
  void useFormState(control ? { control } : { disabled: true })

  const baseline = resolveFormBodyUnsavedBaseline({
    session,
    baseline: options?.baseline,
    formDefaultValues: undefined,
  })

  return React.useMemo(() => {
    if (!control) return false
    const registryBaseline = getFormSessionBaseline(control)?.baseline
    const effectiveBaseline = registryBaseline ?? baseline
    if (effectiveBaseline === undefined) return false
    const current = watchedValues ?? {}
    return isFormDocumentDiverged(effectiveBaseline, current, items)
  }, [baseline, control, generation, items, watchedValues])
}

export function isFormInstanceDiverged<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  options?: { baseline?: unknown; items?: FormItem[] },
): boolean {
  const session = getFormSessionBaseline(form.control as Control<FieldValues>)
  const baseline = options?.baseline ?? session?.baseline ?? form.formState.defaultValues
  const items = options?.items ?? session?.items
  return isFormDocumentDiverged(baseline, form.getValues(), items)
}

export function FormSessionBaselineProvider({
  value,
  children,
}: {
  value: FormSessionBaselineContextValue
  children: React.ReactNode
}) {
  return (
    <FormSessionBaselineContext.Provider value={value}>
      {children}
    </FormSessionBaselineContext.Provider>
  )
}
