import { useMemo } from 'react'

import type { GroupConfig } from '../field-config'

/**
 * Group optional disclosure path/clear helpers. Phase 5 holdout inventory for slice 6F:
 * `packages/ui/docs/forms/optional-disclosure-group-inventory.md`.
 */
import { useDependsOnValues } from '../config/form-depends-on.client'
import { useFormSectionContext } from '../context/form-section.context'
import { resolveGroupHeadingTier, resolveGroupLegendSize } from '../form-heading.lib'
import { resolveGroupHeading } from '../resolve-container-heading.lib'
import {
  resolveGroupHeadingHintDependsOn,
  resolveGroupSectionDescription,
} from './form-group-section.lib'
import type { FieldGroupLegendSize } from '../../components/field/anatomy/field.variants'
import type { FieldSize } from '../../components/field/anatomy/field.client'
import type { FormHeading } from '../form-heading.lib'
import { getValueAtPath, resolveDependsOnWatchName } from '../config/form-depends-on.lib'
import { useFieldPresentationSize } from '../context/form-section.context'

function objectHasContent(value: unknown): boolean {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return false
  return Object.values(value as Record<string, unknown>).some((entry) => {
    if (entry == null || entry === '') return false
    if (typeof entry === 'object') return objectHasContent(entry)
    return true
  })
}

export function groupWatchedHasContent(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'string') return value.trim().length > 0
  return objectHasContent(value)
}

function groupWatchedIsPresent(value: unknown): boolean {
  return value != null && typeof value === 'object' && !Array.isArray(value)
}

function rootPathHasContent(
  values: Record<string, unknown>,
  path: string,
  namePrefix?: string,
): boolean {
  const resolved = resolveDependsOnWatchName(path, namePrefix)
  return groupWatchedHasContent(getValueAtPath(values, resolved))
}

export function optionalGroupPresent(
  values: Record<string, unknown>,
  disclosure: NonNullable<GroupConfig['optionalDisclosure']>,
  watched: unknown,
  namePrefix?: string,
): boolean {
  if (disclosure.watchPaths && disclosure.watchPaths.length > 0) {
    return disclosure.watchPaths.some((path) => {
      const resolved = resolveDependsOnWatchName(path, namePrefix)
      return groupWatchedIsPresent(getValueAtPath(values, resolved))
    })
  }
  return groupWatchedIsPresent(watched)
}

export function optionalGroupPopulated(
  values: Record<string, unknown>,
  disclosure: NonNullable<GroupConfig['optionalDisclosure']>,
  watched: unknown,
  namePrefix?: string,
): boolean {
  if (disclosure.watchPaths && disclosure.watchPaths.length > 0) {
    return disclosure.watchPaths.some((path) => rootPathHasContent(values, path, namePrefix))
  }
  return groupWatchedHasContent(watched)
}

export function resolveOptionalDisclosureClearPaths(
  disclosure: NonNullable<GroupConfig['optionalDisclosure']>,
  fullName: string,
): string[] {
  if (disclosure.clearPaths && disclosure.clearPaths.length > 0) {
    return [...disclosure.clearPaths]
  }
  if (disclosure.watchPaths && disclosure.watchPaths.length > 0) {
    return [...disclosure.watchPaths]
  }
  return [fullName]
}

export type OptionalDisclosureGroupLegendChrome = {
  fieldLabel: string
  heading: FormHeading | undefined
  legendSize: FieldGroupLegendSize
  groupSize: FieldSize
  hint: string | undefined
}

/** Legend chrome for open optional-disclosure groups — reads the group child provider. */
export function useOptionalDisclosureGroupLegendChrome(
  item: GroupConfig,
  namePrefix?: string,
): OptionalDisclosureGroupLegendChrome {
  const parentContext = useFormSectionContext()
  const heading = resolveGroupHeading(item)
  const fieldLabel = heading?.label ?? ''
  const structuralTier = resolveGroupHeadingTier(parentContext.namedGroupDepth)
  const legendSize = resolveGroupLegendSize(structuralTier)
  const groupSize = useFieldPresentationSize()
  const hintDependsOn = resolveGroupHeadingHintDependsOn(heading)
  const hintValues = useDependsOnValues(hintDependsOn, namePrefix)
  const hint = useMemo(
    () => resolveGroupSectionDescription(heading, hintValues),
    [heading, hintValues],
  )
  return { fieldLabel, heading, legendSize, groupSize, hint }
}
