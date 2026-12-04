import { createMechanicalDefinition } from '../../../preset-family/define-family'

export const multiattackMechanicalDefinition = createMechanicalDefinition({
  namespace: 'monster-action',
  id: 'multiattack',
  label: 'Multiattack',
  acquisitionTarget: { definition: 'monster-action', kind: 'multiattack' },
  hosts: ['monster'],
})

export const spellMechanicalDefinition = createMechanicalDefinition({
  namespace: 'monster-action',
  id: 'spell',
  label: 'Spellcasting',
  acquisitionTarget: { definition: 'monster-action', kind: 'spell' },
  hosts: ['monster'],
})
