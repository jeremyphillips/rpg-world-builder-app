'use client'

import { disableFormItems } from '../../../../config/disable-form-items.lib'
import * as React from 'react'

import { ArrayFieldContext } from '../../../../context/array-field.context'
import { ArrayItemPresentationContext } from '../../../../context/array-item-presentation.context'
import { FormSectionContext } from '../../../../context/form-section.context'
import type { ArrayConfig } from '../../../../field-config'
import { NestedFormItems } from '../../../../containers/form-item-node.client'
import {
  collectActiveFormItemBindings,
  findFormItemBindingConflict,
  findMissingFormItemBindingDeclaration,
  formatFormItemBindingConflictMessage,
} from '../../../../config/form-item-visibility.lib'
import { arrayItemIssueSummaryClasses } from '../issues/array-item-issue.variants'
import { resolveArrayRowFields } from '../../../../config/array/array-resolve-fields.lib'
import { arrayItemHasVisibleBodyFields } from '../../../../config/array/array-item-visible-body.lib'

function ArrayItemBindingAlert({ diagnostic }: { diagnostic: string }) {
  React.useEffect(() => {
    console.error(diagnostic)
  }, [diagnostic])

  return (
    <p
      role="alert"
      aria-live="polite"
      className={arrayItemIssueSummaryClasses({ placement: 'rowAlert' })}
      data-array-item-binding-conflict
    >
      This section could not be loaded. Refresh and try again.
    </p>
  )
}

export function renderArrayFieldItemFieldsNode(options: {
  config: ArrayConfig
  idPrefix: string
  itemPrefix: string
  index: number
  itemBodyStackClasses: string
  suppressFieldErrorText: boolean
  presentationRowSummaryId: string
  arrayContext: React.ComponentProps<typeof ArrayFieldContext.Provider>['value']
  arrayItemFieldContext: React.ComponentProps<typeof FormSectionContext.Provider>['value']
  itemValues: Record<string, unknown>
  bindingValues: Record<string, unknown>
}): { fieldsNode: React.ReactNode; itemBody: React.ReactNode | undefined } {
  const resolvedFields = options.config.item?.renderRowVariantFields
    ? resolveArrayRowFields(options.config, options.itemValues, options.index)
    : options.config.fields
  const fields = options.config.disabled ? disableFormItems(resolvedFields) : resolvedFields
  if (options.arrayItemFieldContext.enforceUniqueFieldBindings) {
    const missingDeclaration = findMissingFormItemBindingDeclaration(
      fields,
      options.bindingValues,
      options.itemPrefix,
    )
    if (missingDeclaration) {
      const fieldsNode = <ArrayItemBindingAlert diagnostic={missingDeclaration} />
      return { fieldsNode, itemBody: fieldsNode }
    }
    const bindings = collectActiveFormItemBindings(
      fields,
      options.bindingValues,
      options.itemPrefix,
    )
    const conflict = findFormItemBindingConflict(bindings)
    if (conflict) {
      const fieldsNode = (
        <ArrayItemBindingAlert
          diagnostic={formatFormItemBindingConflictMessage(conflict, 'array-item')}
        />
      )
      return { fieldsNode, itemBody: fieldsNode }
    }
  }
  const fieldsNode = (
    <ArrayItemPresentationContext.Provider
      value={{
        suppressFieldErrorText: options.suppressFieldErrorText,
        rowSummaryId: options.presentationRowSummaryId,
      }}
    >
      <ArrayFieldContext.Provider value={options.arrayContext}>
        <FormSectionContext.Provider value={options.arrayItemFieldContext}>
          <div className={options.itemBodyStackClasses}>
            <NestedFormItems
              items={fields}
              idPrefix={options.idPrefix}
              namePrefix={options.itemPrefix}
              depth={1}
            />
          </div>
        </FormSectionContext.Provider>
      </ArrayFieldContext.Provider>
    </ArrayItemPresentationContext.Provider>
  )

  const itemBody = arrayItemHasVisibleBodyFields(fields, options.itemValues)
    ? fieldsNode
    : undefined

  return { fieldsNode, itemBody }
}
