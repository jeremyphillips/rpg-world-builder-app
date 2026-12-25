import {
  optionalDisclosureLeafActions,
  optionalDisclosureShellProps,
} from '../../config/optional-disclosure-actions.lib'
import { valueAtFormPath, type ValueBinding } from './value-binding'
import type { FieldConfig, OptionalDisclosureConfig } from '../../field-config'
import type { FieldPresenceCommands, FieldPresenceFrame } from './field-presence.types'

export function readOptionalDisclosure(
  config: FieldConfig,
  enabled: boolean,
): OptionalDisclosureConfig | undefined {
  if (!enabled) return undefined
  if (!('optionalDisclosure' in config)) return undefined
  return config.optionalDisclosure
}

/** Binder-owned chrome. Presence receives the resolved frame and no field config. */
export function resolveLeafPresenceFrame(input: {
  disclosure?: OptionalDisclosureConfig
  label: string
  commands: FieldPresenceCommands
  dependencyValues: Record<string, unknown>
  gateValues: Record<string, unknown>
  binding: ValueBinding
  fullName: string
  revision?: string
}): FieldPresenceFrame | undefined {
  const { disclosure, commands } = input
  if (!disclosure) return undefined

  const actions = optionalDisclosureShellProps(
    optionalDisclosureLeafActions({
      label: input.label,
      optionalDisclosure: disclosure,
    }),
  )
  const gate = disclosure.addGate
  const addExplicitDisabled = Boolean(disclosure.addDisabled)
  const addGateDisabled = Boolean(gate?.disabledWhen(input.gateValues))
  const addDisabled = addExplicitDisabled || addGateDisabled
  const disabledReason = gate?.disabledReasonWhen?.(input.gateValues)
  const openForCopy = commands.isPopulated && disclosure.expandWhenPopulated !== false
  const summary = disclosure.summary?.resolve(input.dependencyValues, { open: openForCopy })
  const sourcePreview = disclosure.sourcePreview?.resolve(input.dependencyValues)
  const authoredConfirm = disclosure.confirmBeforeClear

  return {
    commands,
    chrome: {
      intent: disclosure.intent,
      addLabel: actions.addLabel,
      removeLabel: actions.removeLabel,
      addAccessibleName: actions.addAccessibleName,
      removeAccessibleName: actions.removeAccessibleName,
      expandWhenPopulated: disclosure.expandWhenPopulated !== false,
      labeled: disclosure.labeled === true,
      summary: summary || undefined,
      sourcePreview,
      addDisabled,
      hideCollapsedAdd: addGateDisabled && !addExplicitDisabled,
      disabledReason: addDisabled ? disabledReason || undefined : undefined,
      revision: input.revision,
      confirmBeforeClear: authoredConfirm
        ? {
            ...authoredConfirm,
            shouldConfirm: (values, context) => {
              if (authoredConfirm.shouldConfirm) {
                return authoredConfirm.shouldConfirm(values, context)
              }
              return input.binding.isPopulated(valueAtFormPath(values, input.fullName))
            },
          }
        : undefined,
    },
  }
}
