'use client'

import * as React from 'react'

import {
  FormSectionContext,
  type FormSectionContextValue,
} from '../../context/form-section.context'
import type { SlotConfig } from '../../field-config'
import {
  isContentSlotConfig,
  isControlSlotConfig,
  isEffectSlotConfig,
  isGroupSlotConfig,
} from '../../field-config/slot-config.lib'
import { useVisibilityValues } from '../../containers/form-conditional.client'
import { buildSlotSectionChildContext } from '../../containers/form-section-child-context.lib'
import { SlotIssueContext } from '../../context/slot-issue.context'
import { ControlSlotFieldRenderer } from './control-slot-field-renderer.client'
import { GroupSlotFieldRenderer } from './group-slot-field-renderer.client'
import {
  ContentSlotFieldRenderer,
  EffectSlotFieldRenderer,
} from './content-effect-slot-field-renderer.client'

export interface SlotFieldRendererProps {
  config: SlotConfig
  idPrefix: string
  namePrefix?: string
  path?: string
  depth: number
}

/** Renders custom form UI supplied by the field config inside `FormProvider`. */
export function SlotFieldRenderer({
  config,
  idPrefix,
  namePrefix,
  path,
  depth,
}: SlotFieldRendererProps) {
  const slotPath = path ?? namePrefix ?? config.name

  if (isControlSlotConfig(config)) {
    return (
      <ControlSlotFieldRenderer
        config={config}
        idPrefix={idPrefix}
        namePrefix={namePrefix}
        path={slotPath}
      />
    )
  }

  if (isGroupSlotConfig(config)) {
    return (
      <GroupSlotFieldRenderer
        config={config}
        idPrefix={idPrefix}
        namePrefix={namePrefix}
        path={slotPath}
        depth={depth}
      />
    )
  }

  if (isContentSlotConfig(config)) {
    return (
      <ContentSlotFieldRenderer
        config={config}
        idPrefix={idPrefix}
        namePrefix={namePrefix}
        path={slotPath}
      />
    )
  }

  if (isEffectSlotConfig(config)) {
    return (
      <EffectSlotFieldRenderer
        config={config}
        idPrefix={idPrefix}
        namePrefix={namePrefix}
        path={slotPath}
      />
    )
  }

  return null
}

interface SlotFormItemSectionProps {
  item: SlotConfig
  parentContext: FormSectionContextValue
  depth: number
  idPrefix: string
  namePrefix?: string
}

function SlotFormItemSectionInner({
  item,
  parentContext,
  depth,
  idPrefix,
  namePrefix,
}: SlotFormItemSectionProps) {
  const slotChildContext = React.useMemo(
    () => buildSlotSectionChildContext(parentContext, depth),
    [parentContext, depth],
  )
  const slotPath = namePrefix ? `${namePrefix}.${item.name}` : item.name
  const slotIssueContext = React.useMemo(
    () => ({ slotPath, issuePaths: item.issuePaths }),
    [item.issuePaths, slotPath],
  )

  return (
    <SlotIssueContext.Provider value={slotIssueContext}>
      <FormSectionContext.Provider value={slotChildContext}>
        <SlotFieldRenderer
          config={item}
          idPrefix={idPrefix}
          namePrefix={namePrefix}
          path={slotPath}
          depth={depth}
        />
      </FormSectionContext.Provider>
    </SlotIssueContext.Provider>
  )
}

/** Hides a slot when its `visibility` predicate is false. */
export function ConditionalSlotFormItemSection(props: SlotFormItemSectionProps) {
  const values = useVisibilityValues(props.item.visibility!, props.namePrefix)
  if (!props.item.visibility!.visibleWhen(values)) return null
  return <SlotFormItemSectionInner {...props} />
}

export function SlotFormItemSection({
  item,
  parentContext,
  depth,
  idPrefix,
  namePrefix,
}: SlotFormItemSectionProps) {
  if (item.visibility) {
    return (
      <ConditionalSlotFormItemSection
        item={item}
        parentContext={parentContext}
        depth={depth}
        idPrefix={idPrefix}
        namePrefix={namePrefix}
      />
    )
  }

  return (
    <SlotFormItemSectionInner
      item={item}
      parentContext={parentContext}
      depth={depth}
      idPrefix={idPrefix}
      namePrefix={namePrefix}
    />
  )
}
