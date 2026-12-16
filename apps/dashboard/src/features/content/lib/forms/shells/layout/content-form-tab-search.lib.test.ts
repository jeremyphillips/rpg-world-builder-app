import { describe, expect, it } from 'vitest'

import {
  CONTENT_FORM_TAB_SEARCH_PARAM,
  applyContentFormTabSearchParam,
  resolveContentFormActiveTabId,
  resolveContentFormTabFromSearch,
} from './content-form-tab-search.lib'

describe('resolveContentFormTabFromSearch', () => {
  it('returns a matching tab id from search params', () => {
    const tabs = [
      { id: 'details', label: 'Details', fields: [] },
      { id: 'subclasses', label: 'Subclasses', fields: [] },
    ]
    expect(resolveContentFormTabFromSearch(tabs, 'subclasses')).toBe('subclasses')
    expect(resolveContentFormTabFromSearch(tabs, 'missing')).toBeUndefined()
    expect(CONTENT_FORM_TAB_SEARCH_PARAM).toBe('tab')
  })

  it('falls back to the first tab for active tab resolution', () => {
    const tabs = [
      { id: 'details', label: 'Details', fields: [] },
      { id: 'subclasses', label: 'Subclasses', fields: [] },
    ]
    expect(resolveContentFormActiveTabId(tabs, null)).toBe('details')
    expect(resolveContentFormActiveTabId(tabs, 'subclasses')).toBe('subclasses')
    expect(resolveContentFormActiveTabId(tabs, 'missing')).toBe('details')
  })
})

describe('applyContentFormTabSearchParam', () => {
  it('sets or removes the tab search param relative to the default tab', () => {
    const base = new URLSearchParams('tab=subclasses&foo=bar')
    expect(applyContentFormTabSearchParam(base, 'details', 'details').toString()).toBe('foo=bar')
    expect(applyContentFormTabSearchParam(base, 'subclasses', 'details').toString()).toBe(
      'tab=subclasses&foo=bar',
    )
    expect(applyContentFormTabSearchParam(base, 'extra', 'details').toString()).toBe(
      'tab=extra&foo=bar',
    )
  })
})
