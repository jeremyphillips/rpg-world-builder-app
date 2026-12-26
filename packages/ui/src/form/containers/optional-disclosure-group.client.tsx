'use client'

import { type ReactNode } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { FieldGroup } from '../../components/field/groups/field-group.client'
import { OptionalDisclosureAction } from '../../components/field/anatomy/optional-disclosure-action.client'
import type { GroupConfig } from '../field-config'
import {
  resolveOptionalDisclosureActions,
  resolveOptionalDisclosureSubject,
} from '../config/optional-disclosure-actions.lib'
import { useOptionalDisclosureGroupLegendChrome } from './optional-disclosure-group.lib'
import { OptionalDisclosureSourcePreview } from '../../components/field/anatomy/optional-disclosure-source-preview.client'
import type { OptionalDisclosureSourcePreviewContent } from '../../components/field/anatomy/optional-disclosure-source-preview.client'
import { splitOptionalDisclosureSummary } from '../../components/field/anatomy/optional-disclosure-inherited.lib'
import { OptionalDisclosureInheritedLine } from '../../components/field/anatomy/optional-disclosure-inherited-line.client'
import {
  fieldAnatomyStackVariants,
  fieldStackRhythmVariants,
} from '../../components/field/anatomy/field.variants'
import { FieldErrorText } from '../../components/field/anatomy/field.client'
import { cn } from '../../lib/utils'
import { useGroupFieldPresenceCommands } from '../renderers/presence/use-group-field-presence-commands.client'
import { useGroupFieldPresenceChrome } from '../renderers/presence/use-group-field-presence-chrome.client'
import { useFieldPresentationSize, useFormSectionRhythm } from '../context/form-section.context'

/** Group optional disclosure — writes flow through `useGroupFieldPresenceCommands` only. */

type OptionalDisclosureGroupProps = {
  item: GroupConfig
  idPrefix: string
  namePrefix?: string
  children: ReactNode
}

/**
 * Source preview sits in field anatomy with the editor; editor siblings keep section rhythm.
 * Omit the wrapper when no preview — ordinary group body layout is unchanged.
 */
function OptionalDisclosureOpenGroupBody({
  controlId,
  sourcePreview,
  children,
}: {
  controlId: string
  sourcePreview?: OptionalDisclosureSourcePreviewContent
  children: ReactNode
}) {
  const groupSize = useFieldPresentationSize()
  const groupRhythm = useFormSectionRhythm()

  if (!sourcePreview) return children

  return (
    <div className={fieldAnatomyStackVariants({ size: groupSize })}>
      <OptionalDisclosureSourcePreview
        id={`${controlId}-source-preview`}
        preview={sourcePreview}
        size={groupSize}
      />
      <div className={cn(fieldStackRhythmVariants({ rhythm: groupRhythm }), 'min-w-0')}>
        {children}
      </div>
    </div>
  )
}

/** Optional object group. Opening seeds through `FieldPresenceCommands` when configured. */
export function OptionalDisclosureGroup({
  item,
  idPrefix,
  namePrefix,
  children,
}: OptionalDisclosureGroupProps) {
  const disclosure = item.optionalDisclosure
  const objectName = item.name
  if (!disclosure || !objectName) return children

  return (
    <OptionalDisclosureGroupBody
      item={item}
      disclosure={disclosure}
      objectName={objectName}
      idPrefix={idPrefix}
      namePrefix={namePrefix}
    >
      {children}
    </OptionalDisclosureGroupBody>
  )
}

