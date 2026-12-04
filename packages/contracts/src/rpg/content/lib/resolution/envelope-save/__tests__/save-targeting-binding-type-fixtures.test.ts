/**
 * Compile-time probes for save targeting binding factories.
 */
import { describe, expectTypeOf, it } from 'vitest'

import type { SaveTargetingBinding } from '../save-targeting-binding'
import {
  SaveTargetingBinding as SaveTargetingBindingClass,
  deathBurstResolutionTargetingBinding,
  monsterSaveTargetingBinding,
} from '../save-targeting-binding'
import { registerSaveMechanicalDescriptors } from '../save-mechanical-descriptors-registration'

registerSaveMechanicalDescriptors()

describe('save targeting binding type fixtures', () => {
  it('anchors compile-time binding factories', () => {
    const trait = deathBurstResolutionTargetingBinding()
    expectTypeOf(trait).toMatchTypeOf<SaveTargetingBinding>()
    expectTypeOf(trait.prefix).toEqualTypeOf<'resolution'>()

    const segmented = monsterSaveTargetingBinding({ familyId: undefined })
    expectTypeOf(segmented.areaMode).toEqualTypeOf<'segmented' | 'areaFromSelf'>()
  })

  it('rejects structural binding assembly at compile time', () => {
    // @ts-expect-error — structural binding objects are not part of the API
    const _structural: SaveTargetingBinding = {
      prefix: 'resolution',
      areaMode: 'segmented',
      subjectNoun: 'monster',
      schemaPaths: ['areaOfEffect'],
      requirementPaths: [],
      areaShapeHint: 'x',
    }
    void _structural
  })

  it('rejects extra factory arguments', () => {
    // @ts-expect-error — mode is not a factory parameter
    monsterSaveTargetingBinding({ familyId: 'breath-weapon', mode: 'segmented' })

    // @ts-expect-error — death burst binding accepts no arguments
    deathBurstResolutionTargetingBinding({ prefix: 'resolution' })
  })

  it('rejects private constructor access', () => {
    // @ts-expect-error — private constructor is not callable
    new SaveTargetingBindingClass({
      prefix: 'resolution',
      areaMode: 'areaFromSelf',
      subjectNoun: 'creature',
      schemaPaths: ['areaOfEffect'],
      requirementPaths: [],
      areaShapeHint: 'x',
    })
  })
})
