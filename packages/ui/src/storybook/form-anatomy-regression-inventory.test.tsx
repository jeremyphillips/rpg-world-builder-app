/**
 * @vitest-environment jsdom
 */
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  CROSS_PHASE_NEGATIVE_CHECKS,
  CrossPhaseNegativeFixture,
} from '../stories/form-composition-gallery/form-composition-cross-phase-negative'
import {
  HEADING_LEAK_NEGATIVE_CHECKS,
  HeadingLeakNegativeFixture,
} from '../stories/form-composition-gallery/form-composition-heading-leak-negative'
import {
  PARTICIPATION_FAKE_CONTROL_NEGATIVE_CHECKS,
  ParticipationFakeControlNegativeFixture,
} from '../stories/form-composition-gallery/form-composition-participation-fake-control-negative'
import {
  PEER_DISPLAY_NEGATIVE_CHECKS,
  PeerDisplayNegativeFixture,
} from '../stories/form-composition-gallery/form-composition-peer-display-negative'
import { evaluateGalleryCheck } from './form-composition-geometry'
import { FORM_ANATOMY_REGRESSION_GUARDS } from './form-anatomy-regression-inventory'

type NegativeCase = {
  name: string
  render: () => HTMLElement | Element | null
  checks: typeof HEADING_LEAK_NEGATIVE_CHECKS
  failingCheckId?: string
}

const GALLERY_NEGATIVES: NegativeCase[] = [
  {
    name: 'heading-leak',
    render: () => {
      const { container } = render(<HeadingLeakNegativeFixture width={480} />)
      return container.firstElementChild
    },
    checks: HEADING_LEAK_NEGATIVE_CHECKS,
    failingCheckId: 'body-spans-group',
  },
  {
    name: 'peer-display',
    render: () => {
      const { container } = render(<PeerDisplayNegativeFixture width={480} />)
      return container.querySelector('[data-gallery-fixture]')
    },
    checks: PEER_DISPLAY_NEGATIVE_CHECKS,
    failingCheckId: 'control-to-meta',
  },
  {
    name: 'participation-fake-control',
    render: () => {
      const { container } = render(<ParticipationFakeControlNegativeFixture width={480} />)
      return container.firstElementChild
    },
    checks: PARTICIPATION_FAKE_CONTROL_NEGATIVE_CHECKS,
    failingCheckId: 'no-fake-control-band',
  },
  {
    name: 'cross-phase',
    render: () => {
      const { container } = render(<CrossPhaseNegativeFixture width={480} />)
      return container.firstElementChild
    },
    checks: CROSS_PHASE_NEGATIVE_CHECKS,
    failingCheckId: 'copy-body-spans-group',
  },
]

describe('form anatomy regression inventory', () => {
  it('lists every Phase 1–5 UI guard with a negative fixture path', () => {
    expect(FORM_ANATOMY_REGRESSION_GUARDS.length).toBeGreaterThanOrEqual(8)
    for (const entry of FORM_ANATOMY_REGRESSION_GUARDS) {
      expect(entry.guardId).toBeTruthy()
      expect(entry.enforcement).toMatch(/\.(test\.|stories\.|test-runner\.ts)/)
      expect(entry.negativeFixture.length).toBeGreaterThan(0)
    }
  })

  it.each(GALLERY_NEGATIVES.map((entry) => [entry.name, entry] as const))(
    'gallery negative %s fails at least one contract check',
    (_name, entry) => {
      const root = entry.render()
      expect(root).toBeTruthy()

      const results = entry.checks.map((check) => ({
        id: check.id,
        ...evaluateGalleryCheck(root!, check),
      }))
      expect(results.some((result) => !result.pass)).toBe(true)
      if (entry.failingCheckId) {
        const targeted = results.find((result) => result.id === entry.failingCheckId)
        expect(targeted?.pass, targeted?.detail).toBe(false)
      }
    },
  )
})
