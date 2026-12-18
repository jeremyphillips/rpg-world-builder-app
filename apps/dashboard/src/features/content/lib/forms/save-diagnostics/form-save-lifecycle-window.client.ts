/**
 * Browser helper for Form dirty validation QA — enable before exercising Save in Playwright.
 */
import {
  FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY,
  FORM_SAVE_LIFECYCLE_WINDOW_KEY,
} from './form-save-lifecycle.types'

declare global {
  interface Window {
    [FORM_SAVE_LIFECYCLE_WINDOW_KEY]?: {
      getRecords: () => unknown[]
      clear: () => void
      enable: () => void
    }
    [FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY]?: boolean
  }
}

/** Turns on save lifecycle capture for this tab (requires a dev build). */
export function enableFormSaveLifecycleWindowProbe(): void {
  if (typeof window === 'undefined') return
  window[FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY] = true
  window[FORM_SAVE_LIFECYCLE_WINDOW_KEY]?.enable?.()
}
