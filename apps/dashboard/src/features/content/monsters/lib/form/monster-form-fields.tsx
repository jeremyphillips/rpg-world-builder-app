import {
  ALIGNMENT_ENTRIES,
  CHALLENGE_RATING_IDS,
  CHALLENGE_RATING_MECHANICS,
  CREATURE_TYPE_TERM,
  formatMonsterChallengeMetadata,
  getChallengeRatingLabel,
} from '@rpg/contracts'
import { toOptions, type FormItem, type TabbedFormTab } from '@rpg/ui/form'

import { buildActiveSizeFieldOptions, vocabularySelectFieldForTerm } from '@/features/vocabulary'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { withContentFormTabIcon } from '../../../lib/forms/registry/content-form-tab-icons'
import { descriptionField } from '../../../lib/forms/fields/content-identity-form-fields'
import {
  createCreatureSizesFieldConfig,
  MONSTER_SIZES_FIELD_HINT,
} from '../../../lib/forms/fields/creature-sizes-form-fields'
import { movementWithHoverGroup } from '../../../lib/forms/fields/content-movement-form-fields'
import { MonsterChallengeRatingZeroXpField } from '../../components/form/slots/statistics/challenge-rating-zero-xp.slot'
import { monsterChallengeRatingDerivedMeta } from '../statistics/monster-challenge-rating-display.lib'
import { creatureDetailsFields } from '../creature-details/monster-creature-details-form-fields'
import { ActionsSlot } from '../../components/form/slots/tabs/actions.slot'
import { AbilityScoresSlot } from '../../components/form/slots/tabs/ability-scores.slot'
import { EquipmentSlot } from '../../components/form/slots/tabs/equipment.slot'
import { TraitsSlot } from '../../components/form/slots/tabs/traits.slot'
import { MonsterPublishCatalogWriteGate } from '../../components/form/slots/shell/publish-catalog-write-gate.slot'
import { monsterArmorClassFields } from '../statistics/monster-armor-class-fields'
import { monsterHitPointsFields } from '../statistics/monster-hit-points-form-fields'
import {
  MONSTER_ABILITY_SCORES_HEADING,
  MONSTER_AWARDS_ZERO_XP_HINT,
  MONSTER_AWARDS_ZERO_XP_LABEL,
  MONSTER_CHALLENGE_HEADING,
  MONSTER_CHALLENGE_SECTION_HEADING,
  MONSTER_CHALLENGE_SECTION_HINT,
  MONSTER_LEGENDARY_LAIR_USES_HINT,
} from '../statistics/monster-statistics-form-labels'
import { MONSTER_FORM_NAME_LABEL } from '../creature-forms/monster-forms-form-labels'
import {
  MONSTER_LEGENDARY_ACTIONS_HEADING,
  MONSTER_LEGENDARY_LAIR_USES_LABEL,
  MONSTER_LEGENDARY_USES_LABEL,
} from '../actions/list/monster-action-list-labels'
import { monsterEquipmentSectionLabel } from '../equipment/monster-equipment-form-labels'
import {
  monsterLairEnabledVisibility,
  monsterLairFormFields,
} from '../statistics/monster-lair-form-fields'
import { monsterCreatureTypeChoiceRecommendationResolve } from '../creature-details/monster-creature-type-recommendations.lib'
import { monsterClassificationFields } from './monster-classification-fields'
import { MONSTER_FORM_TAB } from './monster-form-view'
import {
  monsterActionRowResolveFields,
  monsterTraitRowResolveFields,
} from '../master-detail/monster-embedded-validation-fields'
import {
  embeddedArrayResolverField,
  embeddedMasterDetailTabValidation,
} from '../../../lib/forms/validation/tabbed-form-resolver-fields'
import { monsterDefinedFormRowResolveFields } from '../creature-forms/monster-forms-validation-fields'

const alignmentOptions = toOptions(
  Object.keys(ALIGNMENT_ENTRIES),
  Object.fromEntries(Object.entries(ALIGNMENT_ENTRIES).map(([id, entry]) => [id, entry.label])),
)

