import {
  getResolutionOutcomeResultLabel,
  getResolutionRepeatSaveFailureTierLabel,
} from '@rpg/contracts'
import type { FieldVisibility, FormItem } from '@rpg/ui/form'

import { buildActiveCreatureTypeFieldOptions } from '@/features/vocabulary'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { areaGeometryFormFields } from '../../../../lib/forms/fields/area-geometry-form-fields'
import {
  resolutionOccupantRequirementsFields,
  resolutionTargetAuthoringFields,
} from '../../../../lib/forms/fields/resolution-target-authoring-fields'
import { monsterAbilitySourceDependent } from '../../../../lib/forms/mechanics/ability-source-dependent-field'
import { saveAbilityField } from '../../../../lib/forms/mechanics/save-ability-field'
import {
  SAVING_THROW_ABILITY_LABEL,
  SAVING_THROW_DC_SOURCE_LABEL,
  SAVING_THROW_SECTION_LEGEND,
  SAVING_THROW_SPELLCASTING_HINT,
} from '../../../../lib/forms/mechanics/saving-throw-field-copy'
import {
  MONSTER_SAVE_DC_ABILITY_LABEL,
  MONSTER_SAVE_DC_PROFICIENCY_LABEL,
  MONSTER_SAVE_REPEAT_ELIGIBILITY_LABEL,
  MONSTER_SAVE_THROW_SECTION_DESCRIPTION,
  MONSTER_SAVE_TARGETING_DESCRIPTION,
  MONSTER_SAVE_TARGETING_LEGEND,
  MONSTER_SAVE_AREA_OCCUPANT_REQUIREMENTS_HINT,
  MONSTER_SAVE_TARGETING_MODE_AREA_FROM_SELF,
  MONSTER_SAVE_TARGETING_MODE_LABEL,
  MONSTER_SAVE_TARGETING_MODE_SELECTED_TARGETS,
} from '../../monster-form-labels'
import { MonsterActionCastingAbilityField } from '../../../components/form/actions/shared/casting-ability.slot'
import { monsterSaveDcAbilityHintWhen } from '../save/monster-action-save-field-hints'
import { MonsterActionSaveRepeatRemove } from '../save/monster-action-save-repeat-controls'
import { MonsterActionSaveFailureOrSuccessField } from '../../../components/form/actions/save/save-failure-or-success.slot'
import { MonsterActionSaveRepeatSaveField } from '../../../components/form/actions/save/save-repeat-save.slot'
import { monsterSaveOutcomeEffectsFields } from '../save/monster-action-save-outcome-effects'
import {
  MONSTER_SAVE_FAILED_EFFECTS_PATH,
  MONSTER_SAVE_OUTCOMES_PATH,
  MONSTER_SAVE_REPEAT_PATH,
  MONSTER_SAVE_SECOND_FAILURE_EFFECTS_PATH,
  MONSTER_SAVE_SUCCESS_EFFECTS_PATH,
  repeatSaveShellIsOpen,
} from '../save/monster-action-save-outcomes'

function whenFieldEquals(field: string, value: string): FieldVisibility {
  return {
    dependsOn: [field],
    visibleWhen: (values) => values[field] === value,
  }
}

function whenFieldIsOneOf(field: string, allowed: readonly string[]): FieldVisibility {
  return {
    dependsOn: [field],
    visibleWhen: (values) => {
      const current = values[field]
      return typeof current === 'string' && allowed.includes(current)
    },
  }
}

const repeatSaveShellVisibility: FieldVisibility = {
  dependsOn: [MONSTER_SAVE_REPEAT_PATH],
  visibleWhen: (values) => repeatSaveShellIsOpen(values[MONSTER_SAVE_REPEAT_PATH]),
}

/** From a second-failure effect row, reach first-failure `effects`. */
const PRECEDING_FAILED_EFFECTS_PATH = '../../../../effects'

