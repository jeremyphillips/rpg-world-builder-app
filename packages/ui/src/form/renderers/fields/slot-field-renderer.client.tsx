'use client'

import * as React from 'react'

import {
  FormSectionContext,
  useFormSectionContext,
  type FormSectionContextValue,
} from '../../context/form-section.context'
import { useFieldRowParticipation } from '../../../components/ui/field-row-anatomy.context'
import { FormFieldChromeShell } from '../../context/form-field-chrome-shell.client'
import {
  hasActiveFieldChrome,
  resolveFieldChromeProps,
} from '../../../components/ui/field-chrome.variants'
import { resolveFormDensity } from '../../form-density'
import type { SlotConfig, SlotRenderContext } from '../../field-config'
import {
  isContentSlotConfig,
  isControlSlotConfig,
  isEffectSlotConfig,
  isGroupSlotConfig,
  isLegacySlotConfig,
} from '../../field-config/slot-config.lib'
import {
  useVisibilityValues,
  FieldSeparatorWrapper,
} from '../../containers/form-conditional.client'
import { buildSlotSectionChildContext } from '../../containers/form-section-child-context.lib'
import { SlotIssueContext } from '../../context/slot-issue.context'
import { buildSlotFieldBody, wrapSlotFieldBody } from './slot-field-renderer.lib'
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

function renderLegacySlotField({
  config,
  namePrefix,
  path,
  idPrefix,
}: {
  config: SlotConfig
  namePrefix?: string
  path: string
  idPrefix: string
}) {
  const sectionContext = useFormSectionContext()
  const inAnatomyRow = useFieldRowParticipation()
  const { rhythm, size } = resolveFormDensity(sectionContext.density)
  const { chrome: resolvedChrome } = resolveFieldChromeProps(config, sectionContext)
  const slotCtx: SlotRenderContext = { idPrefix, namePrefix, path }
  const content = (config as import('../../field-config').LegacySlotConfig).render(slotCtx)

  if (inAnatomyRow) {
    if (content == null) return null
    const body = hasActiveFieldChrome(resolvedChrome) ? (
      <FormFieldChromeShell chrome={resolvedChrome} size={size}>
        {content}
      </FormFieldChromeShell>
    ) : (
      content
    )
    return (
      <FieldSeparatorWrapper separator={config.separator}>
        <div className="contents">{body}</div>
      </FieldSeparatorWrapper>
    )
  }

  const body = buildSlotFieldBody(config, content, rhythm, size)
  if (body == null) return null

  return (
    <FieldSeparatorWrapper separator={config.separator}>
      {wrapSlotFieldBody(body, config, size, resolvedChrome)}
    </FieldSeparatorWrapper>
  )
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

  if (isLegacySlotConfig(config)) {
    return renderLegacySlotField({ config, namePrefix, path: slotPath, idPrefix })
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
