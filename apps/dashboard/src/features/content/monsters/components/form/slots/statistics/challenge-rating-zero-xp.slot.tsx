import { useEffect } from 'react'
import { Checkbox } from '@rpg/ui'
import { useFieldControlProps } from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import type { MonsterFormValues } from '../../../../lib/form/monster-form-values'

/** Zero-XP checkbox for challenge rating 0 — keeps transactional `setValue` out of display. */
export function MonsterChallengeRatingZeroXpField() {
  const form = useFormContext<MonsterFormValues>()
  const controlProps = useFieldControlProps()
  const watchedRating = useWatch<MonsterFormValues, 'challengeRating'>({
    name: 'challengeRating',
  })
  const challengeRating = watchedRating ?? form.getValues('challengeRating')
  const awardsZeroXp = useWatch<MonsterFormValues, 'experiencePointsOverride'>({
    name: 'experiencePointsOverride',
  })

  useEffect(() => {
    form.register('experiencePointsOverride', { shouldUnregister: false })
  }, [form])

  if (challengeRating !== '0') return null

  return (
    <Checkbox
      id={controlProps.id}
      aria-describedby={controlProps['aria-describedby']}
      aria-invalid={controlProps['aria-invalid']}
      disabled={controlProps.disabled}
      required={controlProps.required}
      checked={awardsZeroXp === 0}
      onCheckedChange={(checked) =>
        form.setValue('experiencePointsOverride', checked ? 0 : undefined, {
          shouldDirty: true,
        })
      }
    />
  )
}