const SAVE_FAILED_LEGEND = getResolutionOutcomeResultLabel('failed-save')
const SAVE_SUCCESSFUL_LEGEND = getResolutionOutcomeResultLabel('successful-save')
const SAVE_FIRST_FAILURE_LEGEND = getResolutionRepeatSaveFailureTierLabel('firstFailure')
const SAVE_SECOND_FAILURE_LEGEND = getResolutionRepeatSaveFailureTierLabel('secondFailure')

function monsterActionSaveDcDependent(namePrefix: string, currentActionId: string): FormItem {
  return monsterAbilitySourceDependent({
    sourcePath: 'dcSource',
    namePrefix,
    controllerLabel: SAVING_THROW_DC_SOURCE_LABEL,
    currentActionId,
    dependentsChrome: 'none',
    spellcastingHint: SAVING_THROW_SPELLCASTING_HINT,
    required: { controller: true, ability: true, castingAbility: true },
    renderCastingAbility: ({ name, sourcePath }) => (
      <MonsterActionCastingAbilityField
        name={name}
        currentActionId={currentActionId}
        required
        hint={SAVING_THROW_SPELLCASTING_HINT}
        preview={sourcePath === 'bonusSource' ? 'attack-bonus' : 'save-dc'}
      />
    ),
    abilityFields: [
      {
        kind: 'row',
        fields: [
          {
            ...saveAbilityField({
              name: 'dcSource.ability',
              label: MONSTER_SAVE_DC_ABILITY_LABEL,
              width: '1/2',
              required: true,
            }),
            hint: {
              resolve: {
                dependsOn: ['dcSource.ability'],
                hintWhen: monsterSaveDcAbilityHintWhen,
              },
            },
          },
          {
            type: 'switch',
            name: 'dcSource.proficient',
            label: MONSTER_SAVE_DC_PROFICIENCY_LABEL,
            labelPosition: 'above',
            width: '1/2',
          },
        ],
      },
    ],
  })
}

function monsterActionSaveSelectionDependent(ctx: ContentFormCtx): FormItem {
  const selfMode = whenFieldEquals('resolution.selectionMode', 'self')
  const targetsMode = whenFieldEquals('resolution.selectionMode', 'targets')
  const creatureTypeOptions = buildActiveCreatureTypeFieldOptions(ctx.creatureTypeVocabulary)
  return {
    kind: 'group',
    heading: {
      label: MONSTER_SAVE_TARGETING_LEGEND,
      hint: MONSTER_SAVE_TARGETING_DESCRIPTION,
    },
    fieldChrome: { variant: 'panel', elevation: 'canvas' },
    fields: [
      {
        kind: 'dependent',
        controller: {
          type: 'segmentedControl',
          name: 'resolution.selectionMode',
          label: MONSTER_SAVE_TARGETING_MODE_LABEL,
          fullWidth: true,
          width: 'full',
          options: [
            { value: 'targets', label: MONSTER_SAVE_TARGETING_MODE_SELECTED_TARGETS },
            { value: 'self', label: MONSTER_SAVE_TARGETING_MODE_AREA_FROM_SELF },
          ],
          defaultValue: 'targets',
        },
        dependents: {
          chrome: 'none',
          visibility: whenFieldIsOneOf('resolution.selectionMode', ['self', 'targets']),
          fields: [
            ...areaGeometryFormFields({
              fieldPrefix: 'resolution.areaOfEffect',
              headingLabel: 'Area',
              legendVisibility: 'srOnly',
              shapeHint: 'Area measured from the monster.',
              visibility: selfMode,
              includeExplicitNoneOption: false,
            }),
            ...resolutionTargetAuthoringFields({
              prefix: 'resolution.target',
              visibility: targetsMode,
              creatureTypeOptions,
              includeProximityKindSelect: false,
              requirementsFieldChrome: { variant: 'panel', emphasis: 'faint' },
            }),
            ...resolutionOccupantRequirementsFields({
              requirementsPath: 'resolution.occupantRequirements',
              creatureTypeOptions,
              visibility: selfMode,
              hint: MONSTER_SAVE_AREA_OCCUPANT_REQUIREMENTS_HINT,
              fieldsOnly: true,
              requirementsFieldChrome: { variant: 'panel', emphasis: 'faint' },
            }),
          ],
        },
      },
    ],
  }
}

