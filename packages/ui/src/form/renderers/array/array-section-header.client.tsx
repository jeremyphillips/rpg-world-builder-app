'use client'

import type { ReactNode } from 'react'

import type { FieldSizeToken } from '../../../components/field/anatomy/field-sizing.variants'
import type {
  FieldRhythm,
  FormHeadingScale,
} from '../../../components/field/anatomy/field.variants'
import type { ArrayAddActionLayout, FieldHintConfig } from '../../field-config'
import type { ArrayLabelMode } from '../../config/array/resolve-array-heading.lib'
import {
  FieldsetLegendHeaderComposition,
  FieldsetLegendPresentationHeader,
} from '../../presentation/fieldset-legend-header-composition.client'
import { ArrayIssueLink, arraySectionIssueLinkVisible } from './item/issues/array-item-issue.client'

export interface ArraySectionHeaderProps {
  labelMode: ArrayLabelMode
  /** Gates visible chrome bands and fieldset anatomy stack — SSOT: resolveArrayShowSectionHeader. */
  showSectionHeader: boolean
  sectionLabel: string
  hint?: string | FieldHintConfig
  /** Id for the hint sibling. The fieldset `aria-describedby` targets this node. */
  hintId?: string
  legendFieldSize: FieldSizeToken
  legendRhythm: FieldRhythm
  headingScale?: FormHeadingScale
  addActionLayout: ArrayAddActionLayout
  required?: boolean
  arrayIssueCount: number
  invalidRowCount: number
  hasContainerIssue?: boolean
  onFocusFirstArrayIssue: () => void
  addControl?: ReactNode
}

function resolveVisibleHeaderChrome(props: ArraySectionHeaderProps): {
  legendLabelChrome: ReactNode
  inlineAction: ReactNode | undefined
} {
  const inlineAction = props.addActionLayout === 'inline' ? props.addControl : undefined
  const legendLabelChrome = arraySectionIssueLinkVisible({
    issueCount: props.arrayIssueCount,
    invalidRowCount: props.invalidRowCount,
    hasContainerIssue: props.hasContainerIssue,
  }) ? (
    <ArrayIssueLink
      issueCount={props.arrayIssueCount}
      invalidRowCount={props.invalidRowCount}
      hasContainerIssue={props.hasContainerIssue}
      sectionLabel={props.sectionLabel}
      onPress={props.onFocusFirstArrayIssue}
    />
  ) : undefined
  return { legendLabelChrome, inlineAction }
}

/** Array fieldset section header — legend name, hint description, and renderer chrome. */
export function ArraySectionHeader(props: ArraySectionHeaderProps) {
  const {
    labelMode,
    showSectionHeader,
    sectionLabel,
    hint,
    hintId,
    legendFieldSize,
    legendRhythm,
    headingScale = 'field',
    required,
  } = props
  const { legendLabelChrome, inlineAction } = resolveVisibleHeaderChrome(props)

  const sharedHeaderProps = {
    label: sectionLabel,
    hint,
    hintId,
    headingScale,
    rhythm: legendRhythm,
    size: legendFieldSize,
    action: inlineAction,
    legendLabelChrome,
    required,
  }

  if (labelMode === 'anonymous') {
    if (!showSectionHeader) return null
    return (
      <FieldsetLegendPresentationHeader
        {...sharedHeaderProps}
        showVisibleLabel={false}
        headingClassName="ui-field-group__heading"
      />
    )
  }

  if (labelMode === 'srOnly') {
    return (
      <>
        <legend className="sr-only">{sectionLabel}</legend>
        {showSectionHeader ? (
          <FieldsetLegendPresentationHeader
            {...sharedHeaderProps}
            omitLabel
            headingClassName="ui-field-group__heading"
          />
        ) : null}
      </>
    )
  }

  return (
    <FieldsetLegendHeaderComposition
      {...sharedHeaderProps}
      inFlowLegend
      headingClassName="ui-field-group__heading"
    />
  )
}
