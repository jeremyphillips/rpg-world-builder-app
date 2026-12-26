import {
  isFieldVisible,
  resolveDependentsVisibility,
  resolveFieldConfigBoundNames,
  type FieldConfig,
  type FieldVisibility,
  type FormItem,
  type RowConfig,
} from '../field-config'
import { resolveDependsOnRelativeValues, resolveDependsOnWatchName } from './form-depends-on.lib'
import { resolveColumnsCollapseSequence } from './form-columns-collapse.lib'
import { readArrayItemRows, resolveArrayRowFields } from './array/array-resolve-fields.lib'
import { isContainer } from '../field-config/form-item-walk.lib'

export const FORM_ITEM_BINDING_CONFLICT_SUFFIX = 'Editor configuration conflict.'

const FORM_ITEM_MISSING_BINDING_DECLARATION_PREFIX = 'Missing detail slot binding declaration for'

/** Transactional and resolver-owned slots use a `_` prefix and skip commit-time declaration checks. */
function isUnderscorePrefixedSlot(item: FormItem): boolean {
  return 'kind' in item && item.kind === 'slot' && item.name.startsWith('_')
}

export type FormContainerItem = Extract<
  FormItem,
  { kind: 'group' | 'row' | 'columns' | 'dependent' }
>

/** Matches container gating used by conditional row/group/columns/dependent sections. */
export function isFormContainerVisible(
  item: FormContainerItem,
  values: Record<string, unknown>,
): boolean {
  if (item.kind === 'dependent' && !isFieldVisible(item.controller, values)) {
    return false
  }
  return item.visibility ? item.visibility.visibleWhen(values) : true
}

export function formContainerChildItems(
  item: Extract<FormItem, { kind: 'group' | 'row' | 'columns' }>,
): FormItem[] {
  if (item.kind === 'columns') {
    return resolveColumnsCollapseSequence(item.columns, item.collapseOrder)
  }
  return item.fields as FormItem[]
}

function collectAllBoundNames(items: readonly (FormItem | RowConfig)[]): string[] {
  const names: string[] = []

  for (const item of items) {
    if (!('kind' in item)) {
      names.push(...resolveFieldConfigBoundNames(item))
      continue
    }

    switch (item.kind) {
      case 'group':
      case 'row':
      case 'columns':
        names.push(...collectAllBoundNames(formContainerChildItems(item)))
        break
      case 'dependent':
        names.push(...resolveFieldConfigBoundNames(item.controller))
        names.push(...collectAllBoundNames(item.dependents.fields as FormItem[]))
        break
      default:
        break
    }
  }

  return names
}

/** Hidden RHF paths under the item, honoring ancestor and dependent gating. */
export function collectHiddenFormItemBoundNames(
  items: readonly (FormItem | RowConfig)[],
  values: Record<string, unknown>,
): string[] {
  const hidden: string[] = []

  for (const item of items) {
    if (!('kind' in item)) {
      if (!isFieldVisible(item, values)) {
        hidden.push(...resolveFieldConfigBoundNames(item))
      }
      continue
    }

    switch (item.kind) {
      case 'group':
      case 'row':
      case 'columns': {
        const children = formContainerChildItems(item)
        if (!isFormContainerVisible(item, values)) {
          hidden.push(...collectAllBoundNames(children))
          break
        }
        hidden.push(...collectHiddenFormItemBoundNames(children, values))
        break
      }
      case 'dependent': {
        if (!isFormContainerVisible(item, values)) {
          hidden.push(...resolveFieldConfigBoundNames(item.controller))
          hidden.push(...collectAllBoundNames(item.dependents.fields as FormItem[]))
          break
        }
        if (!isFieldVisible(item.controller, values)) {
          hidden.push(...resolveFieldConfigBoundNames(item.controller))
        }
        hidden.push(...collectHiddenDependentFieldBoundNames(item, item.controller, values))
        break
      }
      default:
        break
    }
  }

  return hidden
}

function collectHiddenDependentFieldBoundNames(
  item: Extract<FormItem, { kind: 'dependent' }>,
  controller: FieldConfig,
  values: Record<string, unknown>,
): string[] {
  const dependentsVisibility = resolveDependentsVisibility(item, controller)
  if (dependentsVisibility && !dependentsVisibility.visibleWhen(values)) {
    return collectAllBoundNames(item.dependents.fields as FormItem[])
  }
  return collectHiddenFormItemBoundNames(item.dependents.fields as FormItem[], values)
}

function formContainerHasVisibleRenderableFields(
  item: Extract<FormItem, { kind: 'group' | 'row' | 'columns' }>,
  values: Record<string, unknown>,
): boolean {
  if (!isFormContainerVisible(item, values)) return false
  return formItemsHaveVisibleRenderableFields(formContainerChildItems(item), values)
}

