'use client'

import * as React from 'react'

import type { TabbedFormTab } from './tabbed-form-panels.lib'

export type TabbedFormChromeContextValue = {
  formId: string
  tabs: TabbedFormTab[]
  activeTabId: string
  /**
   * Validation-directed tab selection. Does not run leave guards or cancel
   * pending invalid-submit focus requests.
   */
  setActiveTabId: (tabId: string) => void
}

export const TabbedFormChromeContext = React.createContext<TabbedFormChromeContextValue | null>(
  null,
)

export function useTabbedFormChrome(): TabbedFormChromeContextValue | null {
  return React.useContext(TabbedFormChromeContext)
}
