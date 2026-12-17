'use client'

import { useContext, useEffect, useMemo, useRef } from 'react'
import { useController, type UseControllerReturn } from 'react-hook-form'

import { InlineSentenceField } from '../../../../components/field/inline-sentence-field/inline-sentence-field.client'
import { buildFieldShellProps } from '../../field-shell-props.lib'
import { assertAllowedJoinedPairComposition } from '../../../../components/field/joined-pair-field/joined-pair-field.lib'
import {
  coerceInlineSentenceSelectValue,
  filterVisibleInlineSentenceSegments,
  inlineSentenceJoinedPairSegmentKey,
  inlineSentenceSegmentVisibilityDeps,
  inlineSentenceUniqueBoundNames,
  isInlineSentenceBoundSegment,
  isInlineSentenceJoinedPairSegment,
  MAX_INLINE_SENTENCE_BOUND_CONTROLLERS,
  resolveInlineSentenceSelectChange,
} from '../../../../components/field/inline-sentence-field/inline-sentence-field.lib'
import type {
  InlineSentenceBelowChips,
  InlineSentenceBoundChips,
  InlineSentenceBoundControl,
  InlineSentenceBoundJoinedPair,
  InlineSentenceBoundJoinedPairSelect,
  InlineSentenceBoundNumber,
  InlineSentenceBoundSelect,
  InlineSentenceJoinedPairSegment,
  InlineSentenceSegment,
  InlineSentenceSelectSegment,
} from '../../../../components/field/inline-sentence-field/inline-sentence-field.types'
import { useLateBaselineRegistrations } from '../../../session/form-session-baseline.client'
import { useFieldRowParticipation } from '../../../../components/field/anatomy/field-row-anatomy.context'
import {
  ArrayItemPresentationContext,
  resolvePresentedFieldValidation,
} from '../../../context/array-item-presentation.context'
import { resolveFirstFieldErrorMessage } from '../../../errors/resolve-field-error-message'
import { useFormValidationPresentation } from '../../../hooks/use-form-validation-presentation.client'
import { resolveRowAwareFieldHintPresentation } from '../../../config/resolve-row-field-hint.lib'
import { resolveFieldPlaceholder } from '../../../config/field-placeholder.lib'
import { useDependsOnValues } from '../../../config/form-depends-on.client'
import type { InlineSentenceFieldConfig } from '../../../field-config'
import {
  collectFieldDynamicDependsOn,
  flattenSelectFieldOptions,
  resolveInlineSentenceSelectSegmentOptions,
} from '../../../field-config'
import { useSchemaFieldSizing } from '../../../context/form-section.context'

export interface InlineSentenceFieldRendererProps {
  config: InlineSentenceFieldConfig
  id: string
  namePrefix?: string
  error?: string
}

function resolveFullName(namePrefix: string | undefined, name: string): string {
  return namePrefix ? `${namePrefix}.${name}` : name
}

function resolveInlineSentenceBoundAuthoredDefault(
  boundName: string,
  segments: readonly InlineSentenceSegment[],
  below?: InlineSentenceBelowChips,
): unknown {
  for (const segment of segments) {
    if (isInlineSentenceBoundSegment(segment) && segment.name === boundName) {
      if (segment.kind === 'number') return segment.defaultValue
      return segment.defaultValue ?? ''
    }
    if (isInlineSentenceJoinedPairSegment(segment)) {
      const { start, end } = segment
      if (start.name === boundName) {
        if (start.kind === 'number') return start.defaultValue
        return start.defaultValue ?? ''
      }
      if (end.kind === 'select' && end.name === boundName) {
        return end.defaultValue ?? ''
      }
    }
  }
  if (below?.name === boundName) {
    return below.defaultValue ?? []
  }
  return undefined
}

