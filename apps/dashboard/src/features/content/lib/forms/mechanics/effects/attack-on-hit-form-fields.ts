import type { ArrayConfig } from '@rpg/ui/form'

import { EFFECT_ON_HIT_HINT, EFFECT_ON_HIT_LEGEND } from '../../../effects/effect-authoring-copy'
import type { ContentFormCtx } from '../../registry/content-form-registry'
import { orderedEffectFormFields } from './ordered-effect-form-fields'

export function attackOnHitFormFields(ctx: ContentFormCtx): ArrayConfig {
  return orderedEffectFormFields({
    ctx,
    arrayName: 'onHit.effects',
    heading: { label: EFFECT_ON_HIT_LEGEND, hint: EFFECT_ON_HIT_HINT },
  })
}