function formDependentHasVisibleRenderableFields(
  item: Extract<FormItem, { kind: 'dependent' }>,
  values: Record<string, unknown>,
): boolean {
  if (!isFormContainerVisible(item, values)) return false
  if (isFieldVisible(item.controller, values)) return true
  const dependentsVisibility = resolveDependentsVisibility(item, item.controller)
  if (dependentsVisibility && !dependentsVisibility.visibleWhen(values)) {
    return false
  }
  return formItemsHaveVisibleRenderableFields(item.dependents.fields as FormItem[], values)
}

function formItemHasVisibleRenderableField(
  item: FormItem | RowConfig,
  values: Record<string, unknown>,
): boolean {
  if (!('kind' in item)) {
    return isFieldVisible(item, values)
  }

  switch (item.kind) {
    case 'group':
    case 'row':
    case 'columns':
      return formContainerHasVisibleRenderableFields(item, values)
    case 'dependent':
      return formDependentHasVisibleRenderableFields(item, values)
    case 'slot':
    case 'display':
      return item.visibility ? item.visibility.visibleWhen(values) : true
    case 'array':
      return item.visibility ? item.visibility.visibleWhen(values) : true
    default:
      return false
  }
}

/** Whether any nested field would mount for the current values — mirrors FormItemNode gating. */
export function formItemsHaveVisibleRenderableFields(
  items: readonly (FormItem | RowConfig)[],
  values: Record<string, unknown>,
): boolean {
  return items.some((item) => formItemHasVisibleRenderableField(item, values))
}

export type ActiveFormItemBinding = {
  path: string
  kind: 'field' | 'array' | 'shared'
  region?: string
}

export type FormItemBindingConflict<T extends ActiveFormItemBinding = ActiveFormItemBinding> = {
  owner: T
  binding: T
}

/** Lists mounted field paths in a form scope, retaining duplicates for ownership checks. */
export function collectActiveFormItemBindings(
  items: readonly FormItem[],
  formValues: Record<string, unknown>,
  namePrefix: string,
): ActiveFormItemBinding[] {
  const isVisible = (visibility?: FieldVisibility | null) =>
    !visibility ||
    visibility.visibleWhen(
      resolveDependsOnRelativeValues(visibility.dependsOn, formValues, namePrefix),
    )
  const qualify = (name: string) => (namePrefix ? `${namePrefix}.${name}` : name)
  const qualifyBinding = (name: string) =>
    name.includes('../') ? resolveDependsOnWatchName(name, namePrefix) : qualify(name)

  const fieldBinding = (name: string): ActiveFormItemBinding => ({
    path: qualifyBinding(name),
    kind: 'field',
  })

  function collectDependentBindings(
    item: Extract<FormItem, { kind: 'dependent' }>,
  ): ActiveFormItemBinding[] {
    if (!isVisible(item.controller.visibility)) return []
    const controllerPaths = resolveFieldConfigBoundNames(item.controller).map(fieldBinding)
    const visibility = resolveDependentsVisibility(item, item.controller)
    if (!isVisible(visibility)) return controllerPaths
    return [
      ...controllerPaths,
      ...collectActiveFormItemBindings(item.dependents.fields, formValues, namePrefix),
    ]
  }

  return items.flatMap((item): ActiveFormItemBinding[] => {
    if (!isVisible(item.visibility)) return []
    if (!('kind' in item)) return resolveFieldConfigBoundNames(item).map(fieldBinding)

    switch (item.kind) {
      case 'group':
      case 'row':
      case 'columns':
        return collectActiveFormItemBindings(formContainerChildItems(item), formValues, namePrefix)
      case 'dependent':
        return collectDependentBindings(item)
      case 'slot': {
        if (item.boundNames === undefined && !item.sharedBindingNames?.length) {
          return []
        }
        return [
          ...(item.boundNames ?? []).map(fieldBinding),
          ...(item.sharedBindingNames ?? []).map((name) => ({
            path: qualifyBinding(name),
            kind: 'shared' as const,
          })),
        ]
      }
      case 'array':
        return [{ path: qualify(item.name), kind: 'array' }]
      default:
        return []
    }
  })
}

function bindingsOverlap(owner: ActiveFormItemBinding, binding: ActiveFormItemBinding): boolean {
  const shared = owner.kind === 'shared' || binding.kind === 'shared'
  if (shared && owner.region === binding.region) return false

  return (
    owner.path === binding.path ||
    (owner.kind !== 'field' && binding.path.startsWith(`${owner.path}.`)) ||
    (binding.kind !== 'field' && owner.path.startsWith(`${binding.path}.`))
  )
}