const challengeRatingOptions = [...CHALLENGE_RATING_IDS]
  .sort(
    (left, right) =>
      CHALLENGE_RATING_MECHANICS[left].value - CHALLENGE_RATING_MECHANICS[right].value,
  )
  .map((id) => {
    const mechanics = CHALLENGE_RATING_MECHANICS[id]
    return {
      value: id,
      label: getChallengeRatingLabel(id),
      trailing: {
        text: formatMonsterChallengeMetadata({
          experiencePoints: mechanics.xp,
          proficiencyBonus: mechanics.proficiencyBonus,
        }),
        variant: 'quiet' as const,
      },
      trailingScope: 'item' as const,
    }
  })

function creatureTypeOptions(ctx: ContentFormCtx) {
  const vocabulary = ctx.creatureTypeVocabulary
  if (!vocabulary) return []
  return [...vocabulary.activeIds].map((id) => ({
    value: id,
    label: vocabulary.labelById[id] ?? id,
  }))
}

function ownedSlot(name: string): FormItem {
  return {
    kind: 'slot',
    composition: 'effect',
    name,
    boundNames: [name],
    render: () => null,
  }
}

export function buildMonsterTabs(ctx: ContentFormCtx): TabbedFormTab[] {
  const identity: FormItem[] = [
    {
      kind: 'slot',
      composition: 'effect',
      name: 'publishCatalogWriteGate',
      boundNames: [],
      render: () => <MonsterPublishCatalogWriteGate ctx={ctx} />,
    },
    {
      kind: 'group',
      heading: { label: 'Identity' },
      fields: [
        descriptionField(ctx),
        vocabularySelectFieldForTerm(CREATURE_TYPE_TERM, {
          name: 'creatureType',
          options: creatureTypeOptions(ctx),
          required: true,
        }),
        {
          ...createCreatureSizesFieldConfig({
            hint: MONSTER_SIZES_FIELD_HINT,
            options: buildActiveSizeFieldOptions(ctx.sizeVocabulary, ctx.creatureSizesSeedIds),
          }),
          choiceRecommendationResolve: monsterCreatureTypeChoiceRecommendationResolve(
            ctx,
            'sizeIds',
          ),
        } as FormItem,
        ...monsterClassificationFields(ctx),
        {
          type: 'select',
          name: 'alignment',
          label: 'Alignment',
          options: alignmentOptions,
          required: true,
          choiceRecommendationResolve: monsterCreatureTypeChoiceRecommendationResolve(
            ctx,
            'alignments',
          ),
        },
      ],
    },
  ]

  const statistics: FormItem[] = [
    {
      kind: 'group',
      heading: { label: MONSTER_CHALLENGE_SECTION_HEADING, hint: MONSTER_CHALLENGE_SECTION_HINT },
      fields: [
        {
          type: 'select',
          name: 'challengeRating',
          label: MONSTER_CHALLENGE_HEADING,
          options: challengeRatingOptions,
          required: true,
          derivedMeta: monsterChallengeRatingDerivedMeta(),
        },
        {
          kind: 'slot',
          composition: 'control',
          name: '_challengeRatingZeroXp',
          boundNames: ['experiencePointsOverride'],
          labelPosition: 'inline',
          visibility: {
            dependsOn: ['challengeRating'],
            visibleWhen: (values) => values.challengeRating === '0',
          },
          heading: {
            label: MONSTER_AWARDS_ZERO_XP_LABEL,
            hint: { text: MONSTER_AWARDS_ZERO_XP_HINT, position: 'below-label' },
          },
          render: () => <MonsterChallengeRatingZeroXpField />,
        },
        ownedSlot('experiencePointsOverride'),
      ],
    },
    ...monsterLairFormFields(),
    {
      kind: 'group',
      heading: { label: MONSTER_ABILITY_SCORES_HEADING },
      fields: [
        {
          kind: 'slot',
          composition: 'content',
          hostsNestedForm: true,
          name: 'abilityScores',
          boundNames: ['abilityScores'],
          render: () => <AbilityScoresSlot ctx={ctx} />,
        },
      ],
    },
    ...monsterArmorClassFields(ctx),
    ...monsterHitPointsFields(),
    movementWithHoverGroup({ includeMovementAlternative: true, sectionHeading: false }),
    ownedSlot('proficiencies.savingThrows'),
  ]

  const creatureDetails: FormItem[] = creatureDetailsFields(ctx)
  const formsValidation = embeddedMasterDetailTabValidation({
    path: 'forms.definedForms',
    itemLabel: 'Defined forms',
    fields: [],
    resolveItemFields: monsterDefinedFormRowResolveFields(ctx),
  })
  const trueFormResolverFields: FormItem[] = [
    {
      type: 'text',
      name: 'forms.trueForm.formId',
      label: 'Select form',
    },
    {
      type: 'text',
      name: 'forms.trueForm.name',
      label: MONSTER_FORM_NAME_LABEL,
    },
  ]

  const equipment: FormItem[] = [
    {
      kind: 'slot',
      composition: 'content',
      hostsNestedForm: true,
      name: 'equipment',
      boundNames: ['equipment'],
      render: () => <EquipmentSlot ctx={ctx} />,
    },
  ]

  const traits: FormItem[] = [
    {
      kind: 'slot',
      composition: 'content',
      hostsNestedForm: true,
      name: 'traits',
      boundNames: ['traits'],
      render: () => <TraitsSlot ctx={ctx} />,
    },
  ]

  const actions: FormItem[] = [
    {
      kind: 'group',
      heading: { label: MONSTER_LEGENDARY_ACTIONS_HEADING },
      visibility: {
        dependsOn: ['legendaryActions.actions'],
        visibleWhen: (values) => {
          const actions = values['legendaryActions.actions']
          return Array.isArray(actions) && actions.length > 0
        },
      },
      fields: [
        {
          kind: 'row',
          fields: [
            {
              type: 'number',
              name: 'legendaryActions.uses.normal',
              label: MONSTER_LEGENDARY_USES_LABEL,
              min: 1,
              digits: 2,
              width: 'auto',
              control: 'stepper',
            },
            {
              type: 'number',
              name: 'legendaryActions.uses.inLair',
              label: MONSTER_LEGENDARY_LAIR_USES_LABEL,
              hint: MONSTER_LEGENDARY_LAIR_USES_HINT,
              min: 1,
              digits: 2,
              width: 'auto',
              control: 'stepper',
              visibility: monsterLairEnabledVisibility,
            },
          ],
        },
      ],
    },
    {
      kind: 'slot',
      composition: 'content',
      hostsNestedForm: true,
      name: 'actions',
      boundNames: ['actions'],
      render: () => <ActionsSlot ctx={ctx} />,
    },
    ownedSlot('bonusActions'),
    ownedSlot('reactions'),
    ownedSlot('legendaryActions'),
  ]

  const actionValidation = embeddedMasterDetailTabValidation({
    path: 'actions',
    itemLabel: 'Actions',
    fields: [],
    resolveItemFields: monsterActionRowResolveFields({ ctx, section: 'actions' }),
  })

  return [
    { id: MONSTER_FORM_TAB.identity, label: 'Identity', fields: identity },
    { id: MONSTER_FORM_TAB.statistics, label: 'Statistics', fields: statistics },
    {
      id: MONSTER_FORM_TAB.creatureDetails,
      label: 'Creature Details',
      fields: creatureDetails,
      errorPaths: ['forms'],
      resolverFields: [...trueFormResolverFields, ...formsValidation.resolverFields],
    },
    { id: MONSTER_FORM_TAB.equipment, label: monsterEquipmentSectionLabel(), fields: equipment },
    {
      id: MONSTER_FORM_TAB.traits,
      label: 'Traits',
      fields: traits,
      ...embeddedMasterDetailTabValidation({
        path: 'traits',
        itemLabel: 'Traits',
        fields: [],
        resolveItemFields: monsterTraitRowResolveFields({ ctx }),
      }),
    },
    {
      id: MONSTER_FORM_TAB.actions,
      label: 'Actions',
      fields: actions,
      ...actionValidation,
      resolverFields: [
        ...actionValidation.resolverFields,
        embeddedArrayResolverField('bonusActions', 'Bonus actions', {
          resolveItemFields: monsterActionRowResolveFields({ ctx, section: 'bonusActions' }),
        }),
        embeddedArrayResolverField('reactions', 'Reactions', {
          resolveItemFields: monsterActionRowResolveFields({ ctx, section: 'reactions' }),
        }),
        embeddedArrayResolverField('legendaryActions.actions', 'Legendary Actions', {
          resolveItemFields: monsterActionRowResolveFields({ ctx, section: 'legendaryActions' }),
        }),
      ],
    },
  ].map(withContentFormTabIcon)
}
