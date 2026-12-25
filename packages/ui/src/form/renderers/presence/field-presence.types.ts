import type { ReactElement, ReactNode } from 'react'
import type { ControllerRenderProps } from 'react-hook-form'

import type { FieldSize } from '../../../components/field/anatomy/field.client'
import type { ConfirmBeforeClearConfig, OptionalDisclosureIntent } from '../../field-config'
import type { FieldCommitPhase } from '../../session/field-commit.types'
import type { FieldConfig } from '../../field-config'
import type { FieldShellProps } from '../field-shell-props.lib'
import type { ValueBinding } from './value-binding'

export type FieldPresenceCommands = {
  readonly isPopulated: boolean
  requestAdd: () => void
  requestRemove: () => void
}

export type FieldPresenceSourcePreview = {
  label: string
  text: string
}

/**
 * Resolved display values. No field kind, no path, no seed function.
 * `revision` is a binder-resolved session key (for example suggestion drivers).
 */
export type FieldPresenceChrome = {
  intent: OptionalDisclosureIntent
  addLabel: string
  removeLabel: string
  addAccessibleName: string
  removeAccessibleName: string
  expandWhenPopulated: boolean
  confirmBeforeClear?: ConfirmBeforeClearConfig
  labeled: boolean
  summary?: string
  sourcePreview?: FieldPresenceSourcePreview
  addDisabled: boolean
  /** When true, omit the collapsed add affordance (add-gate only — not explicit `addDisabled`). */
  hideCollapsedAdd: boolean
  disabledReason?: string
  revision?: string
}

export type FieldPresenceFrame = {
  chrome: FieldPresenceChrome
  commands: FieldPresenceCommands
}

export type RegisteredFieldChrome = {
  id: string
  shell: FieldShellProps
  field: ControllerRenderProps
  presentationSize: FieldSize
  controlSize: FieldSize
  namePrefix?: string
  hintIcon?: 'info'
  /** Resolved render input; text suggestions reads this in registration `render` only. */
  resolvedSuggestions?: readonly string[]
  /** Full resolved config for registration `render` hooks; do not pass through to control views. */
  config: FieldConfig
}

export type FieldRegistration<TControl, TChrome = RegisteredFieldChrome> = {
  /** Pure. Receives the field so kind-local defaults (stepper empty seed) stay on the registration. */
  value: (config: FieldConfig) => ValueBinding
  projectControl: (config: FieldConfig) => TControl
  render: (args: { control: TControl } & TChrome) => ReactElement
  /** When omitted, a present `optionalDisclosure` attaches a frame. */
  disclosureEnabled?: (config: FieldConfig) => boolean
  /** Plain `dependsOn` paths whose watched values become `chrome.revision` in the binder. */
  revisionDependsOn?: (config: FieldConfig) => readonly string[]
  /** Progressive validation commit phase when it differs from the type default. */
  commitPhase?: FieldCommitPhase
}

export type FieldPresenceRegionNodes = {
  label: ReactNode
  control: ReactNode
  /** Collapsed add affordance — caller must not wrap this in `Field.Control`. */
  bareControl: boolean
  sourcePreview?: ReactNode
  /**
   * Open labeled summary. Collapsed summaries stay inside `control`.
   * Shells that show an open summary render this beside the control; hint and
   * error stay on `Field.Root`.
   */
  summary?: ReactNode
}
