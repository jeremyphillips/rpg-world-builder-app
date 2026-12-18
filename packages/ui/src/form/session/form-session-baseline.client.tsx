'use client'

import * as React from 'react'
import {
  useFormContext,
  useFormState,
  useWatch,
  type Control,
  type DefaultValues,
  type FieldValues,
  type UseFormReturn,
} from 'react-hook-form'

import type { FormItem } from '../field-config'
import { mergeDefaultsIntoCurrentValues } from '../chrome/form-value-sync-driver.lib'
import { cloneFormBaselineValue } from './form-baseline-clone.lib'
import {
  isFormDocumentDiverged,
  readFormValuePath,
  writeFormValuePath,
} from './form-document-divergence.lib'
import { areFormValuesEqual } from './form-values-equal.lib'

const RESET_WRAPPED = Symbol('rpgFormSessionBaselineResetWrapped')

type FormSessionBaselineRecord = {
  baseline: unknown
  generation: number
  items?: FormItem[]
  listeners: Set<() => void>
  absorbedLatePaths: Set<string>
  form?: UseFormReturn<FieldValues>
  resyncAfterSettleCallbacks?: Set<() => void>
  resyncAfterSettleScheduled?: boolean
}

const formSessionBaselineRegistry = new WeakMap<Control<FieldValues>, FormSessionBaselineRecord>()

export type FormSessionBaselineContextValue = {
  control: Control<FieldValues>
  baseline: unknown
  generation: number
  items?: FormItem[]
  establishLateBaseline: (path: string, defaultValue: unknown) => boolean
}

export const FormSessionBaselineContext =
  React.createContext<FormSessionBaselineContextValue | null>(null)

function notifyBaselineListeners(record: FormSessionBaselineRecord): void {
  for (const listener of record.listeners) {
    listener()
  }
}

function nextBaselineGeneration(record: FormSessionBaselineRecord): void {
  record.generation += 1
  record.absorbedLatePaths.clear()
}

function subscribeFormSessionBaseline(
  control: Control<FieldValues>,
  listener: () => void,
): () => void {
  const record = formSessionBaselineRegistry.get(control)
  if (!record) return () => undefined
  record.listeners.add(listener)
  return () => {
    record.listeners.delete(listener)
  }
}

function getFormSessionBaselineGeneration(control: Control<FieldValues>): number {
  return formSessionBaselineRegistry.get(control)?.generation ?? 0
}

function resolveResetValues<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  values: Parameters<UseFormReturn<TFieldValues>['reset']>[0],
): TFieldValues | undefined {
  if (typeof values === 'function') {
    return values(form.getValues()) as TFieldValues
  }
  return values as TFieldValues | undefined
}

function createEstablishLateBaseline(
  control: Control<FieldValues>,
): (path: string, defaultValue: unknown) => boolean {
  return (path, defaultValue) => {
    if (defaultValue === undefined) return false
    const record = formSessionBaselineRegistry.get(control)
    const form = record?.form
    if (!record || !form) return false
    if (record.absorbedLatePaths.has(path)) return false
    if (readFormValuePath(record.baseline, path) !== undefined) return false
    if (form.getFieldState(path).isTouched) return false
    const liveValue = form.getValues(path)
    if (liveValue !== undefined && !areFormValuesEqual(liveValue, defaultValue)) {
      return false
    }

    record.absorbedLatePaths.add(path)
    record.baseline = writeFormValuePath(
      record.baseline,
      path,
      cloneFormBaselineValue(defaultValue),
    )
    form.resetField(path, { defaultValue: cloneFormBaselineValue(defaultValue) as never })
    notifyBaselineListeners(record)
    return true
  }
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
    const resolvedValues = resolveResetValues(form, values)
    originalReset(values, options)
    if (record && !options?.keepDefaultValues) {
      const nextBaseline =
        resolvedValues !== undefined
          ? cloneFormBaselineValue(resolvedValues)
          : cloneFormBaselineValue(
              mergeDefaultsIntoCurrentValues(
                form.getValues() as Record<string, unknown>,
                form.formState.defaultValues,
              ),
            )
      record.baseline = nextBaseline
      nextBaselineGeneration(record)
      notifyBaselineListeners(record)
      scheduleFormSessionBaselineResyncAfterSettle(form)
    }
  }) as typeof form.reset

  controlWithFlag[RESET_WRAPPED] = true
}

