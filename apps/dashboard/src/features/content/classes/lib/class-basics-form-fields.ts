import { createElement } from 'react'
import { ABILITY_ENTRIES, ABILITY_IDS, CLASS_HIT_DICE, formatHitDie } from '@rpg/contracts'
import { toOptions, type FieldOption, type FormItem } from '@rpg/ui/form'

import { campaignRulesFromCtx } from '../../lib/form-options/content-campaign-rules'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { descriptionField } from '../../lib/forms/fields/content-identity-form-fields'
import { SuggestedAbilityScoreOrderSlot } from '../components/character-creation/suggested-ability-score-order-slot'

const abilityOptions = toOptions(
  ABILITY_IDS,
  Object.fromEntries(ABILITY_IDS.map((id) => [id, ABILITY_ENTRIES[id].label])) as Record<
    (typeof ABILITY_IDS)[number],
    string
  >,
)

const hitDieOptions: FieldOption[] = CLASS_HIT_DICE.map((face) => ({
  value: String(face),
  label: formatHitDie(face),
}))

export function coreAttributesFields(ctx?: ContentFormCtx): FormItem[] {
  const campaignRules = campaignRulesFromCtx(ctx)

  return [
    {
      kind: 'columns',
      columns: [
        {
          fields: [
            descriptionField(ctx),
            {
              type: 'chips',
              name: 'primaryAbilities',
              label: 'Primary abilities',
              options: abilityOptions,
              min: 1,
              max: 2,
              required: true,
              noun: {
                singular: 'primary ability',
                plural: 'primary abilities',
              },
            },
            {
              type: 'chips',
              name: 'hitDie',
              label: 'Hit die',
              options: hitDieOptions,
              multiple: false,
              required: true,
            },
          ],
        },
        {
          fields: [
            {
              kind: 'group',
              heading: {
                label: 'Suggested ability scores',
                hint: "Reorder abilities to define how this class assigns the campaign's Standard Array.",
              },
              fields: [
                {
                  kind: 'slot',
                  composition: 'content',
                  name: 'characterCreation.abilityScoreOrder',
                  boundNames: ['characterCreation.abilityScoreOrder'],
                  chrome: { variant: 'container' },
                  render: () =>
                    createElement(SuggestedAbilityScoreOrderSlot, {
                      standardArray: [...campaignRules.standardArray],
                    }),
                },
              ],
            },
          ],
        },
      ],
    },
  ]
}
