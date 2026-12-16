import type { ReactNode } from 'react'

import type { FormShellExternalFooterContent } from '../chrome/form-shell-footer.context'

export type FormShellLayoutMode = 'external' | 'document-sticky' | 'docked' | 'plain'

export type FormShellLayoutInput = {
  /** `Form` `stickyFooter` or `TabbedForm` `stickyChrome` — one sticky axis for layout. */
  sticky: boolean
  documentScroll: boolean
  externalFooter: boolean
}

/**
 * Single precedence chain for docked, document-sticky, external footer, and plain flow.
 * Shells must not re-derive layout mode with local booleans.
 */
export function resolveFormShellLayoutMode({
  sticky,
  documentScroll,
  externalFooter,
}: FormShellLayoutInput): FormShellLayoutMode {
  if (externalFooter) {
    return 'external'
  }
  if (sticky && documentScroll) {
    return 'document-sticky'
  }
  if (sticky) {
    return 'docked'
  }
  return 'plain'
}

export function formShellLayoutFormFlexClassName(mode: FormShellLayoutMode): string | undefined {
  if (mode === 'external' || mode === 'docked') {
    return 'flex min-h-0 flex-1 flex-col'
  }
  return undefined
}

export type BuildFormShellExternalFooterContentOptions = {
  validationSummary?: ReactNode
  validationSummaryPortaled?: boolean
}

export function buildFormShellExternalFooterContent(
  formId: string,
  formError: string | null | undefined,
  footer: ReactNode,
  options?: BuildFormShellExternalFooterContentOptions,
): FormShellExternalFooterContent | null {
  const { validationSummary, validationSummaryPortaled } = options ?? {}
  if (!footer && !formError && !validationSummary && !validationSummaryPortaled) {
    return null
  }
  return {
    formId,
    footer,
    formError: formError ?? null,
    validationSummary,
    validationSummaryPortaled,
  }
}
