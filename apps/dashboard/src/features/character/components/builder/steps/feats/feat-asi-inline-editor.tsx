import { useEffect, useMemo, useState } from 'react'

import {
  ABILITY_IDS,
  CHARACTER_ABILITY_SCORE_MAX,
  getAbilityLabel,
  type Ability,
  type FeatPickConfiguration,
} from '@rpg/contracts'
import { Button, SegmentedControl, Text } from '@rpg/ui'

import { FeatAbilitySelect } from './feat-ability-select'
import type { FeatInlineEditorContinueActions } from './feat-inline-editor-continue.types'

type FeatPickAbilityScoreImprovementConfiguration = Extract<
  FeatPickConfiguration,
  { kind: 'abilityScoreImprovement' }
>

export type FeatAsiInlineEditorProps = {
  committed?: FeatPickAbilityScoreImprovementConfiguration
  baseScores: Readonly<Partial<Record<Ability, number>>>
  onApply: (configuration: FeatPickAbilityScoreImprovementConfiguration) => void
  onCancel: () => void
  onBindContinueActions?: (actions: FeatInlineEditorContinueActions | null) => void
}

function projectedScore(base: number | undefined, delta: number): number | undefined {
  if (base === undefined) return undefined
  return base + delta
}

export function FeatAsiInlineEditor({
  committed,
  baseScores,
  onApply,
  onCancel,
  onBindContinueActions,
}: FeatAsiInlineEditorProps) {
  const [mode, setMode] = useState<FeatPickAbilityScoreImprovementConfiguration['mode']>(
    committed?.mode ?? 'plus2',
  )
  const [primaryAbility, setPrimaryAbility] = useState<Ability>(committed?.abilities[0] ?? 'str')
  const [secondaryAbility, setSecondaryAbility] = useState<Ability>(
    committed?.abilities[1] ?? 'dex',
  )

  const abilityOptions = useMemo(
    () =>
      ABILITY_IDS.map((ability) => ({
        value: ability,
        label: getAbilityLabel(ability),
      })),
    [],
  )

  const canApply = useMemo(() => {
    if (mode === 'plus2') {
      const base = baseScores[primaryAbility]
      return base !== undefined && base + 2 <= CHARACTER_ABILITY_SCORE_MAX
    }
    const first = baseScores[primaryAbility]
    const second = baseScores[secondaryAbility]
    if (primaryAbility === secondaryAbility) return false
    return (
      first !== undefined &&
      second !== undefined &&
      first + 1 <= CHARACTER_ABILITY_SCORE_MAX &&
      second + 1 <= CHARACTER_ABILITY_SCORE_MAX
    )
  }, [baseScores, mode, primaryAbility, secondaryAbility])

  const pendingConfiguration = useMemo((): FeatPickAbilityScoreImprovementConfiguration => {
    return mode === 'plus2'
      ? { kind: 'abilityScoreImprovement', mode, abilities: [primaryAbility] }
      : {
          kind: 'abilityScoreImprovement',
          mode,
          abilities: [primaryAbility, secondaryAbility],
        }
  }, [mode, primaryAbility, secondaryAbility])

  useEffect(() => {
    if (!onBindContinueActions) return
    onBindContinueActions({
      tryApply: () => {
        if (!canApply) return false
        onApply(pendingConfiguration)
        return true
      },
      focusInvalid: () => {
        const label = mode === 'plus2' ? 'Ability to improve' : 'First ability to improve'
        document.querySelector<HTMLElement>(`[aria-label="${label}"]`)?.focus()
      },
    })
    return () => onBindContinueActions(null)
  }, [canApply, mode, onApply, onBindContinueActions, pendingConfiguration])

  return (
    <div className="space-y-4 rounded-md border border-border-subtle p-4">
      <SegmentedControl
        aria-label="Ability score improvement mode"
        value={mode}
        options={[
          { value: 'plus2', label: 'One ability +2' },
          { value: 'split', label: 'Two abilities +1' },
        ]}
        onValueChange={(value) =>
          setMode(value as FeatPickAbilityScoreImprovementConfiguration['mode'])
        }
        fullWidth
      />

      {mode === 'plus2' ? (
        <div className="flex flex-wrap items-center gap-3">
          <FeatAbilitySelect
            aria-label="Ability to improve"
            value={primaryAbility}
            options={abilityOptions}
            onValueChange={(value) => setPrimaryAbility(value as Ability)}
          />
          <Text variant="caption">
            {baseScores[primaryAbility] ?? '—'} →{' '}
            {projectedScore(baseScores[primaryAbility], 2) ?? '—'} (max{' '}
            {CHARACTER_ABILITY_SCORE_MAX})
          </Text>
        </div>
      ) : (
        <div className="space-y-3">
          {([primaryAbility, secondaryAbility] as const).map((ability, index) => (
            <div key={index} className="flex flex-wrap items-center gap-3">
              <FeatAbilitySelect
                aria-label={index === 0 ? 'First ability to improve' : 'Second ability to improve'}
                value={ability}
                options={abilityOptions}
                onValueChange={(value) =>
                  index === 0
                    ? setPrimaryAbility(value as Ability)
                    : setSecondaryAbility(value as Ability)
                }
              />
              <Text variant="caption">
                {baseScores[ability] ?? '—'} → {projectedScore(baseScores[ability], 1) ?? '—'}
              </Text>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="primary"
          disabled={!canApply}
          onClick={() => onApply(pendingConfiguration)}
        >
          Apply
        </Button>
      </div>
    </div>
  )
}
