import type { AreaGeometry } from '@rpg/contracts'

import { AREA_GEOMETRY_FORM_NONE } from '../../../../lib/forms/fields/resolution/area-geometry-form-fields'
import {
  spellAreaOfEffectFromFormValues,
  spellAreaOfEffectToFormValues,
  type SpellFormAreaOfEffect,
} from '../../../lib/spell-area-of-effect-form-values'

export type ResolutionFormAreaOfEffect = SpellFormAreaOfEffect

export const EMPTY_RESOLUTION_AREA_OF_EFFECT: ResolutionFormAreaOfEffect = {
  shape: AREA_GEOMETRY_FORM_NONE,
}

export function resolutionAreaToForm(
  areaOfEffect: AreaGeometry | undefined,
): ResolutionFormAreaOfEffect {
  return spellAreaOfEffectToFormValues(areaOfEffect)
}

export function resolutionAreaFromForm(
  areaOfEffect: ResolutionFormAreaOfEffect | undefined,
): AreaGeometry | undefined {
  return spellAreaOfEffectFromFormValues(areaOfEffect)
}
