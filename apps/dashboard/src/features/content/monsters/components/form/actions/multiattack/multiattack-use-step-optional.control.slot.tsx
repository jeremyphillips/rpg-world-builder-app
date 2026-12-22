import { MonsterMultiattackUseStepOptionalControlSlotInner } from './multiattack-use-step-optional.control.slot-inner'

export function MonsterMultiattackUseStepOptionalControlSlot({
  namePrefix,
}: {
  namePrefix?: string
}) {
  if (!namePrefix) return null
  return <MonsterMultiattackUseStepOptionalControlSlotInner namePrefix={namePrefix} />
}