function monsterSaveFailedSubsection(ctx: ContentFormCtx, namePrefix: string): FormItem {
  return {
    kind: 'group',
    heading: { label: SAVE_FAILED_LEGEND },
    headingScale: 'subsection',
    fields: [
      {
        kind: 'group',
        heading: { label: SAVE_FIRST_FAILURE_LEGEND },
        headingScale: 'field',
        visibility: repeatSaveShellVisibility,
        fields: [],
      },
      ...monsterSaveOutcomeEffectsFields({
        ctx,
        namePrefix,
        arrayName: MONSTER_SAVE_FAILED_EFFECTS_PATH,
      }),
      {
        kind: 'slot',
        name: '_saveRepeatSave',
        sharedBindingNames: [MONSTER_SAVE_REPEAT_PATH],
        render: () => <MonsterActionSaveRepeatSaveField namePrefix={namePrefix} />,
      },
      {
        type: 'textarea',
        name: `${MONSTER_SAVE_REPEAT_PATH}.eligibilityNote`,
        label: MONSTER_SAVE_REPEAT_ELIGIBILITY_LABEL,
        visibility: repeatSaveShellVisibility,
        optionalDisclosure: { intent: 'add', actionSubject: 'eligibility note' },
      },
      {
        kind: 'group',
        heading: {
          label: SAVE_SECOND_FAILURE_LEGEND,
          action: <MonsterActionSaveRepeatRemove namePrefix={namePrefix} />,
        },
        headingScale: 'field',
        visibility: repeatSaveShellVisibility,
        fields: [
          ...monsterSaveOutcomeEffectsFields({
            ctx,
            namePrefix,
            arrayName: MONSTER_SAVE_SECOND_FAILURE_EFFECTS_PATH,
            precedingEffectsPath: PRECEDING_FAILED_EFFECTS_PATH,
          }),
        ],
      },
    ],
  }
}

function monsterSaveSuccessfulSubsection(ctx: ContentFormCtx, namePrefix: string): FormItem {
  return {
    kind: 'group',
    heading: { label: SAVE_SUCCESSFUL_LEGEND },
    headingScale: 'subsection',
    fields: [
      ...monsterSaveOutcomeEffectsFields({
        ctx,
        namePrefix,
        arrayName: MONSTER_SAVE_SUCCESS_EFFECTS_PATH,
      }),
    ],
  }
}

export function monsterActionSaveSection(
  ctx: ContentFormCtx,
  namePrefix: string,
  currentActionId: string,
): FormItem {
  return {
    kind: 'group',
    heading: {
      label: SAVING_THROW_SECTION_LEGEND,
      hint: MONSTER_SAVE_THROW_SECTION_DESCRIPTION,
    },
    fields: [
      {
        kind: 'group',
        headingScale: 'subsection',
        heading: { label: SAVING_THROW_ABILITY_LABEL },
        fields: [
          saveAbilityField({ name: 'resolution.method.ability', width: 'full' }),
          monsterActionSaveDcDependent(namePrefix, currentActionId),
        ],
      },
      monsterActionSaveSelectionDependent(ctx),
      monsterSaveFailedSubsection(ctx, namePrefix),
      monsterSaveSuccessfulSubsection(ctx, namePrefix),
      {
        kind: 'slot',
        name: '_saveFailureOrSuccess',
        sharedBindingNames: [MONSTER_SAVE_OUTCOMES_PATH],
        issuePaths: [MONSTER_SAVE_OUTCOMES_PATH],
        render: () => <MonsterActionSaveFailureOrSuccessField namePrefix={namePrefix} />,
      },
    ],
  }
}