function useInlineSentenceLateBaselineRegistration(
  segments: readonly InlineSentenceSegment[],
  below: InlineSentenceBelowChips | undefined,
  namePrefix: string | undefined,
  uniqueBoundNames: readonly string[],
): void {
  const entries = useMemo(
    () =>
      uniqueBoundNames.flatMap((name) => {
        const defaultValue = resolveInlineSentenceBoundAuthoredDefault(name, segments, below)
        if (defaultValue === undefined) return []
        return [{ path: resolveFullName(namePrefix, name), defaultValue }]
      }),
    [below, namePrefix, segments, uniqueBoundNames],
  )

  useLateBaselineRegistrations(entries)
}

type InlineSentenceController = UseControllerReturn<Record<string, unknown>>
type ResolvedInlineSentenceSelectOptions = ReturnType<typeof flattenSelectFieldOptions>

function resolveInlineSentenceSelectFallback(
  segment: InlineSentenceSelectSegment,
  resolvedOptions: ResolvedInlineSentenceSelectOptions,
): ReturnType<typeof coerceInlineSentenceSelectValue> {
  return (
    segment.defaultValue ?? resolvedOptions[0]?.value ?? coerceInlineSentenceSelectValue(undefined)
  )
}

function shouldApplyInlineSentenceSelectFallback(
  currentValue: ReturnType<typeof coerceInlineSentenceSelectValue>,
  validValues: ReadonlySet<string>,
  fallbackValue: ReturnType<typeof coerceInlineSentenceSelectValue>,
  fieldValue: unknown,
): boolean {
  if (currentValue !== undefined && validValues.has(currentValue)) return false
  if (fallbackValue === undefined) return false
  return fieldValue !== fallbackValue
}

function syncResolvedInlineSentenceSelectValue(
  segment: InlineSentenceSelectSegment,
  configName: string,
  controllerByName: ReadonlyMap<string, InlineSentenceController>,
  resolvedSelectOptionsBySegment: ReadonlyMap<string, ResolvedInlineSentenceSelectOptions>,
): void {
  if (segment.name !== configName) return

  const controller = controllerByName.get(segment.name)
  const resolvedOptions = resolvedSelectOptionsBySegment.get(segment.name)
  if (!controller || !resolvedOptions || resolvedOptions.length === 0) return

  const currentValue = coerceInlineSentenceSelectValue(controller.field.value)
  const validValues = new Set(resolvedOptions.map((option) => option.value))
  const fallbackValue = resolveInlineSentenceSelectFallback(segment, resolvedOptions)

  if (
    !shouldApplyInlineSentenceSelectFallback(
      currentValue,
      validValues,
      fallbackValue,
      controller.field.value,
    )
  ) {
    return
  }

  controller.field.onChange(fallbackValue)
}

function syncResolvedInlineSentenceSelectValues(
  visibleSegments: InlineSentenceFieldConfig['segments'],
  configName: string,
  controllerByName: ReadonlyMap<string, InlineSentenceController>,
  resolvedSelectOptionsBySegment: ReadonlyMap<string, ResolvedInlineSentenceSelectOptions>,
): void {
  for (const segment of visibleSegments) {
    if (segment.kind !== 'select') continue
    syncResolvedInlineSentenceSelectValue(
      segment,
      configName,
      controllerByName,
      resolvedSelectOptionsBySegment,
    )
  }
}

function useInlineSentenceControllers(uniqueBoundNames: readonly string[], namePrefix?: string) {
  const resolve = (index: number) =>
    resolveFullName(namePrefix, uniqueBoundNames[index] ?? `__inlineSentenceUnused${index}`)

  const controller0 = useController({
    name: resolve(0),
    disabled: uniqueBoundNames.length < 1,
  })
  const controller1 = useController({
    name: resolve(1),
    disabled: uniqueBoundNames.length < 2,
  })
  const controller2 = useController({
    name: resolve(2),
    disabled: uniqueBoundNames.length < 3,
  })
  const controller3 = useController({
    name: resolve(3),
    disabled: uniqueBoundNames.length < 4,
  })
  const controller4 = useController({
    name: resolve(4),
    disabled: uniqueBoundNames.length < 5,
  })
  const controller5 = useController({
    name: resolve(5),
    disabled: uniqueBoundNames.length < 6,
  })
  const controller6 = useController({
    name: resolve(6),
    disabled: uniqueBoundNames.length < 7,
  })
  const controller7 = useController({
    name: resolve(7),
    disabled: uniqueBoundNames.length < 8,
  })

  return useMemo(
    () => [
      controller0,
      controller1,
      controller2,
      controller3,
      controller4,
      controller5,
      controller6,
      controller7,
    ],
    [
      controller0,
      controller1,
      controller2,
      controller3,
      controller4,
      controller5,
      controller6,
      controller7,
    ],
  )
}

