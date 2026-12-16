/**
 * React Hook Form `shouldUnregister` contracts for schema-driven shells.
 *
 * **{@link FORM_RHF_SHOULD_UNREGISTER} (`<Form>`)** — unmounting a registered control drops
 * its value. Hidden conditionals, optional disclosures, and array-item fields rely on this.
 *
 * **TabbedForm (omitted flag, RHF default `false`)** — the live store retains
 * `defaultValues`, including structural keys with no mounted input. Nested `useFieldArray`
 * mounts must not wipe unregistered siblings; spell, monster, class, and species editors depend
 * on that tree. Inactive tab panels stay mounted (`hidden`), so tab switches do not unregister
 * fields. Conditional fields that unmount can still diverge from `<Form>`: `getValues()` may
 * keep keys until callers `unregister`, `setValue(undefined)`, or normalize. The passive
 * resolver still omits hidden keys from validate/submit payloads.
 *
 * Do not set TabbedForm to `FORM_RHF_SHOULD_UNREGISTER` without addressing nested field-array
 * data loss (see dashboard `form-registration-policy.investigation.test.tsx`).
 */
export const FORM_RHF_SHOULD_UNREGISTER = true as const

/**
 * Documents the intentional TabbedForm default. Setup does **not** pass this to `useForm` so the
 * flag stays the library default (`false`).
 */
export const TABBED_FORM_RHF_SHOULD_UNREGISTER = false as const
