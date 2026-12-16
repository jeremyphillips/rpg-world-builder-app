import type { ReactNode } from 'react'

import { FormFieldChromeShell } from '../../context/form-field-chrome-shell.client'
import {
  hasActiveFieldChrome,
  type FieldChrome,
} from '../../../components/field/anatomy/field-chrome.variants'
import { fieldWidthVariants } from '../../../components/field/anatomy/field-control.variants'
import type { FieldSize } from '../../../components/field/anatomy/field.client'
import { normalizeFieldHint, type SlotConfig } from '../../field-config'
import type { FormHeading } from '../../form-heading.lib'
import { resolveSlotHeading } from '../../resolve-container-heading.lib'

function slotHintSource(config: SlotConfig): FormHeading['hint'] | undefined {
  if (config.composition === 'control' || config.composition === 'group') {
    return config.heading?.hint
  }
  return undefined
}

function resolveSlotCompositeHeading(config: SlotConfig): FormHeading | undefined {
  const heading = resolveSlotHeading(config)
  if (!heading) return undefined
  const hint = slotHintSource(config)
  if (hint !== undefined && heading.hint === undefined) {
    return { ...heading, hint }
  }
  return heading
}

function withSlotWidth(body: ReactNode, width: SlotConfig['width']): ReactNode {
  if (!width) return body
  return <div className={fieldWidthVariants({ width })}>{body}</div>
}

export function wrapSlotFieldBody(
  body: ReactNode,
  config: SlotConfig,
  chromeSize: FieldSize,
  resolvedChrome?: FieldChrome,
): ReactNode {
  const heading = resolveSlotCompositeHeading(config)
  const chrome = resolvedChrome ?? config.chrome
  const hintText = normalizeFieldHint(slotHintSource(config)).text

  if (hasActiveFieldChrome(chrome)) {
    return withSlotWidth(
      <FormFieldChromeShell
        chrome={chrome}
        size={chromeSize}
        className={!heading && !hintText ? config.className : undefined}
      >
        {body}
      </FormFieldChromeShell>,
      config.width,
    )
  }

  if (!heading && !hintText && config.className) {
    return withSlotWidth(<div className={config.className}>{body}</div>, config.width)
  }

  return withSlotWidth(body, config.width)
}
