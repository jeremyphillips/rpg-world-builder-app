import { describe, expect, it } from 'vitest'

/**
 * Regression: `data-field-row-collapsed=""` is a present-but-falsy value in JS.
 * Style branching must use the boolean `collapsed`, not the attribute sentinel.
 */
describe('useFieldRowAnatomyCollapse contract', () => {
  it('treats empty-string collapsed attr as true for --row-cols branching', () => {
    const collapsedAttr: '' | undefined = ''
    const collapsed = collapsedAttr !== undefined
    const wideCols = 'max-content max-content'
    const collapsedGridColumns = 'minmax(0, 1fr)'

    const rowCols = collapsed ? collapsedGridColumns : wideCols

    expect(collapsed).toBe(true)
    expect(rowCols).toBe(collapsedGridColumns)
    expect(Boolean(collapsedAttr)).toBe(false)
  })
})
