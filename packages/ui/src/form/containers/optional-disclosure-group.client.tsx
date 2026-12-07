'use client'

import { type ReactNode } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { FieldGroup } from '../../components/ui/field-group.client'
import {
  OptionalDisclosureAction,
  OptionalFieldDisclosure,
} from '../../components/ui/optional-field-disclosure.client'
import type { GroupConfig } from '../field-config'
import {
  optionalDisclosureShellProps,
  resolveOptionalDisclosureActions,
  resolveOptionalDisclosureSubject,
} from '../config/optional-disclosure-actions.lib'
import { useOptionalDisclosureGroupLegendChrome } from './optional-disclosure-group.lib'
import { OptionalDisclosureSourcePreview } from '../../components/ui/optional-disclosure-source-preview.client'
import type { OptionalDisclosureSourcePreviewContent } from '../../components/ui/optional-disclosure-source-preview.client'
import type { FieldSize } from '../../components/ui/field.client'
import {
  fieldAnatomyStackVariants,
  fieldStackRhythmVariants,
  type FieldRhythm,
} from '../../components/ui/field.variants'
import { cn } from '../../lib/utils'
import { useGroupFieldPresenceWritePort } from '../renderers/presence/group-field-presence-write-port.client'
import { useGroupFieldPresenceChrome } from '../renderers/presence/use-group-field-presence-chrome.client'

/**
 * Group optional disclosure presence chrome — binding writes flow through
 * `useGroupFieldPresenceWritePort` (slice 6F); no `setValue` / `unregister` here.
 */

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
  groupSize,
  groupRhythm,
  children,
}: {
  controlId: string
  sourcePreview?: OptionalDisclosureSourcePreviewContent
  groupSize: FieldSize
  groupRhythm: FieldRhythm
  children: ReactNode
}) {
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

/** Optional object group. Opening seeds through the group write port when configured. */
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
  const { fieldLabel, heading, legendSize, groupRhythm, groupSize, hint } =
    useOptionalDisclosureGroupLegendChrome(item, namePrefix)
  const fullName = namePrefix ? `${namePrefix}.${objectName}` : objectName
  const { getValues } = useFormContext()
  const watched = useWatch({ name: fullName })
  const formValues = useWatch()
  const formRecord = (formValues ?? getValues()) as Record<string, unknown>

  const writePort = useGroupFieldPresenceWritePort({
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
    writePort,
  })

  const controlId = `${idPrefix}-${fullName.replaceAll('.', '-')}`

  const actions = resolveOptionalDisclosureActions({
    intent: disclosure.intent,
    subject: resolveOptionalDisclosureSubject(fieldLabel, disclosure),
    labeled: disclosure.labeled,
    addLabel: disclosure.addLabel,
    removeLabel: disclosure.removeLabel,
  })

  if (presence.open) {
    return (
      <>
        <FieldGroup
          id={controlId}
          legend={fieldLabel}
          legendSrOnly={heading?.labelVisibility === 'srOnly'}
          legendAccessory={heading?.accessory}
          legendSize={legendSize}
          headingScale={item.headingScale}
          rhythm={groupRhythm}
          size={groupSize}
          hint={hint}
          legendAction={
            <OptionalDisclosureAction
              action={actions.openAction}
              placement="inlineWithLabel"
              fieldSize={groupSize}
              aria-label={actions.openAccessibleName}
              onClick={presence.attemptRemove}
            >
              {actions.openLabel}
            </OptionalDisclosureAction>
          }
        >
          <OptionalDisclosureOpenGroupBody
            controlId={controlId}
            sourcePreview={presence.sourcePreview}
            groupSize={groupSize}
            groupRhythm={groupRhythm}
          >
            {children}
          </OptionalDisclosureOpenGroupBody>
        </FieldGroup>
        {presence.confirmDialog}
      </>
    )
  }

  return (
    <>
      <OptionalFieldDisclosure
        controlId={controlId}
        fieldLabel={fieldLabel}
        {...optionalDisclosureShellProps(actions)}
        open={false}
        size={groupSize}
        labeled={disclosure.labeled}
        summary={presence.summaryText}
        addDisabled={disclosure.addDisabled}
        onOpenChange={presence.handleCollapsedOpenChange}
        onRemove={presence.attemptRemove}
      >
        {null}
      </OptionalFieldDisclosure>
      {presence.confirmDialog}
    </>
  )
}
