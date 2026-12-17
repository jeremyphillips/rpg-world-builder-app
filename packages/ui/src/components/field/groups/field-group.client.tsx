'use client'

import type { ReactNode } from 'react'
import * as React from 'react'
import type { Control, FieldValues } from 'react-hook-form'

import type { FieldChrome } from '../anatomy/field-chrome.variants'
import type { FieldGroupChrome } from './field-group-chrome.variants'
import { resolveFieldGroupChromeClassNames } from './field-group-chrome.variants'
import { resolveFieldGroupCollapseKey } from './field-group-collapse.lib'
import type { FieldGroupDisclosure } from './field-group-disclosure.types'
import { isDialogDisclosure, isInlineDisclosure } from './field-group-disclosure.types'
import { FieldGroupDialogRoute } from './field-group-dialog-route.client'
import { FieldGroupSummaryRoute } from './field-group-summary-route.client'
import { StandardFieldGroupBody } from './field-group-standard-body.client'
import type { FieldGroupLegendSize, FormHeadingScale } from '../anatomy/field.variants'
import type { FormDensity } from '../../../form/form-density'
import {
  FormSectionContext,
  buildFormSectionChildContext,
  useFormSectionContext,
  useFormSectionRhythm,
  useFieldPresentationSize,
} from '../../../form/context/form-section.context'

export type { FieldGroupLegendSize, FormHeadingScale }

export interface FieldGroupProps {
  /** Group heading rendered as the fieldset legend. Omit for layout-only wrappers. */
  legend?: string
  /** Keep the legend as the group name without showing it. */
  legendSrOnly?: boolean
  /** Non-interactive status beside the legend label (badges, static text). */
  legendAccessory?: ReactNode
  /** Trailing header action aligned to the legend row end (compact inline controls). */
  legendAction?: ReactNode
  /** Legend type scale — use `subsection` for nested named groups. */
  legendSize?: FieldGroupLegendSize
  /**
   * When `'field'`, legend and hint use the field label and hint type scale
   * for `size`. Replaces structural legend type. Spacing uses field anatomy stack on
   * the fieldset; structural legend→body margins stay on `legendSize` only.
   */
  headingScale?: FormHeadingScale
  /**
   * Standalone paired presentation override — rhythm and label scale resolve together.
   * Schema-driven groups read the nearest `FormSectionProvider` instead.
   */
  density?: FormDensity
  hint?: string
  className?: string
  /** Optional DOM id on the fieldset — for in-page scroll anchors. */
  id?: string
  /** Visual treatment for the legend + field stack — variants are mutually exclusive. */
  chrome?: FieldGroupChrome
  /** Resolved field-container chrome for inline disclosure expanded panels. */
  fieldChrome?: FieldChrome
  /** Open/collapse and summary behavior for the group container. */
  disclosure?: FieldGroupDisclosure
  /**
   * Scopes persisted collapsible state to a stable form instance.
   * When omitted, collapse state is session-only.
   */
  uiStateKey?: string
  /**
   * Stable key for collapsible persistence — defaults to `id` or a slug of `legend`.
   */
  collapseKey?: string
  /** Required for `disclosure.variant: 'inline' | 'dialog'`. */
  formControl?: Control<FieldValues>
  /** Prefix for resolving `summaryDependsOn` paths inside array/nested scopes. */
  namePrefix?: string
  children: React.ReactNode
}

function FieldGroupMounted({
  legend,
  legendSrOnly = false,
  legendAccessory,
  legendAction,
  legendSize = 'section',
  headingScale,
  hint,
  className,
  id,
  chrome,
  fieldChrome,
  disclosure,
  uiStateKey,
  collapseKey,
  formControl,
  namePrefix,
  children,
}: Omit<FieldGroupProps, 'density'>) {
  const fieldSize = useFieldPresentationSize()
  const rhythm = useFormSectionRhythm()
  const chromeClasses = resolveFieldGroupChromeClassNames(chrome, { rhythm })
  const resolvedCollapseKey = resolveFieldGroupCollapseKey({
    disclosure,
    collapseKey,
    id,
    legend,
  })

  if (disclosure && isDialogDisclosure(disclosure)) {
    return (
      <FieldGroupDialogRoute
        id={id}
        legend={legend}
        rhythm={rhythm}
        presentationSize={fieldSize}
        className={className}
        collapseKey={resolvedCollapseKey}
        disclosure={disclosure}
        formControl={formControl}
        namePrefix={namePrefix}
      >
        {children}
      </FieldGroupDialogRoute>
    )
  }

  if (disclosure && isInlineDisclosure(disclosure)) {
    return (
      <FieldGroupSummaryRoute
        id={id}
        legend={legend}
        rhythm={rhythm}
        presentationSize={fieldSize}
        className={className}
        uiStateKey={uiStateKey}
        collapseKey={resolvedCollapseKey}
        chromeClasses={chromeClasses}
        fieldChrome={fieldChrome}
        disclosure={disclosure}
        formControl={formControl}
        namePrefix={namePrefix}
      >
        {children}
      </FieldGroupSummaryRoute>
    )
  }

  return (
    <StandardFieldGroupBody
      id={id}
      legend={legend}
      legendSrOnly={legendSrOnly}
      hint={hint}
      legendAccessory={legendAccessory}
      legendAction={legendAction}
      legendSize={legendSize}
      headingScale={headingScale}
      fieldSize={fieldSize}
      rhythm={rhythm}
      className={className}
      uiStateKey={uiStateKey}
      collapseKey={resolvedCollapseKey}
      chromeClasses={chromeClasses}
      disclosure={disclosure}
    >
      {children}
    </StandardFieldGroupBody>
  )
}

/**
 * Semantic grouping for related fields: a `<fieldset>` with a `<legend>`, which
 * screen readers announce as the group name for the controls inside.
 */
export function FieldGroup({ density, ...props }: FieldGroupProps) {
  const parentContext = useFormSectionContext()
  const densityOverrideContext = React.useMemo(
    () =>
      density === undefined
        ? undefined
        : buildFormSectionChildContext(parentContext, parentContext.depth, { density }),
    [parentContext, density],
  )

  if (densityOverrideContext) {
    return (
      <FormSectionContext.Provider value={densityOverrideContext}>
        <FieldGroupMounted {...props} />
      </FormSectionContext.Provider>
    )
  }

  return <FieldGroupMounted {...props} />
}
