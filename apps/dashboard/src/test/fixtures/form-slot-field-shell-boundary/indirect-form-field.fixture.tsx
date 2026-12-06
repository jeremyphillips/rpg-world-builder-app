/**
 * Negative fixture — transitive import of FormField via a local helper.
 */
import { renderBlockedShell } from './indirect-form-field.helper'

export function IndirectFormFieldSlotFixture() {
  return renderBlockedShell()
}