/** Finds duplicate paths or competing owners of a reserved subtree. */
export function findFormItemBindingConflict<T extends ActiveFormItemBinding>(
  bindings: readonly T[],
): FormItemBindingConflict<T> | undefined {
  const previousBindings: T[] = []
  for (const binding of bindings) {
    const owner = previousBindings.find((previous) => bindingsOverlap(previous, binding))
    if (owner) return { owner, binding }
    previousBindings.push(binding)
  }
  return undefined
}

function formatBindingRegions(
  owner: ActiveFormItemBinding,
  binding: ActiveFormItemBinding,
): string {
  if (!owner.region && !binding.region) return ''
  return ` (${owner.region ?? 'field'}, ${binding.region ?? 'field'})`
}

type FormItemBindingConflictMessageInput = {
  owner: { path: string; region?: string; kind?: ActiveFormItemBinding['kind'] }
  binding: { path: string; region?: string; kind?: ActiveFormItemBinding['kind'] }
}

/** Presents a topology conflict without treating it as a field validation issue. */
export function formatFormItemBindingConflictMessage(
  conflict: FormItemBindingConflictMessageInput,
  scope: 'master-detail' | 'array-item' = conflict.owner.region || conflict.binding.region
    ? 'master-detail'
    : 'array-item',
): string {
  const { owner, binding } = conflict
  const regions = formatBindingRegions(
    { ...owner, kind: owner.kind ?? 'field' },
    { ...binding, kind: binding.kind ?? 'field' },
  )
  if (owner.path === binding.path) {
    if (scope === 'array-item') {
      return `Overlapping detail array bindings "${owner.path}" and "${binding.path}". ${FORM_ITEM_BINDING_CONFLICT_SUFFIX}`
    }
    return `Duplicate master–detail field binding "${binding.path}"${regions}. ${FORM_ITEM_BINDING_CONFLICT_SUFFIX}`
  }
  if (scope === 'array-item') {
    return `Overlapping detail array bindings "${owner.path}" and "${binding.path}". ${FORM_ITEM_BINDING_CONFLICT_SUFFIX}`
  }
  return `Overlapping master–detail field bindings "${owner.path}" and "${binding.path}"${regions}. ${FORM_ITEM_BINDING_CONFLICT_SUFFIX}`
}

function walkResolverBindingConflicts(
  items: readonly FormItem[],
  formValues: Record<string, unknown>,
  namePrefix: string,
): FormItemBindingConflict | undefined {
  for (const item of items) {
    if (!isContainer(item)) continue

    if (item.kind === 'array') {
      const fullName = namePrefix ? `${namePrefix}.${item.name}` : item.name
      const rows = readArrayItemRows(formValues, fullName)
      for (let index = 0; index < rows.length; index += 1) {
        const itemPrefix = `${fullName}.${index}`
        const rowFields = resolveArrayRowFields(item, rows[index], index)
        const bindings = collectActiveFormItemBindings(rowFields, formValues, itemPrefix)
        const conflict = findFormItemBindingConflict(bindings)
        if (conflict) return conflict
        const nested = walkResolverBindingConflicts(rowFields, formValues, itemPrefix)
        if (nested) return nested
      }
      const templateNested = walkResolverBindingConflicts(item.fields, formValues, fullName)
      if (templateNested) return templateNested
      continue
    }

    if (item.kind === 'slot' || item.kind === 'display') continue

    if (item.kind === 'dependent') {
      const conflict = walkResolverBindingConflicts(
        [item.controller, ...item.dependents.fields],
        formValues,
        namePrefix,
      )
      if (conflict) return conflict
      continue
    }

    if (item.kind === 'columns') {
      const conflict = walkResolverBindingConflicts(
        resolveColumnsCollapseSequence(item.columns, item.collapseOrder),
        formValues,
        namePrefix,
      )
      if (conflict) return conflict
      continue
    }

    const conflict = walkResolverBindingConflicts(item.fields, formValues, namePrefix)
    if (conflict) return conflict
  }
  return undefined
}

/** Walks resolver field trees and returns the first active binding conflict in form values. */
export function findResolverFormBindingConflict(
  items: readonly FormItem[],
  formValues: Record<string, unknown>,
): FormItemBindingConflict | undefined {
  return walkResolverBindingConflicts(items, formValues, '')
}

export function formatFormItemMissingBindingDeclarationMessage(qualifiedSlotName: string): string {
  return `${FORM_ITEM_MISSING_BINDING_DECLARATION_PREFIX} "${qualifiedSlotName}". ${FORM_ITEM_BINDING_CONFLICT_SUFFIX}`
}

