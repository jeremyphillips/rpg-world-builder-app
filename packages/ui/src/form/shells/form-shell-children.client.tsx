'use client'

import type { ReactNode } from 'react'

import { cn } from '../../lib/utils'
import { formStickyScrollShellWithDockedFooterClasses } from '../chrome/form-chrome.variants'
import type { FormItem, FormValueSync } from '../field-config'
import { FormFooterRegion, FormShellFieldStack } from './form-shell-field-stack.client'
import { resolveFormShellLayoutMode } from './form-shell-layout.lib'

type FormShellChildrenProps = {
  formId: string
  fields: FormItem[]
  mainContent?: ReactNode
  contentClassName?: string
  scrollBodyClassName?: string
  externalFooter: boolean
  /** `Form` `stickyFooter` or `TabbedForm` `stickyChrome`. */
  sticky: boolean
  documentScroll?: boolean
  formError?: string | null
  validationSummary?: ReactNode
  valueSyncs?: FormValueSync[]
  header: ReactNode
  contentWrapper?: (content: ReactNode) => ReactNode
  footer: ReactNode
  aside?: ReactNode
  actionsBarClassName?: string
  /** Vertical gap between scroll body and footer in plain tabbed layouts (e.g. `space-y-6`). */
  bodyFooterSpacingClassName?: string
}

/** Shared footer/body layout for {@link Form} and {@link TabbedForm}. */
export function FormShellChildren({
  formId,
  fields,
  mainContent,
  contentClassName,
  scrollBodyClassName,
  externalFooter,
  sticky,
  documentScroll = false,
  formError,
  validationSummary,
  valueSyncs,
  header,
  contentWrapper,
  footer,
  aside,
  actionsBarClassName,
  bodyFooterSpacingClassName,
}: FormShellChildrenProps) {
  const layoutMode = resolveFormShellLayoutMode({ sticky, documentScroll, externalFooter })
  const footerSticky = layoutMode === 'docked' || layoutMode === 'document-sticky'
  const dockedShellClass =
    layoutMode === 'docked' ? formStickyScrollShellWithDockedFooterClasses : undefined

  const scrollBody = (
    <FormShellFieldStack
      formId={formId}
      fields={fields}
      mainContent={mainContent}
      contentClassName={contentClassName}
      scrollBodyClassName={scrollBodyClassName}
      layoutMode={layoutMode}
      header={header}
      contentWrapper={contentWrapper}
      valueSyncs={valueSyncs}
    />
  )

  const footerRegion =
    layoutMode === 'external' ? null : (
      <FormFooterRegion
        stickyFooter={footerSticky}
        formError={formError}
        validationSummary={validationSummary}
        footer={footer}
        actionsBarClassName={actionsBarClassName}
        actionsBarPlacement={layoutMode === 'docked' ? 'docked' : 'sticky'}
      />
    )

  const scrollAndFooterInner = (
    <>
      {scrollBody}
      {footerRegion}
    </>
  )

  let scrollAndFooter: ReactNode = scrollAndFooterInner

  if (layoutMode === 'docked' && !aside) {
    scrollAndFooter = <div className={dockedShellClass}>{scrollAndFooterInner}</div>
  } else if (footerRegion) {
    scrollAndFooter = bodyFooterSpacingClassName ? (
      <div className={bodyFooterSpacingClassName}>{scrollAndFooterInner}</div>
    ) : (
      scrollAndFooterInner
    )
  }

  const formColumn = aside ? (
    <div className={cn('ui-tabbed-form__body', dockedShellClass)}>{scrollAndFooter}</div>
  ) : (
    scrollAndFooter
  )

  if (!aside) {
    return formColumn
  }

  return (
    <div className="ui-tabbed-form">
      {formColumn}
      <div className="ui-tabbed-form__aside">{aside}</div>
    </div>
  )
}
