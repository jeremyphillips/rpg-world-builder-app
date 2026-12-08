import { resolveArrayItemChrome } from '../config/array/array-item-config.lib'
import {
  buildFormSectionChildContext,
  type FormSectionContextValue,
} from '../context/form-section.context'
import type { ArrayConfig } from '../field-config'
import { resolveNamedGroupDepthAfterEntering } from '../form-heading.lib'
import { hasNamedArrayHeading } from '../config/array/resolve-array-heading.lib'
import { resolveArraySectionDensities } from '../config/array/resolve-array-section-densities.lib'

export type ArraySectionContexts = {
  presentation: FormSectionContextValue
  body: FormSectionContextValue
}

export function buildArraySectionContexts(
  parent: FormSectionContextValue,
  depth: number,
  config: ArrayConfig,
  options?: { sectionChromeActive?: boolean },
): ArraySectionContexts {
  const chrome = resolveArrayItemChrome(config)
  const hasNamedHeading = hasNamedArrayHeading(config)
  const childNamedGroupDepth = resolveNamedGroupDepthAfterEntering(
    hasNamedHeading,
    parent.namedGroupDepth,
  )
  const { presentationDensity, bodyLayoutDensity, defaultControlSize } =
    resolveArraySectionDensities(config, parent)
  const shared = {
    arrayItemSurface: chrome.surface ?? parent.arrayItemSurface,
    arrayItemTone: chrome.tone ?? parent.arrayItemTone,
    namedGroupDepth: childNamedGroupDepth,
    fieldChromeCascade: config.fieldChrome ?? parent.fieldChromeCascade,
    fieldChromeSuppressed: options?.sectionChromeActive || parent.fieldChromeSuppressed || true,
  }
  const presentation = buildFormSectionChildContext(parent, depth, {
    ...shared,
    density: presentationDensity,
  })
  const body = buildFormSectionChildContext(parent, depth, {
    ...shared,
    density: bodyLayoutDensity,
    defaultControlSize,
  })
  return { presentation, body }
}

/** @deprecated Use {@link buildArraySectionContexts} — body context only for nested array sections. */
export function buildArraySectionChildContext(
  parent: FormSectionContextValue,
  depth: number,
  config: ArrayConfig,
  options?: { sectionChromeActive?: boolean },
): FormSectionContextValue {
  return buildArraySectionContexts(parent, depth, config, options).body
}

export function buildSlotSectionChildContext(
  parent: FormSectionContextValue,
  depth: number,
): FormSectionContextValue {
  return buildFormSectionChildContext(parent, depth, {
    // Slots bring their own layout; opt into `chrome` explicitly when a shell is needed.
    fieldChromeSuppressed: true,
  })
}