export function registerFormSessionBaseline<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  initialBaseline: DefaultValues<TFieldValues>,
  items?: FormItem[],
): FormSessionBaselineRecord {
  const control = form.control as Control<FieldValues>
  const existing = formSessionBaselineRegistry.get(control)
  const record: FormSessionBaselineRecord = existing ?? {
    baseline: cloneFormBaselineValue(initialBaseline),
    generation: 0,
    items,
    listeners: new Set(),
    absorbedLatePaths: new Set(),
  }
  if (!existing) {
    record.baseline = cloneFormBaselineValue(initialBaseline)
    record.items = items
  }
  record.form = form as UseFormReturn<FieldValues>
  formSessionBaselineRegistry.set(control, record)
  installFormSessionResetWrapper(form)
  return record
}

function useFormSessionBaselineGeneration(control: Control<FieldValues>): number {
  return React.useSyncExternalStore(
    (listener) => subscribeFormSessionBaseline(control, listener),
    () => getFormSessionBaselineGeneration(control),
    () => 0,
  )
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
    if (record) {
      record.form = form as UseFormReturn<FieldValues>
      if (record.items !== items) {
        record.items = items
      }
    }
  }, [form, items])

  const control = form.control as Control<FieldValues>
  const generation = useFormSessionBaselineGeneration(control)
  const baseline = getFormSessionBaseline(control)?.baseline

  const establishLateBaseline = React.useCallback(
    (path: string, defaultValue: unknown) =>
      createEstablishLateBaseline(control)(path, defaultValue),
    [control],
  )

  const { submitCount } = useFormState({ control: form.control })
  void submitCount

  return React.useMemo(
    () => ({
      control,
      baseline,
      generation,
      items,
      establishLateBaseline,
    }),
    [baseline, control, establishLateBaseline, generation, items],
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
    establishLateBaseline: createEstablishLateBaseline(control),
  }
}

export function useFormSessionBaseline(): FormSessionBaselineContextValue {
  const session = React.useContext(FormSessionBaselineContext)
  if (!session) {
    throw new Error('useFormSessionBaseline requires a schema form session baseline provider.')
  }
  return session
}

export type LateBaselineRegistration = { path: string; defaultValue: unknown }

export function useLateBaselineRegistrations(entries: readonly LateBaselineRegistration[]): void {
  const session = React.useContext(FormSessionBaselineContext)
  const establishLateBaseline = session?.establishLateBaseline
  const generation = session?.generation
  React.useEffect(() => {
    if (!establishLateBaseline) return
    for (const entry of entries) {
      if (entry.defaultValue === undefined) continue
      establishLateBaseline(entry.path, entry.defaultValue)
    }
  }, [entries, establishLateBaseline, generation])
}

export function useLateBaselineRegistration(path: string, defaultValue: unknown): void {
  const session = React.useContext(FormSessionBaselineContext)
  const establishLateBaseline = session?.establishLateBaseline
  const generation = session?.generation
  React.useEffect(() => {
    if (!establishLateBaseline || defaultValue === undefined) return
    establishLateBaseline(path, defaultValue)
  }, [defaultValue, establishLateBaseline, generation, path])
}

function resolveFormBodyUnsavedBaseline(input: {
  explicitBaseline?: unknown
  sessionBaseline?: unknown
  registryBaseline?: unknown
  formDefaultValues?: unknown
}): unknown {
  if (input.explicitBaseline !== undefined) return input.explicitBaseline
  if (input.registryBaseline !== undefined) return input.registryBaseline
  if (input.sessionBaseline !== undefined) return input.sessionBaseline
  return input.formDefaultValues
}

