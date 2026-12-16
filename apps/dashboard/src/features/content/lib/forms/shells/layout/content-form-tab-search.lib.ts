import type { TabbedFormTab } from '@rpg/ui/form'

export const CONTENT_FORM_TAB_SEARCH_PARAM = 'tab'

export function resolveContentFormTabFromSearch(
  tabs: readonly TabbedFormTab[] | undefined,
  tabParam: string | null,
): string | undefined {
  if (!tabs?.length || !tabParam) return undefined
  return tabs.some((tab) => tab.id === tabParam) ? tabParam : undefined
}

/** URL-driven active tab with fallback to the first tab. */
export function resolveContentFormActiveTabId(
  tabs: readonly TabbedFormTab[] | undefined,
  tabParam: string | null,
): string {
  if (!tabs?.length) return ''
  return resolveContentFormTabFromSearch(tabs, tabParam) ?? tabs[0]!.id
}

export function applyContentFormTabSearchParam(
  params: URLSearchParams,
  nextTabId: string,
  defaultTabId: string,
): URLSearchParams {
  const next = new URLSearchParams(params)
  if (nextTabId === defaultTabId) {
    next.delete(CONTENT_FORM_TAB_SEARCH_PARAM)
  } else {
    next.set(CONTENT_FORM_TAB_SEARCH_PARAM, nextTabId)
  }
  return next
}
