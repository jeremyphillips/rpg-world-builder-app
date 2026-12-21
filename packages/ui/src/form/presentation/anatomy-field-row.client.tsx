'use client'

import * as React from 'react'

import { FieldRowAnatomyProvider } from '../../components/field/anatomy/field-row-anatomy.context'
import { resolveFieldRowAnatomyPresentation } from '../../components/field/anatomy/field-row-anatomy.variants'
import { useFieldRowAnatomyCollapse } from '../../components/field/anatomy/use-field-row-anatomy-collapse.client'
import { FieldRowDivider } from '../../components/field/groups/field-row-divider.client'
import { FieldRow } from '../../components/field/groups/field-row'
import { cn } from '../../lib/utils'
import { FieldNode } from '../containers/form-conditional.client'
import { resolveRowFieldWidths } from '../config/resolve-row-field-widths.lib'
import {
  useFormSectionContext,
  useFormSectionRhythm,
  type FormSectionContextValue,
} from '../context/form-section.context'
import type { FieldRowDivider as FieldRowDividerConfig, RowFieldItem } from '../field-config'
import { isRowSlotItem, resolveFieldConfigPrimaryName } from '../field-config'
import { SlotFormItemSection } from '../renderers/fields/slot-field-renderer.client'

export interface AnatomyFieldRowProps {
  fields: readonly RowFieldItem[]
  gap?: 'form' | 'compact'
  fieldDivider?: FieldRowDividerConfig
  className?: string
  idPrefix: string
  namePrefix?: string
  /** Section context for slot children — defaults to the current section context. */
  parentContext?: FormSectionContextValue
  depth?: number
}

/**
 * Shared anatomy-grid row for schema `kind: 'row'` sections and compact array inline rows.
 * Column tracks and subgrid participation match {@link resolveFieldRowAnatomyPresentation}.
 */
export function AnatomyFieldRow({
  fields,
  gap = 'form',
  fieldDivider,
  className,
  idPrefix,
  namePrefix,
  parentContext,
  depth = 0,
}: AnatomyFieldRowProps) {
  const sectionContext = useFormSectionContext()
  const slotParentContext = parentContext ?? sectionContext
  const rhythm = useFormSectionRhythm()
  const useFieldDivider = fieldDivider?.variant === 'pipe'
  const presentation = resolveFieldRowAnatomyPresentation(resolveRowFieldWidths(fields), gap, {
    fieldDivider: useFieldDivider,
    rhythm,
  })
  const {
    ref: fieldRowCollapseRef,
    collapsed: fieldRowCollapsed,
    'data-field-row-collapsed': fieldRowCollapsedAttr,
  } = useFieldRowAnatomyCollapse(presentation.collapseMinWidth)
  const collapsedGridColumns = 'minmax(0, 1fr)'

  return (
    <FieldRowAnatomyProvider>
      <FieldRow
        ref={fieldRowCollapseRef}
        layout="anatomy-grid"
        gap={gap}
        className={cn(presentation.className, className)}
        style={
          {
            ...presentation.style,
            '--field-row-cols': fieldRowCollapsed
              ? collapsedGridColumns
              : (presentation.style as Record<string, string | number | undefined>)[
                  '--field-row-cols'
                ],
          } as React.CSSProperties
        }
        data-field-row-collapsed={fieldRowCollapsedAttr}
      >
        {fields.map((field, index) => {
          const fieldKey = isRowSlotItem(field)
            ? namePrefix
              ? `${namePrefix}.${field.name}`
              : field.name
            : namePrefix
              ? `${namePrefix}.${resolveFieldConfigPrimaryName(field)}`
              : resolveFieldConfigPrimaryName(field)

          const fieldNode = isRowSlotItem(field) ? (
            <SlotFormItemSection
              key={fieldKey}
              item={field}
              parentContext={slotParentContext}
              depth={depth}
              idPrefix={idPrefix}
              namePrefix={namePrefix}
            />
          ) : (
            <FieldNode key={fieldKey} config={field} idPrefix={idPrefix} namePrefix={namePrefix} />
          )

          if (index === 0 || !useFieldDivider) {
            return fieldNode
          }

          return (
            <React.Fragment key={`${fieldKey}-with-divider`}>
              <FieldRowDivider tone={fieldDivider.tone} rhythm={rhythm} />
              {fieldNode}
            </React.Fragment>
          )
        })}
      </FieldRow>
    </FieldRowAnatomyProvider>
  )
}
