'use client'

import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from '../components/field/primitives/select/select.client'
import { SharedFilterSelectMenu } from './shared-filter-select.client'
import { useFilterChrome } from './filter-chrome.context'
import { getEffectiveFilterValue } from './filter-engine'
import { normalizeFilterSelectChange, resolveSelectCurrentValue } from './filter-bar.lib'
import {
  FilterSelectFieldChrome,
  resolveFilterSelectFieldLayout,
} from './filter-select-field-chrome.client'
import { resolveFilterSelectControlView } from './filter-select-control.lib'
import type { FilterFieldPresentation } from './filter-presentation.lib'
import type { FieldWidth } from '../components/field/anatomy/field-control.variants'
import type {
  FilterFieldId,
  FilterFieldOptionsContext,
  FilterSchema,
  SelectFilterFieldDef,
} from './filter-schema.types'

type FilterSelectControlProps<TData, TState extends Record<string, unknown>> = {
  field: SelectFilterFieldDef<TData, TState, FilterFieldId<TState>>
  controlId: string
  schema: FilterSchema<TData, TState>
  state: TState
  optionsContext?: FilterFieldOptionsContext<TData, TState>
  presentation: Extract<FilterFieldPresentation, { type: 'select' }>
  widthClassName?: string
  fieldWidth?: FieldWidth
  disabled?: boolean
  onValueChange: (
    id: FilterFieldId<TState>,
    value: TState[FilterFieldId<TState>] | undefined,
  ) => void
}

export function FilterSelectControl<TData, TState extends Record<string, unknown>>({
  field: selectField,
  controlId,
  schema,
  state,
  optionsContext,
  presentation,
  widthClassName,
  fieldWidth,
  disabled,
  onValueChange,
}: FilterSelectControlProps<TData, TState>) {
  const chrome = useFilterChrome()
  const rawValue = state[selectField.id]
  const effectiveValue = getEffectiveFilterValue(schema, state, selectField.id)
  const view = resolveFilterSelectControlView({
    field: selectField,
    state,
    optionsContext,
    widthClassName,
    effectiveValue,
    layout: resolveFilterSelectFieldLayout(selectField, {
      selectPresentation: chrome.selectPresentation,
    }),
  })

  const handleValueChange = (nextValue: string) => {
    const normalized = normalizeFilterSelectChange(view.fieldWithOptions, nextValue) as
      | TState[typeof selectField.id]
      | undefined

    const currentValue = resolveSelectCurrentValue(rawValue, effectiveValue)
    if (Object.is(normalized, currentValue)) {
      return
    }

    onValueChange(selectField.id, normalized)
  }

  const menu = (
    <SelectContent>
      <SharedFilterSelectMenu
        options={view.options}
        showAllOption={view.showAllOption}
        allOptionLabel={selectField.allOptionLabel ?? `All ${selectField.label}`}
      />
    </SelectContent>
  )

  if (view.layout === 'floating') {
    return (
      <Select value={view.selectValue} onValueChange={handleValueChange} disabled={disabled}>
        <FilterSelectFieldChrome
          layout="floating"
          presentation={presentation}
          controlId={controlId}
          label={selectField.label}
          populated={view.selectValue.length > 0}
          disabled={disabled}
          fieldWidth={fieldWidth}
        >
          <SelectTrigger
            id={controlId}
            title={view.triggerTitle}
            size={presentation.controlSize}
            sizingLabels={view.sizingLabels}
            className={view.triggerClassName}
          >
            {view.triggerContent != null ? (
              <SelectValue>{view.triggerContent}</SelectValue>
            ) : (
              <SelectValue />
            )}
          </SelectTrigger>
        </FilterSelectFieldChrome>
        {menu}
      </Select>
    )
  }

  return (
    <FilterSelectFieldChrome
      layout={view.layout}
      presentation={presentation}
      controlId={controlId}
      label={selectField.label}
      ariaLabel={selectField.ariaLabel}
      widthClassName={widthClassName}
    >
      <Select value={view.selectValue} onValueChange={handleValueChange} disabled={disabled}>
        <SelectTrigger
          id={controlId}
          aria-label={view.triggerAriaLabel}
          title={view.triggerTitle}
          size={presentation.controlSize}
          sizingLabels={view.sizingLabels}
          className={view.triggerClassName}
        >
          <SelectValue placeholder={selectField.label} />
        </SelectTrigger>
        {menu}
      </Select>
    </FilterSelectFieldChrome>
  )
}
