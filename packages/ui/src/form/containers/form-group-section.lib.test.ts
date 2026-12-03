import { describe, expect, it } from 'vitest'

import {
  resolveGroupHeadingHintDependsOn,
  resolveGroupSectionDescription,
} from './form-group-section.lib'

describe('resolveGroupSectionDescription', () => {
  it('resolves dynamic hints from form values', () => {
    expect(
      resolveGroupSectionDescription(
        {
          label: 'Attack bonus',
          hint: {
            resolve: {
              dependsOn: ['bonusSource.proficient'],
              hintWhen: (values) =>
                values['bonusSource.proficient'] === true
                  ? 'Includes proficiency bonus'
                  : 'No proficiency bonus',
            },
          },
        },
        { 'bonusSource.proficient': false },
      ),
    ).toBe('No proficiency bonus')
  })

  it('collects dependsOn paths from dynamic group hints', () => {
    expect(
      resolveGroupHeadingHintDependsOn({
        label: 'Attack bonus',
        hint: {
          resolve: { dependsOn: ['bonusSource.proficient'], hintWhen: () => undefined },
        },
      }),
    ).toEqual(['bonusSource.proficient'])
  })
})
