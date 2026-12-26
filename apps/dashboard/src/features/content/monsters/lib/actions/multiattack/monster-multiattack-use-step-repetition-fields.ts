import { multiattackUseClauseHasRepetition } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'
import { createElement } from 'react'

import { MonsterMultiattackUseStepRepetitionRegistration } from '../../../components/form/actions/multiattack/monster-multiattack-use-step-repetition-registration'
import { MonsterMultiattackUseStepOptionalControlSlot } from '../../../components/form/actions/multiattack/multiattack-use-step-optional.control.slot'
import type { MonsterActionSection } from '../references/monster-action-equipment-references'
import type { MonsterActionDraftRow } from '../draft/monster-action-presets'
import {
  MONSTER_MULTIATTACK_ADD_REPETITION_LABEL,
  MONSTER_MULTIATTACK_OPTIONAL_HINT,
  MONSTER_MULTIATTACK_OPTIONAL_LABEL,
  MONSTER_MULTIATTACK_REMOVE_REPETITION_LABEL,
  MONSTER_MULTIATTACK_TIMES_LABEL,
} from './monster-multiattack-form-labels'
import { multiattackRepetitionDisclosureOpen } from './monster-multiattack-repetition.lib'
import { multiattackStepScopeSectionRowsDependsOn } from './monster-multiattack-form-options'
import {
  multiattackUseStepActionKindFromWatch,
  multiattackUseStepRepetitionAddVisible,
  multiattackUseStepRepetitionSlotVisible,
} from './monster-multiattack-use-repetition.lib'

export function monsterMultiattackUseStepRepetitionGroupItems(input: {
  section: MonsterActionSection
  fallbackActionRows?: readonly MonsterActionDraftRow[]
}): FormItem[] {
  const sectionRowsDependsOn = multiattackStepScopeSectionRowsDependsOn(input.section)
  const repetitionDependsOn = ['actionId', 'count', sectionRowsDependsOn] as const

  return [
    {
      kind: 'slot',
      composition: 'effect',
      name: 'multiattackUseStepRepetitionRegistration',
      boundNames: ['count', 'spellId', 'optional'],
      render: ({ namePrefix }) =>
        createElement(MonsterMultiattackUseStepRepetitionRegistration, {
          namePrefix: namePrefix ?? '',
          sectionRowsDependsOn,
          fallbackActionRows: input.fallbackActionRows,
        }),
    },
    {
      type: 'number',
      name: 'count',
      label: MONSTER_MULTIATTACK_TIMES_LABEL,
      control: 'stepper',
      min: 1,
      step: 1,
      digits: 2,
      omitImplicitDefault: true,
      shouldUnregister: true,
      optionalDisclosure: {
        intent: 'add',
        addLabel: MONSTER_MULTIATTACK_ADD_REPETITION_LABEL,
        removeLabel: MONSTER_MULTIATTACK_REMOVE_REPETITION_LABEL,
        populatedWhen: multiattackUseClauseHasRepetition,
        seedWhen: () => 2,
        addGate: {
          dependsOn: [...repetitionDependsOn],
          disabledWhen: (values) => {
            const actionKind = multiattackUseStepActionKindFromWatch(
              values,
              sectionRowsDependsOn,
              input.fallbackActionRows,
            )
            return (
              multiattackRepetitionDisclosureOpen(values.count) ||
              !multiattackUseStepRepetitionAddVisible(actionKind)
            )
          },
        },
      },
      visibility: {
        dependsOn: [...repetitionDependsOn],
        visibleWhen: (values) => {
          const actionKind = multiattackUseStepActionKindFromWatch(
            values,
            sectionRowsDependsOn,
            input.fallbackActionRows,
          )
          return multiattackUseStepRepetitionSlotVisible({ actionKind, count: values.count })
        },
      },
    },
    {
      kind: 'slot',
      composition: 'control',
      name: 'multiattackUseStepOptional',
      boundNames: ['optional'],
      heading: {
        label: MONSTER_MULTIATTACK_OPTIONAL_LABEL,
        hint: { text: MONSTER_MULTIATTACK_OPTIONAL_HINT },
      },
      render: ({ namePrefix }) =>
        createElement(MonsterMultiattackUseStepOptionalControlSlot, { namePrefix }),
    },
  ]
}
