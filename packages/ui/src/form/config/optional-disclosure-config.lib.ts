import type { FieldWidth } from '../../components/field/anatomy/field-control.variants'
import type { FieldLabelVisibility } from '../form-heading.lib'
import {
  type FieldConfig,
  type OptionalDisclosureConfig,
  resolveFieldConfigPrimaryName,
} from '../field-config'
import {
  fieldConfigSupportsOptionalDisclosure,
  formatOptionalDisclosureCompatibleKinds,
} from '../field-config/optional-disclosure-compatibility.lib'

type OptionalDisclosureLeafFieldInput = {
  labelVisibility?: FieldLabelVisibility
  width?: FieldWidth
}

/**
 * Leaf field config for optional disclosure: row fractions apply to the
 * disclosure shell, not the nested control (participation is suppressed).
 */
export function optionalDisclosureLeafFieldConfig<T extends OptionalDisclosureLeafFieldInput>(
  config: T,
): T {
  return { ...config, labelVisibility: 'srOnly', width: 'full' }
}

function optionalDisclosureFieldPath(field: FieldConfig): string {
  return resolveFieldConfigPrimaryName(field)
}

/** Dev-only guard for `optionalDisclosure` misuse at the form-library boundary. */
export function assertOptionalDisclosureFieldConfig(field: FieldConfig): void {
  if (process.env.NODE_ENV === 'production') return
  if (!('optionalDisclosure' in field) || !field.optionalDisclosure) return

  const path = optionalDisclosureFieldPath(field)

  if (!fieldConfigSupportsOptionalDisclosure(field)) {
    console.error(
      `[Form] optionalDisclosure on "${path}" is only allowed for ${formatOptionalDisclosureCompatibleKinds()} fields (got "${field.type}"${
        field.type === 'number' && field.control !== 'stepper'
          ? ` with control "${field.control ?? 'input'}"`
          : ''
      }).`,
    )
    return
  }

  if (field.required) {
    console.error(
      `[Form] optionalDisclosure on "${path}" is incompatible with required: true. Optional disclosure fields must stay optional in schema and config.`,
    )
  }
}

/** Walks flattened leaf fields and logs dev guard messages for each disclosure config. */
export function assertOptionalDisclosureFieldConfigs(fields: readonly FieldConfig[]): void {
  if (process.env.NODE_ENV === 'production') return
  for (const field of fields) {
    assertOptionalDisclosureFieldConfig(field)
  }
}

/** Union of `summary` and `sourcePreview` watch paths for one `useDependsOnValues` call. */
export function optionalDisclosureDependsOnPaths(
  disclosure: Pick<OptionalDisclosureConfig, 'summary' | 'sourcePreview'>,
): readonly string[] {
  const paths = new Set<string>()
  for (const path of disclosure.summary?.dependsOn ?? []) paths.add(path)
  for (const path of disclosure.sourcePreview?.dependsOn ?? []) paths.add(path)
  return [...paths]
}
