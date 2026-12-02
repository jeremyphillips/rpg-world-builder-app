import { getResolutionRepeatSaveFailureTierLabel } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import { structuredFailedSaveSubsectionFields } from './repeat-save-authoring-fields'

function walkGroups(items: FormItem[], out: FormItem[] = []): FormItem[] {
  for (const item of items) {
    if ('kind' in item && item.kind === 'group') {
      out.push(item)
      if (item.fields) walkGroups(item.fields as FormItem[], out)
    }
  }
  return out
}

describe('structuredFailedSaveSubsectionFields', () => {
  it('places repeat-closed first tier before the repeat slot and tiers legends only when repeat opens', () => {
    const marker: FormItem = { type: 'text', name: 'first-tier-marker', label: 'Marker' }
    const fields = structuredFailedSaveSubsectionFields({
      ctx: {} as never,
      rowScopePrefix: 'actions.0',
      repeatPath: 'resolution.outcomes.0.repeatSave',
      repeatWatchPath: 'actions.0.resolution.outcomes.0.repeatSave',
      secondFailureEffectsPath: 'resolution.outcomes.0.repeatSave.secondFailure.effects',
      libraryPath: 'resolution.effects',
      outcomesPath: 'resolution.outcomes',
      successEffectsPath: 'resolution.outcomes.1.effects',
      buildFirstTierEffectFields: () => [marker],
      buildSecondTierEffectFields: () => [
        { type: 'text', name: 'second-tier-marker', label: 'Second' },
      ],
    })

    const closedTierGroup = fields[1] as { kind: 'group'; fields?: FormItem[] }
    expect(closedTierGroup.kind).toBe('group')
    expect(closedTierGroup.fields?.[0]).toBe(marker)

    const openTierGroup = fields[0] as { kind: 'group'; heading?: { label: string } }
    expect(openTierGroup.heading?.label).toBe(
      getResolutionRepeatSaveFailureTierLabel('firstFailure'),
    )

    const slotIndex = fields.findIndex((item) => 'kind' in item && item.kind === 'slot')
    expect(slotIndex).toBeGreaterThan(1)

    const legends = walkGroups(fields)
    const second = legends.find(
      (group) =>
        'heading' in group &&
        group.heading?.label === getResolutionRepeatSaveFailureTierLabel('secondFailure'),
    )
    expect(second).toBeDefined()
  })
})
