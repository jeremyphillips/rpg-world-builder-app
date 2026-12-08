'use client'

import * as React from 'react'

import { useFieldRowParticipation } from '../../../components/ui/field-row-anatomy.context'
import {
  hasActiveFieldChrome,
  resolveFieldChromeProps,
} from '../../../components/ui/field-chrome.variants'
import { fieldWidthVariants } from '../../../components/ui/field-control.variants'
import { FormFieldChromeShell } from '../../context/form-field-chrome-shell.client'
import { FieldSeparatorWrapper } from '../../containers/form-conditional.client'
import { useFormSectionContext } from '../../context/form-section.context'
import type { ContentSlotConfig, EffectSlotConfig, SlotRenderContext } from '../../field-config'
import { resolveFormDensity } from '../../form-density'

function withSlotWidth(
  body: React.ReactNode,
  width: ContentSlotConfig['width'] | EffectSlotConfig['width'],
): React.ReactNode {
  if (!width) return body
  return <div className={fieldWidthVariants({ width })}>{body}</div>
}

export function ContentSlotFieldRenderer({
  config,
  idPrefix,
  namePrefix,
  path,
}: {
  config: ContentSlotConfig
  idPrefix: string
  namePrefix?: string
  path: string
}) {
  const sectionContext = useFormSectionContext()
  const inAnatomyRow = useFieldRowParticipation()
  const { size } = resolveFormDensity(sectionContext.density)
  const { chrome: resolvedChrome } = resolveFieldChromeProps(config, sectionContext)
  const slotCtx: SlotRenderContext = { idPrefix, namePrefix, path }
  const content = config.render(slotCtx)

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

  if (content == null) return null

  const body = hasActiveFieldChrome(resolvedChrome ?? config.chrome) ? (
    <FormFieldChromeShell chrome={resolvedChrome ?? config.chrome!} size={size}>
      {content}
    </FormFieldChromeShell>
  ) : config.className ? (
    <div className={config.className}>{content}</div>
  ) : (
    content
  )

  return (
    <FieldSeparatorWrapper separator={config.separator}>
      {withSlotWidth(body, config.width)}
    </FieldSeparatorWrapper>
  )
}

function EffectSlotBody({
  render,
  ctx,
}: {
  render: EffectSlotConfig['render']
  ctx: SlotRenderContext
}) {
  return render(ctx)
}

/** Effect composition — mount sync logic with no stack node when render returns null. */
export function EffectSlotFieldRenderer({
  config,
  idPrefix,
  namePrefix,
  path,
}: {
  config: EffectSlotConfig
  idPrefix: string
  namePrefix?: string
  path: string
}) {
  const slotCtx: SlotRenderContext = { idPrefix, namePrefix, path }
  return <EffectSlotBody render={config.render} ctx={slotCtx} />
}
