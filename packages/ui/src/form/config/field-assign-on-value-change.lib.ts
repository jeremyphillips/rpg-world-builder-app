import type { UseFormGetValues, UseFormSetValue } from 'react-hook-form'

import type { FieldAssignOnValueChange } from '../field-config'

export function resolveAssignOnValueChangeSiblingPath(
  namePrefix: string | undefined,
  siblingName: string,
): string {
  return namePrefix ? `${namePrefix}.${siblingName}` : siblingName
}

export function shouldAssignOnValueChange(
  config: FieldAssignOnValueChange,
  nextValue: unknown,
  siblingValue: unknown,
): boolean {
  if (nextValue !== config.whenValue) return false
  if (config.skipWhenSiblingIsBoolean && typeof siblingValue === 'boolean') return false
  return true
}

export function applyFieldAssignOnValueChange(
  assign: FieldAssignOnValueChange | undefined,
  args: {
    namePrefix?: string
    getValues: UseFormGetValues<Record<string, unknown>>
    setValue: UseFormSetValue<Record<string, unknown>>
    unregister?: (name: string, options?: { keepDefaultValue?: boolean }) => void
    nextValue: unknown
    siblingBeforeChange: unknown
  },
): void {
  if (!assign) return
  for (const rule of assign.clearSiblingNamesWhen ?? []) {
    if (args.nextValue !== rule.whenValue) continue
    for (const siblingName of rule.names) {
      const path = resolveAssignOnValueChangeSiblingPath(args.namePrefix, siblingName)
      args.unregister?.(path, { keepDefaultValue: false })
      args.setValue(path, undefined, { shouldDirty: true, shouldValidate: true, shouldTouch: true })
    }
  }
  const siblingPath = resolveAssignOnValueChangeSiblingPath(args.namePrefix, assign.siblingName)
  if (shouldAssignOnValueChange(assign, args.nextValue, args.siblingBeforeChange)) {
    args.setValue(siblingPath, assign.assignValue, { shouldDirty: false, shouldValidate: false })
  }
}