function walkMissingFormItemBindingDeclaration(
  items: readonly FormItem[],
  formValues: Record<string, unknown>,
  namePrefix: string,
): string | undefined {
  const isVisible = (visibility?: FieldVisibility | null) =>
    !visibility ||
    visibility.visibleWhen(
      resolveDependsOnRelativeValues(visibility.dependsOn, formValues, namePrefix),
    )
  const qualify = (name: string) => (namePrefix ? `${namePrefix}.${name}` : name)

  for (const item of items) {
    if (!isVisible(item.visibility)) continue
    if (!('kind' in item)) continue

    switch (item.kind) {
      case 'group':
      case 'row':
      case 'columns': {
        const missing = walkMissingFormItemBindingDeclaration(
          formContainerChildItems(item),
          formValues,
          namePrefix,
        )
        if (missing) return missing
        break
      }
      case 'dependent': {
        if (!isVisible(item.controller.visibility)) continue
        const visibility = resolveDependentsVisibility(item, item.controller)
        if (!isVisible(visibility)) continue
        const missing = walkMissingFormItemBindingDeclaration(
          item.dependents.fields,
          formValues,
          namePrefix,
        )
        if (missing) return missing
        break
      }
      case 'slot':
        if (isUnderscorePrefixedSlot(item)) break
        if (item.boundNames === undefined && !item.sharedBindingNames?.length) {
          return formatFormItemMissingBindingDeclarationMessage(qualify(item.name))
        }
        break
      case 'array': {
        const fullName = namePrefix ? `${namePrefix}.${item.name}` : item.name
        const rows = readArrayItemRows(formValues, fullName)
        for (let index = 0; index < rows.length; index += 1) {
          const itemPrefix = `${fullName}.${index}`
          const rowFields = resolveArrayRowFields(item, rows[index], index)
          const missing = walkMissingFormItemBindingDeclaration(rowFields, formValues, itemPrefix)
          if (missing) return missing
        }
        const templateMissing = walkMissingFormItemBindingDeclaration(
          item.fields,
          formValues,
          fullName,
        )
        if (templateMissing) return templateMissing
        break
      }
      default:
        break
    }
  }
  return undefined
}

function walkMissingResolverBindingDeclarations(
  items: readonly FormItem[],
  formValues: Record<string, unknown>,
  namePrefix: string,
): string | undefined {
  for (const item of items) {
    if (!isContainer(item)) continue

    if (item.kind === 'array') {
      const fullName = namePrefix ? `${namePrefix}.${item.name}` : item.name
      const rows = readArrayItemRows(formValues, fullName)
      for (let index = 0; index < rows.length; index += 1) {
        const itemPrefix = `${fullName}.${index}`
        const rowFields = resolveArrayRowFields(item, rows[index], index)
        const missing = walkMissingFormItemBindingDeclaration(rowFields, formValues, itemPrefix)
        if (missing) return missing
        const nested = walkMissingResolverBindingDeclarations(rowFields, formValues, itemPrefix)
        if (nested) return nested
      }
      const templateMissing = walkMissingResolverBindingDeclarations(
        item.fields,
        formValues,
        fullName,
      )
      if (templateMissing) return templateMissing
      continue
    }

    if (item.kind === 'slot' || item.kind === 'display') continue

    if (item.kind === 'dependent') {
      const missing = walkMissingResolverBindingDeclarations(
        [item.controller, ...item.dependents.fields],
        formValues,
        namePrefix,
      )
      if (missing) return missing
      continue
    }

    if (item.kind === 'columns') {
      const children = resolveColumnsCollapseSequence(item.columns, item.collapseOrder)
      const missingBinding = walkMissingFormItemBindingDeclaration(children, formValues, namePrefix)
      if (missingBinding) return missingBinding
      const missing = walkMissingResolverBindingDeclarations(children, formValues, namePrefix)
      if (missing) return missing
      continue
    }

    if (item.kind === 'group' || item.kind === 'row') {
      const children = formContainerChildItems(item)
      const missingBinding = walkMissingFormItemBindingDeclaration(children, formValues, namePrefix)
      if (missingBinding) return missingBinding
      const missing = walkMissingResolverBindingDeclarations(children, formValues, namePrefix)
      if (missing) return missing
      continue
    }
  }
  return undefined
}

/** Returns the first visible slot missing `boundNames` or `sharedBindingNames`. */
export function findMissingFormItemBindingDeclaration(
  items: readonly FormItem[],
  formValues: Record<string, unknown>,
  namePrefix = '',
): string | undefined {
  if (namePrefix) {
    return walkMissingFormItemBindingDeclaration(items, formValues, namePrefix)
  }
  return walkMissingResolverBindingDeclarations(items, formValues, '')
}
