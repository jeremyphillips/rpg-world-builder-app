import {
  collectActiveFormItemBindings,
  collectArraySections,
  findFormItemBindingConflict,
  findMissingFormItemBindingDeclaration,
  findResolverFormBindingConflict,
  readArrayItemRows,
  resolveArrayRowFields,
  type FormItem,
  type FormItemBindingConflict,
} from '@rpg/ui/form'

function rowHasInlineTitleCandidate(row: unknown, rowFields: FormItem[]): string | undefined {
  if (typeof row !== 'object' || row === null) return undefined
  const record = row as Record<string, unknown>
  const leafNames = new Set(
    rowFields.flatMap((item) => {
      if ('kind' in item) return []
      if ('name' in item && typeof item.name === 'string') return [item.name]
      return []
    }),
  )
  if (leafNames.has('nameOverride') && (record.kind === 'grant' || record.kind === 'template')) {
    return 'nameOverride'
  }
  if (leafNames.has('name') && record.kind !== 'preset' && typeof record.preset !== 'string') {
    return 'name'
  }
  return undefined
}

function findShellInlineTitleBindingConflict(
  resolverFields: FormItem[],
  formValues: Record<string, unknown>,
): FormItemBindingConflict | undefined {
  for (const section of collectArraySections(resolverFields, formValues)) {
    const rows = readArrayItemRows(formValues, section.fullName)
    for (let index = 0; index < rows.length; index += 1) {
      const itemPrefix = `${section.fullName}.${index}`
      const rowFields = resolveArrayRowFields(section.config, rows[index], index)
      const inlineTitleField = rowHasInlineTitleCandidate(rows[index], rowFields)
      if (!inlineTitleField) continue

      const bindings = collectActiveFormItemBindings(rowFields, formValues, itemPrefix).map(
        (binding) => ({ ...binding, region: 'primary' }),
      )
      bindings.unshift({
        path: `${itemPrefix}.${inlineTitleField}`,
        region: 'inline title',
        kind: 'field',
      })
      const conflict = findFormItemBindingConflict(bindings)
      if (conflict) return conflict
    }
  }
  return undefined
}

/** First missing slot declaration message, when any visible slot omits binding ownership. */
export function findContentFormMissingBindingDeclaration(
  resolverFields: FormItem[],
  formValues: Record<string, unknown>,
): string | undefined {
  return findMissingFormItemBindingDeclaration(resolverFields, formValues)
}

/** Returns the first resolver or shell inline-title binding conflict in submitted values. */
export function findContentFormBindingConflict(
  resolverFields: FormItem[],
  formValues: Record<string, unknown>,
): FormItemBindingConflict | undefined {
  return (
    findResolverFormBindingConflict(resolverFields, formValues) ??
    findShellInlineTitleBindingConflict(resolverFields, formValues)
  )
}
