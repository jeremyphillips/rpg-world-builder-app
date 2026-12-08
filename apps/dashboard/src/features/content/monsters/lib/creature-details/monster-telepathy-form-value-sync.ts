import { TELEPATHY_MILE_FEET } from '@rpg/contracts'
import type { FormValueSync } from '@rpg/ui/form'

import {
  telepathyRangeFromFeet,
  type TelepathyRangeUnit,
} from '../../../lib/forms/fields/content-sense-range-form-fields'

const TELEPATHY_FEET_PATH = 'communication.telepathy'
const TELEPATHY_UNIT_PATH = 'communication.telepathyUnit'

type CommunicationDraft = {
  telepathy?: number
  telepathyUnit?: TelepathyRangeUnit
}

function readCommunication(values: Record<string, unknown>): CommunicationDraft | undefined {
  const communication = values.communication
  if (!communication || typeof communication !== 'object') return undefined
  return communication as CommunicationDraft
}

export function buildMonsterTelepathyFormValueSyncs(): FormValueSync[] {
  return [
    {
      dependsOn: [TELEPATHY_UNIT_PATH, TELEPATHY_FEET_PATH],
      apply: (values, changedKeys) => {
        const communication = readCommunication(values)
        if (!communication) return undefined

        const unit = communication.telepathyUnit ?? 'ft'
        const telepathy = communication.telepathy

        if (changedKeys.includes(TELEPATHY_UNIT_PATH)) {
          if (unit === 'mile') {
            if (telepathy === TELEPATHY_MILE_FEET) return undefined
            return {
              communication: {
                ...communication,
                telepathy: TELEPATHY_MILE_FEET,
              },
            }
          }
          if (unit === 'ft' && telepathy === TELEPATHY_MILE_FEET) {
            return {
              communication: {
                ...communication,
                telepathy: undefined,
              },
            }
          }
          return undefined
        }

        if (!changedKeys.includes(TELEPATHY_FEET_PATH)) return undefined

        const derivedUnit = telepathyRangeFromFeet(
          typeof telepathy === 'number' ? telepathy : undefined,
        ).unit
        if (derivedUnit === unit) return undefined

        return {
          communication: {
            ...communication,
            telepathyUnit: derivedUnit,
          },
        }
      },
    },
  ]
}
