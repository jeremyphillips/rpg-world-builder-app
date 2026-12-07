/**
 * Permanent rejected patterns transcribed from the nonconforming pilot.
 * `assertCanonicalFieldComposition` must report a violation for each string.
 * The test does not call `git show`.
 */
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