function buildInlineSentenceJoinedPairSelectControl(options: {
  occupant:
    | Extract<InlineSentenceJoinedPairSegment['start'], { kind: 'select' }>
    | Extract<InlineSentenceJoinedPairSegment['end'], { kind: 'select' }>
  position: 'start' | 'end'
  id: string
  controllerByName: ReadonlyMap<string, InlineSentenceController>
  hasError?: boolean
}): InlineSentenceBoundJoinedPairSelect {
  const { occupant, position, id, controllerByName, hasError } = options
  if (!occupant.name) {
    throw new Error('Inline sentence joined-pair select occupants require a bound name.')
  }
  const boundName = occupant.name
  const controller = controllerByName.get(boundName)
  const field = controller?.field

  return {
    kind: 'select',
    id,
    name: boundName,
    position,
    value:
      field?.value === undefined || field?.value === null || field?.value === ''
        ? undefined
        : (field.value as string | number),
    options: [...occupant.options],
    digits: occupant.digits,
    sizingLabel: occupant.sizingLabel,
    sizingLabels: occupant.sizingLabels,
    placeholder: occupant.placeholder,
    ariaLabel: occupant.ariaLabel,
    allowCustom: occupant.allowCustom,
    clearable: occupant.clearable,
    customMin: occupant.customMin,
    customMax: occupant.customMax,
    hasError,
    onChange: field?.onChange,
    onBlur: field?.onBlur,
  }
}

function buildInlineSentenceJoinedPairControl(options: {
  segment: InlineSentenceJoinedPairSegment
  segmentIndex: number
  configName: string
  id: string
  controllerByName: ReadonlyMap<string, InlineSentenceController>
  boundValidations: ReadonlyMap<string, ReturnType<typeof resolvePresentedFieldValidation>>
}): InlineSentenceBoundJoinedPair {
  const { segment, segmentIndex, configName, id, controllerByName, boundValidations } = options
  assertAllowedJoinedPairComposition({ start: segment.start, end: segment.end })

  const segmentKey = inlineSentenceJoinedPairSegmentKey(configName, segmentIndex)
  const startHasError = boundValidations.get(segment.start.name)?.invalid
  const endHasError =
    segment.end.kind === 'select' && segment.end.name
      ? boundValidations.get(segment.end.name)?.invalid
      : false
  const hasError = Boolean(startHasError || endHasError)
  const startId = `${id}-${segment.start.name.replaceAll('.', '-')}`
  const endId =
    segment.end.kind === 'select' && segment.end.name
      ? `${id}-${segment.end.name.replaceAll('.', '-')}`
      : `${id}-label`

  const start =
    segment.start.kind === 'number'
      ? (() => {
          const controller = controllerByName.get(segment.start.name)
          const field = controller?.field
          const numberStart: InlineSentenceBoundNumber = {
            kind: 'number',
            id: startId,
            name: segment.start.name,
            value: typeof field?.value === 'number' ? field.value : undefined,
            min: segment.start.min,
            max: segment.start.max,
            digits: segment.start.digits,
            ariaLabel: segment.start.ariaLabel,
            hasError: startHasError,
            onChange: field?.onChange,
            onBlur: field?.onBlur,
          }
          return numberStart
        })()
      : buildInlineSentenceJoinedPairSelectControl({
          occupant: segment.start,
          position: 'start',
          id: startId,
          controllerByName,
          hasError: startHasError,
        })

  const end =
    segment.end.kind === 'label'
      ? {
          kind: 'label' as const,
          text: segment.end.text,
          ariaLabel: segment.end.ariaLabel,
        }
      : buildInlineSentenceJoinedPairSelectControl({
          occupant: segment.end,
          position: 'end',
          id: endId,
          controllerByName,
          hasError: endHasError,
        })

  return {
    kind: 'joinedPair',
    segmentKey,
    ariaLabel: segment.ariaLabel,
    start,
    end,
    hasError,
  }
}

