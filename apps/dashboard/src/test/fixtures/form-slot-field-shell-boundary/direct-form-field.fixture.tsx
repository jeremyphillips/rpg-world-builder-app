/**
 * Negative fixture — control slot graph must not import FormField (madge boundary).
 */
import { FormField } from '@rpg/ui'

export function DirectFormFieldSlotFixture() {
  return (
    <FormField id="direct-form-field-violation" label="Blocked">
      <input />
    </FormField>
  )
}
