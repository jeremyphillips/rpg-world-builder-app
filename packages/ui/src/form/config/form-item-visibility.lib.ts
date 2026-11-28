import {
  isFieldVisible,
  resolveDependentsVisibility,
  resolveFieldConfigBoundNames,
  type FieldConfig,
  type FieldVisibility,
  type FormItem,
  type RowConfig,
} from '../field-config'
import { resolveDependsOnRelativeValues } from './form-depends-on.lib'
import { resolveColumnsCollapseSequence } from './form-columns-collapse.lib'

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

type ActiveFormItemBinding = { path: string; kind: 'field' | 'array' | 'shared'; region?: string }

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

  const fieldBinding = (name: string): ActiveFormItemBinding => ({
    path: qualify(name),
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
        if (!item.boundNames && !item.sharedBindingNames?.length) {
          throw new Error(`Missing detail slot binding declaration for "${qualify(item.name)}"`)
        }
        return [
          ...(item.boundNames ?? []).map(fieldBinding),
          ...(item.sharedBindingNames ?? []).map((name) => ({
            path: qualify(name),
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
): { owner: T; binding: T } | undefined {
  const previousBindings: T[] = []
  for (const binding of bindings) {
    const owner = previousBindings.find((previous) => bindingsOverlap(previous, binding))
    if (owner) return { owner, binding }
    previousBindings.push(binding)
  }
  return undefined
}
