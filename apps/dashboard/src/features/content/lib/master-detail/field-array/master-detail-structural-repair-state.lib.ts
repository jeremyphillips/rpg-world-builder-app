import type { Control } from 'react-hook-form'

const repairedGenerationByFieldArray = new WeakMap<Control, Map<string, number>>()

export function readStructuralRepairGeneration(control: Control, name: string): number | undefined {
  return repairedGenerationByFieldArray.get(control)?.get(name)
}

export function markStructuralRepairGeneration(
  control: Control,
  name: string,
  generation: number,
): void {
  let map = repairedGenerationByFieldArray.get(control)
  if (!map) {
    map = new Map()
    repairedGenerationByFieldArray.set(control, map)
  }
  map.set(name, generation)
}
