import { describe, expect, it } from 'vitest'

import {
  formShellLayoutFormFlexClassName,
  resolveFormShellLayoutMode,
} from './form-shell-layout.lib'

describe('resolveFormShellLayoutMode', () => {
  it('prefers external footer over document scroll and docked sticky', () => {
    expect(
      resolveFormShellLayoutMode({
        sticky: true,
        documentScroll: true,
        externalFooter: true,
      }),
    ).toBe('external')
  })

  it('selects document-sticky when sticky and documentScroll without external footer', () => {
    expect(
      resolveFormShellLayoutMode({
        sticky: true,
        documentScroll: true,
        externalFooter: false,
      }),
    ).toBe('document-sticky')
  })

  it('selects docked when sticky without document scroll or external footer', () => {
    expect(
      resolveFormShellLayoutMode({
        sticky: true,
        documentScroll: false,
        externalFooter: false,
      }),
    ).toBe('docked')
  })

  it('selects plain when sticky is off and external footer is off', () => {
    expect(
      resolveFormShellLayoutMode({
        sticky: false,
        documentScroll: false,
        externalFooter: false,
      }),
    ).toBe('plain')
  })

  it('does not treat documentScroll alone as document-sticky without sticky', () => {
    expect(
      resolveFormShellLayoutMode({
        sticky: false,
        documentScroll: true,
        externalFooter: false,
      }),
    ).toBe('plain')
  })

  it('maps flex shell classes for external and docked modes only', () => {
    expect(formShellLayoutFormFlexClassName('external')).toContain('flex-1')
    expect(formShellLayoutFormFlexClassName('docked')).toContain('flex-1')
    expect(formShellLayoutFormFlexClassName('document-sticky')).toBeUndefined()
    expect(formShellLayoutFormFlexClassName('plain')).toBeUndefined()
  })
})
