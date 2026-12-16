/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest'

import { runFormCompositionGeometry } from './form-composition-geometry'

describe('form composition geometry vacuous-pass guard', () => {
  it('fails when a story canvas has no fixtures or checks', async () => {
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { ready: Promise.resolve() },
    })
    const canvas = document.createElement('div')
    document.body.appendChild(canvas)

    const report = await runFormCompositionGeometry(canvas)
    document.body.removeChild(canvas)

    expect(report.fixtures).toBe(0)
    expect(report.failures).toBeGreaterThan(0)
    expect(
      report.results.some((result) => result.check === 'vacuous-pass-guard' && !result.pass),
    ).toBe(true)
  })
})
