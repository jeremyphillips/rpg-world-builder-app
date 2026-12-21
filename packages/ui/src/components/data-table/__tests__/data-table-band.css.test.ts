import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const uiDir = dirname(fileURLToPath(import.meta.url))
const dataTableCss = readFileSync(join(uiDir, '../data-table.css'), 'utf8')

describe('data-table band CSS', () => {
  it('drives row and sticky actions from --ui-data-table-row-bg', () => {
    expect(dataTableCss).toContain('--ui-data-table-row-bg')
    expect(dataTableCss).toContain('.ui-data-table__actions:is(td)')
    expect(dataTableCss).not.toContain('--row-hover-bg')
  })

  it('keeps unavailable wash above hover and selected', () => {
    expect(dataTableCss).toMatch(
      /\.ui-data-table__row--unavailable\[data-state='selected'\][\s\S]*--warning-faint/,
    )
  })

  it('folds default border mix onto select and actions columns', () => {
    expect(dataTableCss).toMatch(
      /\.ui-data-table__select[\s\S]*--mix-border-default[\s\S]*border-inline-end-color: var\(--ui-border-color\)/,
    )
    expect(dataTableCss).toMatch(
      /\.ui-data-table__actions[\s\S]*--mix-border-default[\s\S]*border-inline-start-color: var\(--ui-border-color\)/,
    )
    expect(dataTableCss).toContain('.ui-data-table__select:is(th)')
    expect(dataTableCss).toContain('.ui-data-table__actions:is(th)')
  })

  it('owns table wrap, thumbnail, filter region, and utility band surfaces', () => {
    expect(dataTableCss).toContain('.ui-data-table__table-wrap')
    expect(dataTableCss).toContain('box-shadow: var(--shadow-surface-raised)')
    expect(dataTableCss).toContain('.ui-data-table__image')
    expect(dataTableCss).toContain('.ui-data-table__filter-region')
    expect(dataTableCss).toContain('--surface-current: var(--surface-subtle)')
    expect(dataTableCss).toContain('--surface-current: var(--background)')
    expect(dataTableCss).toContain('--surface-current: var(--surface-strong)')
    expect(dataTableCss).toContain('.ui-data-table__utility-actions')
    expect(dataTableCss).toContain('border-bottom-width: 1px')
    expect(dataTableCss).toContain('border-bottom-style: solid')
    expect(dataTableCss).toContain('border-bottom-color: var(--ui-border-color)')
    expect(dataTableCss).not.toContain('var(--border)')
  })
})
