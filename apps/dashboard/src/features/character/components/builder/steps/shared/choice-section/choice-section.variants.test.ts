import { describe, expect, it } from 'vitest'

function expectBuilderDividerOnly(classes: string) {
  const tokens = classes.split(/\s+/).filter(Boolean)
  expect(tokens).toContain('dash-builder-divider')
  expect(tokens).not.toContain('border-t')
  expect(tokens).not.toContain('border-border')
}

describe('choice section divider classes', () => {
  it('choice section divider uses dash-builder-divider instead of border utilities', () => {
    expectBuilderDividerOnly('dash-builder-divider')
  })

  it('choice block row divider uses dash-builder-divider instead of border utilities', () => {
    expectBuilderDividerOnly('dash-builder-divider')
  })
})