export function useFormBodyUnsaved<TFieldValues extends FieldValues = FieldValues>(options?: {
  control?: Control<TFieldValues>
  baseline?: unknown
  items?: FormItem[]
}): boolean {
  const contextSession = React.useContext(FormSessionBaselineContext)
  const formMethods = useFormContext<TFieldValues>()
  const control = (options?.control ?? contextSession?.control ?? formMethods?.control) as
    | Control<FieldValues>
    | undefined
  const watchedValues = useWatch(control ? { control } : ({ disabled: true as const } as const))
  const session = useOptionalFormSessionBaseline(control)
  const items = options?.items ?? session?.items
  const baselineGeneration = React.useSyncExternalStore(
    (onStoreChange) =>
      control ? subscribeFormSessionBaseline(control, onStoreChange) : () => undefined,
    () => (control ? getFormSessionBaselineGeneration(control) : 0),
    () => 0,
  )
  void baselineGeneration
  const formState = useFormState(control ? { control } : { disabled: true })

  if (!control) return false

  const registryBaseline = getFormSessionBaseline(control)?.baseline
  const effectiveBaseline = resolveFormBodyUnsavedBaseline({
    explicitBaseline: options?.baseline,
    registryBaseline,
    sessionBaseline: session?.baseline,
    formDefaultValues: formState.defaultValues,
  })

  if (effectiveBaseline === undefined) return false
  const current = formMethods
    ? mergeDefaultsIntoCurrentValues(
        formMethods.getValues() as Record<string, unknown>,
        formState.defaultValues,
        formState.dirtyFields as Record<string, unknown>,
      )
    : ((watchedValues ?? {}) as Record<string, unknown>)
  void watchedValues
  return isFormDocumentDiverged(effectiveBaseline, current, items)
}

/** Re-aligns registry baseline to live + mount defaults after fields settle (discard microtask). */
export function resyncFormSessionBaselineFromLive<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
): void {
  const record = getFormSessionBaseline(form.control as Control<FieldValues>)
  if (!record) return
  record.baseline = cloneFormBaselineValue(
    mergeDefaultsIntoCurrentValues(
      form.getValues() as Record<string, unknown>,
      form.formState.defaultValues,
    ),
  )
  nextBaselineGeneration(record)
  notifyBaselineListeners(record)
}

/**
 * Defers baseline resync until after value-sync generation settle and paint (TabbedForm discard).
 * Coalesces multiple callers per control into one settle pass.
 */
export function scheduleFormSessionBaselineResyncAfterSettle<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  afterSettle?: () => void,
): void {
  const record = getFormSessionBaseline(form.control as Control<FieldValues>)
  if (!record) {
    afterSettle?.()
    return
  }
  if (afterSettle) {
    record.resyncAfterSettleCallbacks ??= new Set()
    record.resyncAfterSettleCallbacks.add(afterSettle)
  }
  if (record.resyncAfterSettleScheduled) {
    return
  }
  record.resyncAfterSettleScheduled = true

  const finish = () => {
    record.resyncAfterSettleScheduled = false
    resyncFormSessionBaselineFromLive(form)
    const callbacks = record.resyncAfterSettleCallbacks
    if (callbacks && callbacks.size > 0) {
      record.resyncAfterSettleCallbacks = new Set()
      for (const callback of callbacks) {
        callback()
      }
    }
  }

  queueMicrotask(() => {
    queueMicrotask(() => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(finish)
      } else {
        finish()
      }
    })
  })
}

export function isFormInstanceDiverged<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  options?: { baseline?: unknown; items?: FormItem[] },
): boolean {
  const session = getFormSessionBaseline(form.control as Control<FieldValues>)
  const baseline =
    options?.baseline !== undefined
      ? options.baseline
      : (session?.baseline ?? form.formState.defaultValues)
  const items = options?.items ?? session?.items
  const current = mergeDefaultsIntoCurrentValues(
    form.getValues() as Record<string, unknown>,
    form.formState.defaultValues,
  )
  return isFormDocumentDiverged(baseline, current, items)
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
