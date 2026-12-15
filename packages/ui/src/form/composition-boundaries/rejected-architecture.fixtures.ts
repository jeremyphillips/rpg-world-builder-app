/**
 * Permanent rejected patterns transcribed from the nonconforming pilot.
 * `assertCanonicalFieldComposition` must report a violation for each string.
 * The test does not call `git show`.
 */
/** Fixture bodies keyed by rule; default path is `fixtures/<key>.tsx`. */
export const REJECTED_ARCHITECTURE_FIXTURES = {
  leafPresenceReturn: `
export function RollShell({ leafPresence, control }) {
  if (leafPresence) {
    return <OptionalFieldDisclosure>{control}</OptionalFieldDisclosure>
  }
  return control
}
`,
  leafOptionalDisclosureBranch: `
export function BoundSelect({ leafOptionalDisclosure, editor }) {
  if (leafOptionalDisclosure) {
    return <LeafOptionalDisclosureField renderControl={() => editor} />
  }
  return editor
}
`,
  typeAndDisclosureWritePortMenu: `
export function useStandardLeafOptionalDisclosureBinding(config) {
  const disclosure = config.optionalDisclosure
  if (config.type === 'text' && config.optionalDisclosure) {
    return textWritePort
  }
  if (config.type === 'textarea' && disclosure) {
    return textareaWritePort
  }
  return undefined
}
`,
  unregisterPlusSetTimeout: `
export function clearScalarUnregisterThenUndefined(form, fullName) {
  form.unregister(fullName, { keepDefaultValue: true })
  setTimeout(() => {
    form.setValue(fullName, undefined)
  }, 0)
}
`,
  booleanPresenceCopyFakeControl: `
export function renderBooleanField() {
  if (control.mode === 'presenceCopy') {
    return (
      <FormField label={control.label} wrapControl={false}>
        <span className="sr-only" aria-hidden />
      </FormField>
    )
  }
  return <Checkbox />
}
`,
  useStarReturnsBeforeUseCallback: `
export function useSelectLeafOptionalDisclosureBinding(disclosure, field) {
  if (!disclosure) return undefined
  const clearValue = useCallback(() => {
    field.onChange('')
  }, [field])
  return { clearValue }
}
`,
} as const

/**
 * Rejected patterns transcribed from remediation-tip bypasses (§16.3 / `d220888bb`).
 * Paths mirror production filenames so ownership rules apply to fixture strings.
 */
export const REJECTED_ARCHITECTURE_PATH_FIXTURES = {
  selectRegistrySecondBinder: {
    path: 'packages/ui/src/form/renderers/fields/select/select-field-registry-renderer.client.tsx',
    text: `
export function SelectFieldRenderer({ config, field }) {
  const commands = useValueCommands(field, binding, config.optionalDisclosure)
  const frame = resolveLeafPresenceFrame({ config, commands, control: { label: config.label } })
  return (
    <FieldPresenceProvider value={frame}>
      <SelectFieldEditorView config={config} field={field} />
    </FieldPresenceProvider>
  )
}
`,
  },
  dashboardFeatureFrameImport: {
    path: 'apps/dashboard/src/features/species/ability-proficiency-disclosure-field.tsx',
    text: `
import { FieldPresenceProvider, resolveLeafPresenceFrame, useValueCommands } from '@rpg/ui/form'
export function AbilityProficiencyDisclosureField() {
  const commands = useValueCommands(field, binding, disclosure)
  const frame = resolveLeafPresenceFrame({ config, commands })
  return (
    <FieldPresenceProvider value={frame}>
      <FormField config={config} />
    </FieldPresenceProvider>
  )
}
`,
  },
  selectEditorViewFullConfig: {
    path: 'packages/ui/src/form/renderers/fields/select/select-field-renderer-views.client.tsx',
    text: `
export function SelectFieldEditorView({ config, field }) {
  return <SelectField {...config} value={field.value} onValueChange={field.onChange} />
}
`,
  },
  controlAdapterReadsDisclosure: {
    path: 'packages/ui/src/form/renderers/control-adapters/select-control-adapter.client.tsx',
    text: `
export function adaptSelectControl(config) {
  if (config.optionalDisclosure) {
    return { label: config.label, disclosure: config.optionalDisclosure }
  }
  return { label: config.label }
}
`,
  },
  groupRequestRemoveUnregister: {
    path: 'packages/ui/src/form/renderers/presence/use-group-field-presence-commands.client.ts',
    text: `
export function useGroupFieldPresenceCommands({ clearPaths, form }) {
  const requestRemove = useCallback(() => {
    clearPaths.forEach((path) => form.setValue(path, undefined))
    clearPaths.forEach((path) => form.unregister(path, { keepDefaultValue: true }))
  }, [clearPaths, form])
  return { requestRemove, requestAdd: () => {} }
}
`,
  },
  groupRequestAddWithArgs: {
    path: 'packages/ui/src/form/renderers/presence/use-group-field-presence-commands.client.ts',
    text: `
export function useGroupFieldPresenceCommands({ seedWhen }) {
  const requestAdd = useCallback((dependencyValues: Record<string, unknown>) => {
    seedWhen(dependencyValues)
  }, [seedWhen])
  return { requestAdd, requestRemove: () => {} }
}
`,
  },
  controlSlotRendererBypass: {
    path: 'packages/ui/src/form/renderers/fields/control-slot-field-renderer.client.tsx',
    text: `
export function ControlSlotFieldRenderer({ config }) {
  return (
    <FieldLayout
      label={config.label}
      control={config.render()}
      controlParticipation={{ kind: 'interactive', band: 'single-line' }}
    />
  )
}
`,
  },
  controlSlotParallelPresentation: {
    path: 'apps/dashboard/src/features/content/monsters/components/form/slots/spells/component-requirements.slot.tsx',
    text: `
export function InlineCheckboxSlot() {
  return (
    <div className="flex flex-col gap-2">
      <span className="ui-field-label">Material</span>
      <CheckboxOption label="Material" />
    </div>
  )
}
`,
  },
  productionSwitchOptionalDisclosure: {
    path: 'packages/ui/src/form/renderers/field-renderer-adapters.client.tsx',
    text: `
export const fieldRenderers = {
  switch: ({ config, field }) => {
    if (config.optionalDisclosure) {
      return <SwitchOptionalDisclosureField config={config} field={field} />
    }
    return <SwitchField checked={field.value} onCheckedChange={field.onChange} />
  },
}
`,
  },
} as const
