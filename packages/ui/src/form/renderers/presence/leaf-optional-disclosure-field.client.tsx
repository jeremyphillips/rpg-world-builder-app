'use client'

import type { ReactElement } from 'react'

import type { FieldConfig } from '../../field-config'
import { optionalDisclosureLeafFieldConfig } from '../../config/optional-disclosure-config.lib'
import {
  optionalDisclosureLeafActions,
  optionalDisclosureShellProps,
} from '../../config/optional-disclosure-actions.lib'
import type { LeafOptionalDisclosureBinding } from './leaf-optional-disclosure-binding.types'
import {
  FormFieldLeafPresence,
  type FormFieldLeafPresenceShellProps,
} from './form-field-leaf-presence.client'
import { useLeafFieldPresenceChrome } from './use-leaf-field-presence-chrome.client'
import type { LeafFieldPresenceChromeState } from './use-leaf-field-presence-chrome.client'

export type LeafOptionalDisclosureControlContext = {
  presence: LeafFieldPresenceChromeState
}

type LeafOptionalDisclosureFieldProps = FormFieldLeafPresenceShellProps & {
  config: FieldConfig
  binding: LeafOptionalDisclosureBinding
  renderControl: (ctx: LeafOptionalDisclosureControlContext) => ReactElement
}

/** Presence lifecycle chrome on the canonical `Field.Root` shell (binder-owned write port). */
export function LeafOptionalDisclosureField({
  config,
  binding,
  renderControl,
  ...shell
}: LeafOptionalDisclosureFieldProps) {
  const leafConfig = optionalDisclosureLeafFieldConfig(config)
  const presence = useLeafFieldPresenceChrome({
    disclosure: binding.disclosure,
    config: leafConfig,
    namePrefix: binding.namePrefix,
    fullName: binding.fullName,
    writePort: binding.writePort,
    openPolicy: binding.openPolicy,
    seedWhenOpening: binding.seedWhenOpening,
    dependencyResetKey: binding.dependencyResetKey,
  })
  const disclosureActions = optionalDisclosureShellProps(
    optionalDisclosureLeafActions({ label: config.label, optionalDisclosure: binding.disclosure }),
  )

  return (
    <FormFieldLeafPresence
      {...shell}
      label={config.label}
      labelVisibility={leafConfig.labelVisibility}
      width={leafConfig.width ?? shell.width}
      disclosure={binding.disclosure}
      presence={presence}
      disclosureActions={disclosureActions}
      control={renderControl({ presence })}
    />
  )
}
