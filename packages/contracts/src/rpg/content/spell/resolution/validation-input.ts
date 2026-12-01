import type { z } from 'zod'

import type {
  ResolutionEffect,
  ResolutionOrigin,
  ResolutionTarget,
} from '../../lib/resolution/schema'
import type { ResolutionOutcomeEffect } from '../../lib/resolution/resolution-outcome-effect'
import type { ResolutionOutcomeResult, ResolutionSelectionMode } from '../../../vocab/resolution'
import type { AreaGeometry } from '../../../primitives/area-geometry'

import type { SpellApplicationPattern } from './application-pattern'
import type { SpellResolutionMethod } from '../../lib/resolution/schema'
import type { spellResolutionProgressionSchema } from './progression/schema'

export type SpellResolutionValidationInput = {
  selectionMode: ResolutionSelectionMode
  target?: ResolutionTarget
  origin?: ResolutionOrigin
  areaOfEffect?: AreaGeometry
  method: SpellResolutionMethod
  applicationPattern?: SpellApplicationPattern
  effects: readonly ResolutionEffect[]
  outcomes: readonly {
    result: ResolutionOutcomeResult
    effects?: readonly ResolutionOutcomeEffect[]
  }[]
  progression?: z.infer<typeof spellResolutionProgressionSchema>
}
