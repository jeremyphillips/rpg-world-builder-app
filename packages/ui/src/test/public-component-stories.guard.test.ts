import { describe, expect, it } from 'vitest'

import {
  componentHasStory,
  listPublicUiComponents,
  relativeUiPath,
} from './public-component-inventory'

describe('public UI component stories', () => {
  it('gives every public @rpg/ui component a CSF3 story', () => {
    const missing = listPublicUiComponents()
      .filter((component) => !componentHasStory(component))
      .map((component) => `${component.exportName} (${relativeUiPath(component.sourceFile)})`)
    expect(missing).toEqual([])
  })

  it('flags a public component fixture with no story', () => {
    expect(
      componentHasStory(
        { exportName: 'MissingFixtureCard', sourceFile: '/tmp/missing-fixture-card.tsx' },
        [],
      ),
    ).toBe(false)
  })
})
