import type { FieldConfig, FieldType } from '../field-config'
import type { FieldCommitPhase } from './field-commit.types'

const CHANGE_COMMIT_FIELD_TYPES = new Set<FieldType>([
  'select',
  'radio',
  'radioCard',
  'segmentedControl',
  'checkbox',
  'boolean',
  'switch',
  'chips',
  'combobox',
])

/** Default progressive commit phase for a field config when registration does not override. */
export function resolveFieldCommitPhase(
  config: FieldConfig,
  registrationCommitPhase?: FieldCommitPhase,
): FieldCommitPhase {
  if (registrationCommitPhase) return registrationCommitPhase
  if (config.type === 'number' && config.control === 'stepper') return 'change'
  return CHANGE_COMMIT_FIELD_TYPES.has(config.type) ? 'change' : 'blur'
}
