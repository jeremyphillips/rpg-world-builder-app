import { getAbilityLabel } from '../../../../vocab/ability'
import type { EffectResolutionMethod } from '../envelope/schema'

export type ResolutionMethodFormatRegister = 'authoring' | 'resolution-preview'

/** Optional host adapter for method kinds outside the shared envelope (e.g. spell attack). */
export type ResolutionMethodFormatAdapter = {
  attackTypeLabel?: (attackType: string) => string
}

type ResolutionAttackMethod = { kind: 'attack'; attackType: string }

export type ResolutionMethodFormatInput = EffectResolutionMethod | ResolutionAttackMethod

/** e.g. "Constitution saving throw" / "Automatic" / "No check required". */
export function formatEffectResolutionMethod(
  resolution: { method: ResolutionMethodFormatInput },
  register: ResolutionMethodFormatRegister = 'authoring',
  adapter?: ResolutionMethodFormatAdapter,
): string {
  const { method } = resolution
  if (register === 'resolution-preview' && method.kind === 'automatic') {
    return 'No check required'
  }

  switch (method.kind) {
    case 'saving-throw':
      return `${getAbilityLabel(method.ability)} saving throw`
    case 'automatic':
      return 'Automatic'
    case 'attack':
      return adapter?.attackTypeLabel?.(method.attackType) ?? 'Attack'
    default: {
      const _exhaustive: never = method
      return _exhaustive
    }
  }
}
