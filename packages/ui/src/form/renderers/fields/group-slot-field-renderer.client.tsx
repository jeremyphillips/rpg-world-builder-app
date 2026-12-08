'use client'

import * as React from 'react'

import { FieldGroup } from '../../../components/ui/field-group.client'
import { useFieldRowParticipation } from '../../../components/ui/field-row-anatomy.context'
import {
  hasActiveFieldChrome,
  resolveFieldChromeProps,
} from '../../../components/ui/field-chrome.variants'
import type { FieldSize } from '../../../components/ui/field.client'
import { fieldWidthVariants } from '../../../components/ui/field-control.variants'
import { FormFieldChromeShell } from '../../context/form-field-chrome-shell.client'
import { FieldSeparatorWrapper } from '../../containers/form-conditional.client'
import { NestedFormItems } from '../../containers/form-item-node.client'
import { useFormSectionContext } from '../../context/form-section.context'
import type { GroupSlotConfig, RowFieldItem, SlotRenderContext } from '../../field-config'
import { normalizeFieldHint } from '../../field-config'
import { resolveFormDensity } from '../../form-density'
import { resolveSlotHeading } from '../../resolve-container-heading.lib'
import { AnatomyFieldRowCluster } from '../../presentation/anatomy-field-row-cluster.client'
import { buildSlotSectionChildContext } from '../../containers/form-section-child-context.lib'
import { FormSectionContext } from '../../context/form-section.context'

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
  const { size } = resolveFormDensity(parentContext.density)
  const { chrome: resolvedChrome } = resolveFieldChromeProps(config, parentContext)
  const slotCtx: SlotRenderContext = { idPrefix, namePrefix, path }
  const items = resolveGroupItems(config, slotCtx)
  const heading = resolveSlotHeading(config)
  const childContext = React.useMemo(
    () => buildSlotSectionChildContext(parentContext, depth),
    [parentContext, depth],
  )

  const rowCluster =
    inAnatomyRow && items.every((item) => 'type' in item) ? (
      <AnatomyFieldRowCluster
        idPrefix={idPrefix}
        namePrefix={namePrefix}
        fields={items as RowFieldItem[]}
      />
    ) : null

  const body = rowCluster ?? (
    <FormSectionContext.Provider value={childContext}>
      <NestedFormItems
        items={items}
        idPrefix={idPrefix}
        namePrefix={namePrefix}
        depth={depth + 1}
      />
    </FormSectionContext.Provider>
  )

  const groupHint = heading ? normalizeFieldHint(heading.hint).text : undefined
  const namedBody = heading ? (
    <FieldGroup legend={heading.label} hint={groupHint} size={size}>
      {body}
    </FieldGroup>
  ) : (
    body
  )

  const chromed = hasActiveFieldChrome(resolvedChrome ?? config.chrome) ? (
    <FormFieldChromeShell chrome={resolvedChrome ?? config.chrome!} size={size as FieldSize}>
      {namedBody}
    </FormFieldChromeShell>
  ) : (
    namedBody
  )

  return (
    <FieldSeparatorWrapper separator={config.separator}>
      {withSlotWidth(chromed, config.width)}
    </FieldSeparatorWrapper>
  )
}
