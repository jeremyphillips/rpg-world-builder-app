'use client'

import { isValidElement, type ReactElement, type ReactNode } from 'react'

import type { FieldSize } from '../../../components/ui/field.client'
import { fieldPresentationSizeProps } from '../../../components/ui/field-presentation.lib'
import { fieldLabelVariants } from '../../../components/ui/field.variants'
import { OptionalDisclosureAction } from '../../../components/ui/optional-disclosure-action.client'
import { splitOptionalDisclosureSummary } from '../../../components/ui/optional-disclosure-inherited.lib'
import { OptionalDisclosureInheritedLine } from '../../../components/ui/optional-disclosure-inherited-line.client'
import { OptionalDisclosureSourcePreview } from '../../../components/ui/optional-disclosure-source-preview.client'
import { FormHeadingRow } from '../../presentation/form-heading-row'
import type { FieldPresenceRegionNodes } from './field-presence.types'
import type { FieldPresenceState } from './use-field-presence-state.client'

function summaryNode(id: string, summary: string | undefined, size: FieldSize): ReactNode {
  if (!summary) return null
  return (
    <OptionalDisclosureInheritedLine
      id={id}
      size={size}
      {...splitOptionalDisclosureSummary(summary)}
    />
  )
}

export type FieldPresenceHeadingLabelProps = {
  nameCluster: ReactNode
  actions?: ReactNode
  hint?: ReactNode
  size: FieldSize
}

/** Presence heading row — below-control hints render in the message region via {@link FieldLayout}. */
export function FieldPresenceHeadingLabel({
  nameCluster,
  actions,
  hint,
  size,
}: FieldPresenceHeadingLabelProps) {
  return (
    <FormHeadingRow
      headingScale="field"
      nameCluster={
        <span {...fieldPresentationSizeProps(size)} className={fieldLabelVariants()}>
          {nameCluster}
        </span>
      }
      actions={actions}
      hint={hint}
    />
  )
}

export function isFieldPresenceHeadingLabel(
  node: ReactNode,
): node is ReactElement<FieldPresenceHeadingLabelProps> {
  return isValidElement(node) && node.type === FieldPresenceHeadingLabel
}

function headerRow(label: ReactNode, action: ReactNode, size: FieldSize): ReactNode {
  return <FieldPresenceHeadingLabel size={size} nameCluster={label} actions={action} />
}

/**
 * Heading and control nodes for one field shell.
 * Does not render `FieldLayout` or `Field.Root`.
 */
export function buildFieldPresenceRegions(input: {
  label: ReactNode
  control: ReactNode
  presence: FieldPresenceState
  controlId: string
  presentationSize?: FieldSize
  actionSize?: FieldSize
}): FieldPresenceRegionNodes {
  const { label, control, presence, controlId } = input
  const presentationSize = input.presentationSize ?? 'md'
  const actionSize = input.actionSize ?? presentationSize

  if (!presence.active || !presence.chrome) {
    return { label, control, bareControl: false }
  }

  const chrome = presence.chrome
  const summaryText = presence.open ? chrome.summary : (chrome.disabledReason ?? chrome.summary)
  const summary = summaryNode(`${controlId}-summary`, summaryText, presentationSize)
  const addAction = chrome.intent === 'override' ? 'edit' : 'add'

  if (!presence.open) {
    const addButton = (
      <OptionalDisclosureAction
        action={addAction}
        placement={chrome.labeled ? 'inlineWithLabel' : 'standalone'}
        fieldSize={actionSize}
        className={chrome.labeled ? undefined : 'w-fit justify-start'}
        aria-label={chrome.addAccessibleName}
        aria-controls={controlId}
        aria-expanded={false}
        disabled={chrome.addDisabled || undefined}
        onClick={presence.requestOpen}
      >
        {chrome.addLabel}
      </OptionalDisclosureAction>
    )
    const collapsedControl =
      summary && !chrome.labeled ? (
        <div className="flex min-w-0 flex-col gap-1">
          {addButton}
          {summary}
        </div>
      ) : (
        addButton
      )

    if (chrome.labeled) {
      return {
        label: headerRow(
          label,
          chrome.addDisabled && !summary ? null : addButton,
          presentationSize,
        ),
        control: summary ?? null,
        bareControl: true,
      }
    }

    return {
      label: null,
      control: collapsedControl,
      bareControl: true,
    }
  }

  const removeButton = (
    <OptionalDisclosureAction
      action="clear"
      placement="inlineWithLabel"
      fieldSize={actionSize}
      aria-label={chrome.removeAccessibleName}
      onClick={presence.requestClose}
    >
      {chrome.removeLabel}
    </OptionalDisclosureAction>
  )

  return {
    label: headerRow(label, removeButton, presentationSize),
    control,
    bareControl: false,
    sourcePreview: chrome.sourcePreview ? (
      <OptionalDisclosureSourcePreview
        id={`${controlId}-source-preview`}
        preview={chrome.sourcePreview}
        size={presentationSize}
      />
    ) : undefined,
    summary: chrome.labeled && summary ? summary : undefined,
  }
}