function OptionalDisclosureGroupBody({
  item,
  disclosure,
  objectName,
  idPrefix,
  namePrefix,
  children,
}: {
  item: GroupConfig
  disclosure: NonNullable<GroupConfig['optionalDisclosure']>
  objectName: string
  idPrefix: string
  namePrefix?: string
  children: ReactNode
}) {
  const { fieldLabel, heading, legendSize, groupSize, hint } =
    useOptionalDisclosureGroupLegendChrome(item, namePrefix)
  const fullName = namePrefix ? `${namePrefix}.${objectName}` : objectName
  const { getValues } = useFormContext()
  const watched = useWatch({ name: fullName })
  const formValues = useWatch()
  const formRecord = (formValues ?? getValues()) as Record<string, unknown>

  const commands = useGroupFieldPresenceCommands({
    disclosure,
    fullName,
    namePrefix,
    formRecord,
    watched,
  })

  const presence = useGroupFieldPresenceChrome({
    item,
    disclosure,
    fullName,
    namePrefix,
    formRecord,
    watched,
    commands,
  })

  const controlId = `${idPrefix}-${fullName.replaceAll('.', '-')}`

  const actions = resolveOptionalDisclosureActions({
    intent: disclosure.intent,
    subject: resolveOptionalDisclosureSubject(fieldLabel, disclosure),
    labeled: disclosure.labeled,
    addLabel: disclosure.addLabel,
    removeLabel: disclosure.removeLabel,
  })

  const labeled = disclosure.labeled === true
  const showAdd = !disclosure.addDisabled || Boolean(presence.summaryText)

  const addButton = showAdd ? (
    <OptionalDisclosureAction
      action={actions.collapsedAction}
      placement={labeled ? 'inlineWithLabel' : 'standalone'}
      fieldSize={groupSize}
      width={labeled ? undefined : 'fit'}
      aria-label={actions.collapsedAccessibleName}
      aria-controls={controlId}
      aria-expanded={false}
      disabled={disclosure.addDisabled || undefined}
      onClick={() => presence.handleCollapsedOpenChange(true)}
    >
      {actions.collapsedLabel}
    </OptionalDisclosureAction>
  ) : null

  const summaryNode = presence.summaryText ? (
    <OptionalDisclosureInheritedLine
      id={`${controlId}-summary`}
      size={groupSize}
      {...splitOptionalDisclosureSummary(presence.summaryText)}
    />
  ) : null

  const collapsedValidationNode = presence.collapsedValidationMessage ? (
    <FieldErrorText id={`${controlId}-validation`} size={groupSize}>
      {presence.collapsedValidationMessage}
    </FieldErrorText>
  ) : null

  const legendAction = presence.open ? (
    <OptionalDisclosureAction
      action={actions.openAction}
      placement="inlineWithLabel"
      fieldSize={groupSize}
      aria-label={actions.openAccessibleName}
      onClick={presence.attemptRemove}
    >
      {actions.openLabel}
    </OptionalDisclosureAction>
  ) : labeled ? (
    addButton
  ) : undefined

  const collapsedRegion = presence.open ? null : labeled ? (
    <>
      {summaryNode}
      {collapsedValidationNode}
    </>
  ) : summaryNode || collapsedValidationNode ? (
    <div className="flex min-w-0 flex-col gap-1">
      {addButton}
      {summaryNode}
      {collapsedValidationNode}
    </div>
  ) : (
    addButton
  )

  if (!presence.open && !labeled && collapsedRegion == null) {
    return <>{presence.confirmDialog}</>
  }

  const showLegend = presence.open || labeled

  return (
    <>
      <FieldGroup
        id={controlId}
        legend={showLegend ? fieldLabel : undefined}
        legendSrOnly={heading?.labelVisibility === 'srOnly'}
        legendAccessory={heading?.accessory}
        legendSize={legendSize}
        headingScale={item.headingScale}
        hint={hint}
        legendAction={legendAction}
      >
        {presence.open ? (
          <OptionalDisclosureOpenGroupBody
            controlId={controlId}
            sourcePreview={presence.sourcePreview}
          >
            {children}
          </OptionalDisclosureOpenGroupBody>
        ) : (
          collapsedRegion
        )}
      </FieldGroup>
      {presence.confirmDialog}
    </>
  )
}
