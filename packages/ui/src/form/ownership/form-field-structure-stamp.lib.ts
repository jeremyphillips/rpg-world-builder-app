import type { FieldConfig, FormItem } from '../field-config'
import { isContainer } from '../field-config'
import { collectArraySections } from '../errors/resolve-field-order'
import { resolveArrayItemCollapseKey } from '../config/array/array-item-collapse.lib'

function leafFieldIdentity(field: FieldConfig): string {
  if (field.type === 'joinedPair') {
    return `${field.type}:${field.controlId ?? field.start.name}`
  }
  return `${field.type}:${field.name}`
}

function structuralFieldToken(item: FormItem): string {
  if (isContainer(item)) {
    const kind = item.kind
    if (kind === 'dependent') {
      return `dep:${leafFieldIdentity(item.controller)}:${structuralItemsToken(item.dependents.fields as readonly FormItem[])}`
    }
    if (kind === 'group') {
      const label = item.heading?.label ?? ''
      return `grp:${label}:${structuralItemsToken(item.fields as readonly FormItem[])}`
    }
    if (kind === 'row') {
      return `row:${structuralItemsToken(item.fields as readonly FormItem[])}`
    }
    if (kind === 'array') {
      return `arr:${item.name}:${item.item?.collapseKey ?? 'id'}:${structuralItemsToken(item.fields as readonly FormItem[])}`
    }
    if (kind === 'slot') {
      return `slot:${item.name}:${(item.issuePaths ?? []).join(',')}`
    }
    if (kind === 'columns') {
      return `cols:${item.columns.map((column) => structuralItemsToken(column.fields as readonly FormItem[])).join('+')}`
    }
    if (kind === 'display') {
      return `disp:${item.id}`
    }
  }

  return leafFieldIdentity(item)
}

function structuralItemsToken(items: readonly FormItem[]): string {
  return items.map(structuralFieldToken).join(';')
}

/** Stable serialization of field names, kinds, and nesting — not scalar values. */
export function computeFormFieldStructureStamp(fields: readonly FormItem[]): string {
  return structuralItemsToken(fields)
}

function getValueAtPath(values: Record<string, unknown>, path: string): unknown {
  const segments = path.split('.')
  let current: unknown = values
  for (const segment of segments) {
    if (current === null || typeof current !== 'object') return undefined
    if (Array.isArray(current)) {
      const index = Number(segment)
      if (!Number.isInteger(index)) return undefined
      current = current[index]
      continue
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

/**
 * Captures array row order and collapse keys only — ordinary scalar edits elsewhere do not
 * change this stamp.
 */
export function computeFormArrayIdentityStamp(
  fields: readonly FormItem[],
  formValues: Record<string, unknown>,
): string {
  const sections = collectArraySections([...fields], formValues)
  const parts: string[] = []
  for (const section of sections) {
    const arrayValue = getValueAtPath(formValues, section.fullName)
    if (!Array.isArray(arrayValue)) {
      parts.push(`${section.fullName}=empty`)
      continue
    }
    const collapseKeyField = section.config.item?.collapseKey ?? 'id'
    for (let index = 0; index < arrayValue.length; index += 1) {
      const entry = arrayValue[index]
      const itemValues =
        typeof entry === 'object' && entry !== null ? (entry as Record<string, unknown>) : {}
      const key = resolveArrayItemCollapseKey(itemValues, index, collapseKeyField)
      parts.push(`${section.fullName}@${index}:${key}`)
    }
  }
  return parts.join('|')
}
