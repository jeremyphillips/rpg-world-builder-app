import { z } from 'zod'

import { createMechanicalDefinition } from '../preset-family/define-family'

const emptyMechanicalSchemas = {
  publishSchema: z.object({}).strict(),
  draftSchema: z.object({}).strict(),
}

export const multiattackMechanicalDefinition = createMechanicalDefinition({
  namespace: 'monster-action',
  id: 'multiattack',
  label: 'Multiattack',
  schemas: emptyMechanicalSchemas,
  acquisitionTarget: { definition: 'monster-action', kind: 'multiattack' },
  hosts: ['monster'],
})

export const spellMechanicalDefinition = createMechanicalDefinition({
  namespace: 'monster-action',
  id: 'spell',
  label: 'Spellcasting',
  schemas: emptyMechanicalSchemas,
  acquisitionTarget: { definition: 'monster-action', kind: 'spell' },
  hosts: ['monster'],
})

void multiattackMechanicalDefinition
void spellMechanicalDefinition
