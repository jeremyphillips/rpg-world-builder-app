import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { evaluateGalleryCheck } from '../../../storybook/form-composition-geometry'
import {
  HEADING_LEAK_NEGATIVE_CHECKS,
  HeadingLeakNegativeFixture,
} from '../../../stories/form-composition-gallery/form-composition-heading-leak-negative'
import {
  PEER_DISPLAY_NEGATIVE_CHECKS,
  PeerDisplayNegativeFixture,
} from '../../../stories/form-composition-gallery/form-composition-peer-display-negative'
import { FormHeadingRow } from './form-heading-row.client'

describe('form heading row guards', () => {
  it('keeps heading-row anatomy inside the primitive boundary', () => {
    const { container } = render(
      <FormHeadingRow
        headingScale="field"
        nameCluster={<span>Movement</span>}
        actions={<button type="button">Remove</button>}
        hint={<span>Hint copy</span>}
      />,
    )

    const row = container.querySelector('.ui-form-heading-row')
    expect(row).toBeTruthy()
    expect(row?.querySelector('.ui-form-heading-row__body')).toBeTruthy()
    expect(row?.querySelector('.ui-form-heading-row__name-column')).toBeTruthy()
    const hint = row?.querySelector('.ui-form-heading-row__hint')
    expect(hint).toHaveTextContent('Hint copy')
    expect(row?.querySelectorAll('.ui-form-heading-row__hint')).toHaveLength(1)
    expect(row).toHaveClass('ui-form-heading-row--stacked-hint')
  })

  it('negative leak fixture fails contract checks (different markup than FormHeadingRow)', () => {
    const { container } = render(<HeadingLeakNegativeFixture width={480} />)
    const fixture = container.firstElementChild
    expect(fixture).toBeTruthy()

    const results = HEADING_LEAK_NEGATIVE_CHECKS.map((check) =>
      evaluateGalleryCheck(fixture!, check),
    )
    expect(results.some((result) => !result.pass)).toBe(true)
    const bodySpan = results.find((result) => result.kind === 'spansWidth')
    expect(bodySpan?.pass, bodySpan?.detail).toBe(false)
  })

  it('legacy peer display fixture fails message-region gap contracts', () => {
    const { container } = render(<PeerDisplayNegativeFixture width={480} />)
    const fixture = container.querySelector('[data-gallery-fixture]')
    expect(fixture).toBeTruthy()

    const results = PEER_DISPLAY_NEGATIVE_CHECKS.map((check) => ({
      id: check.id,
      ...evaluateGalleryCheck(fixture!, check),
    }))
    expect(results.some((result) => !result.pass)).toBe(true)
    const controlToMeta = results.find((result) => result.id === 'control-to-meta')
    expect(controlToMeta?.pass, controlToMeta?.detail).toBe(false)
  })
})
