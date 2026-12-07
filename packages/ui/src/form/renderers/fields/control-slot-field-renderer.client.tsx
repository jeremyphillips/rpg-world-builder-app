'use client'

import * as React from 'react'

import { Field } from '../../../components/ui/field.client'
import { FieldLayout } from '../../../components/ui/field-layout'
import {
  hasActiveFieldChrome,
  pickFieldChromeProps,
  resolveFieldChromeProps,
} from '../../../components/ui/field-chrome.variants'
import { resolveFieldAnatomyWidth } from '../../../components/ui/field-chrome.variants'
import { useFieldRowParticipation } from '../../../components/ui/field-row-anatomy.context'
import { fieldWidthVariants } from '../../../components/ui/field-control.variants'
import { FormFieldChromeShell } from '../../context/form-field-chrome-shell.client'
import { useFieldErrorPresentation } from '../../context/array-item-presentation.context'
import { useFormSectionContext } from '../../context/form-section.context'
import type { ControlSlotConfig, SlotRenderContext } from '../../field-config'
import { normalizeFieldHint } from '../../field-config'
import { resolveFormDensity } from '../../form-density'
import { resolveFieldLabelVisibility } from '../../form-heading.lib'
import { FormFieldLabel } from '../../presentation/form-field-label.client'
import { resolveSlotHeading } from '../../resolve-container-heading.lib'
import { resolveFieldControlSize } from '../../resolve-field-control-size.lib'
import { buildFieldShellProps } from '../field-shell-props.lib'
import { buildSlotRendererIds } from '../field-renderer-config.lib'
import { FieldSeparatorWrapper } from '../../containers/form-conditional.client'
import { showOwnedLabelSlot } from '../../../components/ui/owned-label-visibility.lib'
import { ControlSlotDisabledContext } from '../../hooks/use-field-control-props.client'

export interface ControlSlotFieldRendererProps {
  config: ControlSlotConfig
  idPrefix: string
  namePrefix?: string
  path: string
}

function ControlSlotBody({
  render,
  ctx,
}: {
  render: ControlSlotConfig['render']
  ctx: SlotRenderContext
}) {
  return render(ctx)
}

function withSlotWidth(body: React.ReactNode, width: ControlSlotConfig['width']): React.ReactNode {
  if (!width) return body
  return <div className={fieldWidthVariants({ width })}>{body}</div>
}

/** Control composition — renderer owns `Field.Root` / `FieldLayout`; slot returns the widget. */
export function ControlSlotFieldRenderer({
  config,
  idPrefix,
  namePrefix,
  path,
}: ControlSlotFieldRendererProps) {
  const sectionContext = useFormSectionContext()
  const inAnatomyRow = useFieldRowParticipation()
  const { density, defaultControlSize } = sectionContext
  const { size: presentationSize } = resolveFormDensity(density)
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
  const rootWidth = resolveFieldAnatomyWidth(inAnatomyRow ? config.width : shell.width, chrome)
  const hintInHeader =
    Boolean(shell.hint) && (shell.hintPosition ?? 'below-label') !== 'below-control'
  const headerHasVisibleContent = showOwnedLabelSlot({
    labelVisibility: shell.labelVisibility,
    hintInLabelSlot: hintInHeader,
    hasInfo: false,
  })

  const field = (
    <ControlSlotDisabledContext.Provider value={Boolean(config.disabled)}>
      <Field.Root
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
        anatomy
      >
        <FieldLayout
          wrapControl={false}
          label={
            headerHasVisibleContent ? (
              <FormFieldLabel
                label={shell.label}
                required={shell.required}
                labelVisibility={shell.labelVisibility}
              />
            ) : null
          }
          control={<ControlSlotBody render={config.render} ctx={slotCtx} />}
          chrome={pickFieldChromeProps({ chrome }).chrome}
          size={shell.size}
          controlSize={shell.controlSize}
        />
      </Field.Root>
    </ControlSlotDisabledContext.Provider>
  )

  const body = hasActiveFieldChrome(chrome) ? (
    <FormFieldChromeShell chrome={chrome!} size={presentationSize}>
      {field}
    </FormFieldChromeShell>
  ) : (
    field
  )

  return (
    <FieldSeparatorWrapper separator={config.separator}>
      {withSlotWidth(body, config.width)}
    </FieldSeparatorWrapper>
  )
}
