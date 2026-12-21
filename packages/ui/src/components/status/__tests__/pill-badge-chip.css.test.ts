import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const statusDir = join(dirname(fileURLToPath(import.meta.url)), '..')
const stylesDir = join(dirname(fileURLToPath(import.meta.url)), '../../../styles')

function readUtilityBlock(css: string, utilityName: string): string {
  const start = css.indexOf(`@utility ${utilityName}`)
  expect(start).toBeGreaterThan(-1)
  const next = css.indexOf('@utility', start + 1)
  return next === -1 ? css.slice(start) : css.slice(start, next)
}

function expectSurfaceRelativeNeutralBorderMix(block: string): void {
  expect(block).toContain('color-mix')
  expect(block).toContain('in oklch')
  expect(block).toContain('var(--foreground)')
  expect(block).toContain('var(--mix-border-default)')
  expect(block).toContain('var(--surface-current)')
}

describe('pill and badge surfaces', () => {
  const pillCss = readFileSync(join(statusDir, 'pill.css'), 'utf8')
  const badgeCss = readFileSync(join(statusDir, 'badge.css'), 'utf8')
  const chipCss = readFileSync(join(statusDir, 'chip.css'), 'utf8')
  const uiBorderCss = readFileSync(join(statusDir, '../border-strength/ui-border.css'), 'utf8')
  const surfaceUtilitiesCss = readFileSync(
    join(stylesDir, 'surface-relative-chrome.utilities.css'),
    'utf8',
  )
  it('matches border-semantic-neutral-border mix ingredients (surface-relative at use time)', () => {
    const utilityBlock = readUtilityBlock(surfaceUtilitiesCss, 'border-semantic-neutral-border')
    expectSurfaceRelativeNeutralBorderMix(utilityBlock)

    expectSurfaceRelativeNeutralBorderMix(uiBorderCss)
    expect(badgeCss).toContain('--ui-pill-border: var(--ui-border-color)')
    expect(badgeCss).not.toContain('--color-semantic-neutral-border')
    expect(pillCss).toContain('--ui-pill-bg: transparent')
    expect(pillCss).toContain('--ui-pill-border: transparent')
    expect(pillCss).toContain('color: var(--ui-pill-fg, inherit)')
  })

  it('keeps badge and chip size heights on their own modifiers', () => {
    expect(badgeCss).toContain('.ui-badge--sm')
    expect(badgeCss).toContain('height: 1.375rem; /* 22px */')
    expect(badgeCss).toContain('font-size: var(--text-fine-xs);')
    expect(badgeCss).toContain('.ui-badge--md')
    expect(badgeCss).toContain('height: 1.625rem; /* 26px */')
    expect(badgeCss).toContain('font-size: var(--text-xs);')
    expect(badgeCss).toContain('.ui-badge--lg')
    expect(badgeCss).toContain('height: 2rem; /* 32px */')
    expect(badgeCss).toContain('font-size: var(--text-sm);')
    expect(badgeCss).not.toContain('.ui-compact-label')
    expect(pillCss).not.toContain('height:')
  })

  it('applies the surface-relative neutral border mix on each neutral appearance modifier', () => {
    const sharedNeutralBorder = badgeCss.match(
      /\.ui-badge--outline-neutral,\s*\n\s*\.ui-badge--soft-neutral,\s*\n\s*\.ui-badge--strong-neutral\s*\{[^}]+\}/,
    )?.[0]
    expect(sharedNeutralBorder).toBeDefined()
    expectSurfaceRelativeNeutralBorderMix(sharedNeutralBorder!)
    expect(sharedNeutralBorder).toContain('--ui-border-color:')

    for (const modifier of [
      'ui-badge--outline-neutral',
      'ui-badge--soft-neutral',
      'ui-badge--strong-neutral',
    ]) {
      const block = badgeCss.match(new RegExp(`\\.${modifier}\\s*\\{[^}]+\\}`, 'g'))
      const individualBlock = block?.find((candidate) =>
        candidate.includes('--ui-pill-border: var(--ui-border-color)'),
      )
      expect(individualBlock, modifier).toBeDefined()
    }
  })

  it('folds removable chip border mix and standalone focus onto semantic selectors', () => {
    const removable = chipCss.match(/\.ui-chip--removable\s*\{[^}]+\}/)?.[0]
    expect(removable).toBeDefined()
    expectSurfaceRelativeNeutralBorderMix(removable!)
    expect(removable).toContain('--ui-pill-border: var(--ui-border-color)')

    expect(chipCss).toMatch(
      /\.ui-chip--interactive:focus-visible\s*\{[^}]*box-shadow:\s*var\(--ui-focus-ring-standalone\)/,
    )
    expect(chipCss).toMatch(
      /\.ui-chip__remove:focus-visible\s*\{[^}]*box-shadow:\s*var\(--ui-focus-ring-standalone\)/,
    )
  })
})
