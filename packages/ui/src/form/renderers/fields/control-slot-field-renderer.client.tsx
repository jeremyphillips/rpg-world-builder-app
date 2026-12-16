'use client'

import * as React from 'react'
import { isValidElement, type ReactElement } from 'react'

import { FormField } from '../../../components/field/anatomy/form-field'
import {
  hasActiveFieldChrome,
  pickFieldChromeProps,
  resolveFieldChromeProps,
} from '../../../components/field/anatomy/field-chrome.variants'
import { resolveFieldAnatomyWidth } from '../../../components/field/anatomy/field-chrome.variants'
import { useFieldRowParticipation } from '../../../components/field/anatomy/field-row-anatomy.context'
import { fieldWidthVariants } from '../../../components/field/anatomy/field-control.variants'
import { FormFieldChromeShell } from '../../context/form-field-chrome-shell.client'
import { useFieldErrorPresentation } from '../../context/array-item-presentation.context'
import { useFieldPresentationSize, useFormSectionContext } from '../../context/form-section.context'
import type { ControlSlotConfig, SlotRenderContext } from '../../field-config'
import { normalizeFieldHint } from '../../field-config'
import { resolveFieldLabelVisibility } from '../../form-heading.lib'
import { resolveSlotHeading } from '../../resolve-container-heading.lib'
import { resolveFieldControlSize } from '../../resolve-field-control-size.lib'
import { buildFieldShellProps } from '../field-shell-props.lib'
import { buildSlotRendererIds } from '../field-renderer-config.lib'
import { FieldSeparatorWrapper } from '../../containers/form-conditional.client'
import { ControlSlotDisabledContext } from '../../hooks/use-field-control-props.client'

export interface ControlSlotFieldRendererProps {
  config: ControlSlotConfig
  idPrefix: string
  namePrefix?: string
  path: string
}

function withSlotWidth(body: React.ReactNode, width: ControlSlotConfig['width']): React.ReactNode {
  if (!width) return body
  return <div className={fieldWidthVariants({ width })}>{body}</div>
}

/** Control composition — renderer owns presentation; slot returns the widget only. */
export function ControlSlotFieldRenderer({
  config,
  idPrefix,
  namePrefix,
  path,
}: ControlSlotFieldRendererProps) {
  const sectionContext = useFormSectionContext()
  const inAnatomyRow = useFieldRowParticipation()
  const { density, defaultControlSize } = sectionContext
  const presentationSize = useFieldPresentationSize()
  const controlSize = resolveFieldControlSize({ density, defaultControlSize })
  const { chrome: resolvedChrome } = resolveFieldChromeProps(config, sectionContext)
  const { id } = buildSlotRendererIds(config, idPrefix, namePrefix)
  const primaryBound = config.boundNames?.[0]
  const validationPath = primaryBound
    ? namePrefix
      ? `${namePrefix}.${primaryBound}`
      : primaryBound
    : path
  const validation = useFieldErrorPresentation(undefined, validationPath)
  const heading = resolveSlotHeading(config)
  const label = heading?.label ?? ''
  const hintPresentation = normalizeFieldHint(heading?.hint)
  const slotCtx: SlotRenderContext = { idPrefix, namePrefix, path }
  const widget = config.render(slotCtx)

  if (widget == null) {
    return (
      <FieldSeparatorWrapper separator={config.separator}>
        {withSlotWidth(null, config.width)}
      </FieldSeparatorWrapper>
    )
  }

  const shell = buildFieldShellProps(
    {
      config: {
        label,
        labelVisibility: heading ? resolveFieldLabelVisibility(heading) : undefined,
        required: config.required,
        width: config.width,
        disabled: config.disabled,
        chrome: resolvedChrome ?? config.chrome,
      },
      id,
      hint: hintPresentation.text,
      hintPosition: hintPresentation.position,
      presentationSize,
      controlSize,
    },
    validation,
    { sizes: 'both', label: 'visible' },
  )
  const chrome = resolvedChrome ?? config.chrome
  const outerChrome = hasActiveFieldChrome(chrome)
  const innerChrome = outerChrome ? undefined : pickFieldChromeProps({ chrome }).chrome
  const rootWidth = resolveFieldAnatomyWidth(inAnatomyRow ? config.width : shell.width, chrome)
  const labelPosition = config.labelPosition ?? 'above'
  const controlElement = isValidElement(widget) ? widget : <>{widget}</>

  const field = (
    <ControlSlotDisabledContext.Provider value={Boolean(config.disabled)}>
      <FormField
        id={shell.id}
        error={shell.error}
        invalid={shell.invalid}
        describedBy={shell.describedBy}
        hint={shell.hint}
        hintPosition={shell.hintPosition}
        required={shell.required}
        size={shell.size}
        controlSize={shell.controlSize}
        width={rootWidth}
        labelVisibility={shell.labelVisibility}
        labelPosition={labelPosition}
        chrome={innerChrome}
        controlBand={config.controlBand}
        wrapControl={false}
        label={shell.label}
      >
        {controlElement as ReactElement}
      </FormField>
    </ControlSlotDisabledContext.Provider>
  )

  const chromedField =
    outerChrome && chrome ? (
      <FormFieldChromeShell chrome={chrome} size={presentationSize}>
        {field}
      </FormFieldChromeShell>
    ) : (
      field
    )

  return (
    <FieldSeparatorWrapper separator={config.separator}>
      {withSlotWidth(chromedField, config.width)}
    </FieldSeparatorWrapper>
  )
}
