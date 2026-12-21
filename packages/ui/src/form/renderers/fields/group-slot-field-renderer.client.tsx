'use client'

import * as React from 'react'

import { FieldGroup } from '../../../components/field/groups/field-group.client'
import { useFieldRowParticipation } from '../../../components/field/anatomy/field-row-anatomy.context'
import {
  hasActiveFieldChrome,
  resolveFieldChromeProps,
} from '../../../components/field/anatomy/field-chrome.variants'
import type { FieldSize } from '../../../components/field/anatomy/field.client'
import { fieldWidthVariants } from '../../../components/field/anatomy/field-control.variants'
import { disableFormItems } from '../../config/disable-form-items.lib'
import { FormFieldChromeShell } from '../../context/form-field-chrome-shell.client'
import { FieldSeparatorWrapper } from '../../containers/form-conditional.client'
import { NestedFormItems } from '../../containers/form-item-node.client'
import { useFieldPresentationSize, useFormSectionContext } from '../../context/form-section.context'
import type { GroupSlotConfig, RowFieldItem, SlotRenderContext } from '../../field-config'
import { normalizeFieldHint } from '../../field-config'
import { resolveSlotHeading } from '../../resolve-container-heading.lib'
import { AnatomyFieldRowCluster } from '../../presentation/anatomy-field-row-cluster.client'

export interface GroupSlotFieldRendererProps {
  config: GroupSlotConfig
  idPrefix: string
  namePrefix?: string
  path: string
  depth: number
}

function withSlotWidth(body: React.ReactNode, width: GroupSlotConfig['width']): React.ReactNode {
  if (!width) return body
  return <div className={fieldWidthVariants({ width })}>{body}</div>
}

function resolveGroupItems(config: GroupSlotConfig, ctx: SlotRenderContext) {
  return typeof config.items === 'function' ? config.items(ctx) : config.items
}

/** Group composition — nested `FormItem`s without a second fieldset wrapper in rows. */
export function GroupSlotFieldRenderer({
  config,
  idPrefix,
  namePrefix,
  path,
  depth,
}: GroupSlotFieldRendererProps) {
  const parentContext = useFormSectionContext()
  const inAnatomyRow = useFieldRowParticipation()
  const presentationSize = useFieldPresentationSize()
  const { chrome: resolvedChrome } = resolveFieldChromeProps(config, parentContext)
  const slotCtx: SlotRenderContext = { idPrefix, namePrefix, path }
  const groupItems = resolveGroupItems(config, slotCtx)
  const items = config.disabled ? disableFormItems(groupItems) : groupItems
  const heading = resolveSlotHeading(config)

  const rowCluster =
    inAnatomyRow && items.every((item) => 'type' in item) ? (
      <AnatomyFieldRowCluster
        idPrefix={idPrefix}
        namePrefix={namePrefix}
        fields={items as RowFieldItem[]}
      />
    ) : null

  const body = rowCluster ?? (
    <NestedFormItems items={items} idPrefix={idPrefix} namePrefix={namePrefix} depth={depth + 1} />
  )

  const groupHint = heading ? normalizeFieldHint(heading.hint).text : undefined
  const namedBody = heading ? (
    <FieldGroup legend={heading.label} hint={groupHint}>
      {body}
    </FieldGroup>
  ) : (
    body
  )

  const chromed = hasActiveFieldChrome(resolvedChrome ?? config.chrome) ? (
    <FormFieldChromeShell
      chrome={resolvedChrome ?? config.chrome!}
      size={presentationSize as FieldSize}
    >
      {namedBody}
    </FormFieldChromeShell>
  ) : (
    namedBody
  )

  if (rowCluster && chromed === rowCluster && !config.separator) {
    return rowCluster
  }

  return (
    <FieldSeparatorWrapper separator={config.separator}>
      {withSlotWidth(chromed, config.width)}
    </FieldSeparatorWrapper>
  )
}
