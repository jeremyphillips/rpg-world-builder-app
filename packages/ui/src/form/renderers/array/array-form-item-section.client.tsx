'use client'

import * as React from 'react'

import { FormFieldChromeShell } from '../../context/form-field-chrome-shell.client'
import {
  hasActiveFieldChrome,
  resolveEffectiveFieldChrome,
} from '../../../components/field/anatomy/field-chrome.variants'
import {
  FormSectionContext,
  type FormSectionContextValue,
} from '../../context/form-section.context'
import { buildArraySectionContexts } from '../../containers/form-section-child-context.lib'
import { FieldSeparatorWrapper } from '../../containers/form-conditional.client'
import { useFieldPresentationSize } from '../../context/form-section.context'
import type { ArrayConfig } from '../../field-config'
import { ArrayFieldRenderer } from './array-field-renderer.client'

export interface ArrayFormItemSectionProps {
  item: ArrayConfig
  parentContext: FormSectionContextValue
  idPrefix: string
  namePrefix?: string
  depth: number
}

function ArraySectionChrome({
  wrapSectionChrome,
  arrayFieldChrome,
  children,
}: {
  wrapSectionChrome: boolean
  arrayFieldChrome: ReturnType<typeof resolveEffectiveFieldChrome>
  children: React.ReactNode
}) {
  const arraySize = useFieldPresentationSize()
  if (!wrapSectionChrome) return children
  return (
    <FormFieldChromeShell chrome={arrayFieldChrome} size={arraySize}>
      {children}
    </FormFieldChromeShell>
  )
}

/** Form-item wrapper for `kind: 'array'` — resolves section context and RHF name prefix. */
export function ArrayFormItemSection({
  item,
  parentContext,
  idPrefix,
  namePrefix,
  depth,
}: ArrayFormItemSectionProps) {
  const arrayFieldChrome = resolveEffectiveFieldChrome(
    { chrome: item.fieldChrome },
    {
      fieldChromeCascade: parentContext.fieldChromeCascade,
      fieldChromeSuppressed: Boolean(parentContext.fieldChromeSuppressed),
    },
  )
  const wrapSectionChrome = hasActiveFieldChrome(arrayFieldChrome)

  const arrayContexts = React.useMemo(
    () =>
      buildArraySectionContexts(parentContext, depth, item, {
        sectionChromeActive: wrapSectionChrome,
      }),
    [parentContext, depth, item, wrapSectionChrome],
  )

  const fullArrayName = namePrefix ? `${namePrefix}.${item.name}` : item.name
  const renderer = (
    <ArrayFieldRenderer
      config={item}
      idPrefix={idPrefix}
      fullName={fullArrayName}
      sectionLayout={{ wrapSectionChrome }}
      itemFieldsContext={arrayContexts.body}
      arrayParentContext={parentContext}
    />
  )

  const content = (
    <FormSectionContext.Provider value={arrayContexts.presentation}>
      <ArraySectionChrome wrapSectionChrome={wrapSectionChrome} arrayFieldChrome={arrayFieldChrome}>
        {renderer}
      </ArraySectionChrome>
    </FormSectionContext.Provider>
  )

  return <FieldSeparatorWrapper separator={item.separator}>{content}</FieldSeparatorWrapper>
}