/** RHF adapter for `InlineSentenceField` — one controller per distinct bound segment. */
export function InlineSentenceFieldRenderer({
  config,
  id,
  namePrefix,
}: InlineSentenceFieldRendererProps) {
  const inAnatomyRow = useFieldRowParticipation()
  const { presentationSize, controlSize } = useSchemaFieldSizing(config.controlSizeOverride)
  const segmentVisibilityDeps = useMemo(
    () => inlineSentenceSegmentVisibilityDeps(config.segments),
    [config.segments],
  )
  const segmentVisibilityValues = useDependsOnValues(segmentVisibilityDeps, namePrefix)
  const dynamicValues = useDependsOnValues(collectFieldDynamicDependsOn(config), namePrefix)
  const visibleSegments = useMemo(
    () => filterVisibleInlineSentenceSegments(config.segments, segmentVisibilityValues),
    [config.segments, segmentVisibilityValues],
  )

  const uniqueBoundNames = useMemo(
    () => inlineSentenceUniqueBoundNames(config.segments, config.below),
    [config.below, config.segments],
  )

  useInlineSentenceLateBaselineRegistration(
    config.segments,
    config.below,
    namePrefix,
    uniqueBoundNames,
  )

  const controllers = useInlineSentenceControllers(uniqueBoundNames, namePrefix)
  const controllerByName = useMemo(() => {
    const map = new Map<string, (typeof controllers)[number]>()
    for (const [index, name] of uniqueBoundNames.entries()) {
      if (index >= MAX_INLINE_SENTENCE_BOUND_CONTROLLERS) break
      map.set(name, controllers[index]!)
    }
    return map
  }, [controllers, uniqueBoundNames])

  const presentation = useFormValidationPresentation()
  const { suppressFieldErrorText, rowSummaryId } = useContext(ArrayItemPresentationContext)

  const boundValidations = useMemo(() => {
    const validations = new Map<string, ReturnType<typeof resolvePresentedFieldValidation>>()

    for (const name of uniqueBoundNames) {
      const fullPath = resolveFullName(namePrefix, name)

      validations.set(
        name,
        resolvePresentedFieldValidation(
          undefined,
          fullPath,
          presentation,
          suppressFieldErrorText,
          rowSummaryId,
        ),
      )
    }

    return validations
  }, [namePrefix, presentation, rowSummaryId, suppressFieldErrorText, uniqueBoundNames])

  const combinedError = resolveFirstFieldErrorMessage(
    ...uniqueBoundNames.map((name) => boundValidations.get(name)?.error),
  )

  const resolvedSelectOptionsBySegment = useMemo(() => {
    const map = new Map<string, ReturnType<typeof flattenSelectFieldOptions>>()
    for (const segment of visibleSegments) {
      if (segment.kind !== 'select') continue
      const resolved = flattenSelectFieldOptions(
        resolveInlineSentenceSelectSegmentOptions(
          config,
          segment.name,
          dynamicValues,
          segment.options,
        ),
      )
      map.set(segment.name, resolved)
    }
    return map
  }, [config, dynamicValues, visibleSegments])

  const isMountRef = useRef(true)

  useEffect(() => {
    if (!config.optionsResolve) return

    const hasSelectableOption = visibleSegments.some(
      (segment) =>
        segment.kind === 'select' &&
        (resolvedSelectOptionsBySegment.get(segment.name)?.length ?? 0) > 0,
    )
    if (!hasSelectableOption) return

    syncResolvedInlineSentenceSelectValues(
      visibleSegments,
      config.name,
      controllerByName,
      resolvedSelectOptionsBySegment,
    )

    if (isMountRef.current) {
      isMountRef.current = false
    }
  }, [
    config.name,
    config.optionsResolve,
    controllerByName,
    resolvedSelectOptionsBySegment,
    visibleSegments,
  ])

  const controls = useMemo(() => {
    const result: InlineSentenceBoundControl[] = []

    visibleSegments.forEach((segment, segmentIndex) => {
      if (isInlineSentenceJoinedPairSegment(segment)) {
        result.push(
          buildInlineSentenceJoinedPairControl({
            segment,
            segmentIndex,
            configName: config.name,
            id,
            controllerByName,
            boundValidations,
          }),
        )
        return
      }

      if (!isInlineSentenceBoundSegment(segment)) return

      const controller = controllerByName.get(segment.name)
      if (!controller) return

      const { field } = controller
      const controlId = `${id}-${segment.name.replaceAll('.', '-')}`

      if (segment.kind === 'number') {
        const numberControl: InlineSentenceBoundNumber = {
          kind: 'number',
          id: controlId,
          name: segment.name,
          value: typeof field.value === 'number' ? field.value : undefined,
          min: segment.min,
          max: segment.max,
          digits: segment.digits,
          ariaLabel: segment.ariaLabel,
          hasError: boundValidations.get(segment.name)?.invalid,
          onChange: field.onChange,
          onBlur: field.onBlur,
        }
        result.push(numberControl)
        return
      }

      const selectSegment = segment as InlineSentenceSelectSegment
      const selectLabel = selectSegment.ariaLabel ?? config.label
      const resolvedFromMap = resolvedSelectOptionsBySegment.get(segment.name)
      const resolvedOptions =
        resolvedFromMap !== undefined ? resolvedFromMap : selectSegment.options
      const selectControl: InlineSentenceBoundSelect = {
        kind: 'select',
        id: controlId,
        name: segment.name,
        value: coerceInlineSentenceSelectValue(field.value),
        options: resolvedOptions,
        digits: selectSegment.digits,
        sizingLabel: selectSegment.sizingLabel,
        sizingLabels: selectSegment.sizingLabels,
        width: selectSegment.width,
        placeholder: resolveFieldPlaceholder(
          { label: selectLabel, category: 'choice', digits: selectSegment.digits },
          selectSegment.placeholder,
        ),
        ariaLabel: selectLabel,
        hasError: boundValidations.get(segment.name)?.invalid,
        onChange: (next) =>
          field.onChange(resolveInlineSentenceSelectChange(next, resolvedOptions)),
        onBlur: field.onBlur,
      }
      result.push(selectControl)
    })

    return result
  }, [
    boundValidations,
    config.label,
    config.name,
    controllerByName,
    controllers,
    id,
    resolvedSelectOptionsBySegment,
    visibleSegments,
  ])

  const belowControl = useMemo((): InlineSentenceBoundChips | undefined => {
    if (!config.below) return undefined

    const controller = controllerByName.get(config.below.name)
    if (!controller) return undefined

    const { field } = controller
    const chipsValue = Array.isArray(field.value) ? field.value.map(String) : []

    return {
      kind: 'chips',
      id: `${id}-${config.below.name.replaceAll('.', '-')}`,
      name: config.below.name,
      value: chipsValue,
      options: config.below.options,
      multiple: config.below.multiple,
      max: config.below.max,
      chipSize: config.below.chipSize ?? config.chipSize,
      onChange: field.onChange,
      onBlur: field.onBlur,
    }
  }, [config.below, config.chipSize, controllerByName, id])

  const hintPresentation = resolveRowAwareFieldHintPresentation(config, {}, inAnatomyRow)

  return (
    <InlineSentenceField
      {...buildFieldShellProps(
        {
          config,
          id,
          hint: hintPresentation.text,
          hintPosition: hintPresentation.position,
          presentationSize,
          controlSize,
        },
        { error: combinedError },
        { sizes: 'none', label: 'visible' },
      )}
      fieldName={config.name}
      segments={visibleSegments}
      controls={controls}
      below={config.below}
      belowControl={belowControl}
      size={presentationSize}
      controlSize={controlSize}
      labelVisibility={config.labelVisibility}
      chipSize={config.chipSize}
    />
  )
}
