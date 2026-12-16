import { createElement } from 'react'
import type { FormItem } from '@rpg/ui/form'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { SpellResolutionEffectRemoveControl } from '../../components/effects/spell-resolution-effect-remove-control'
import { resolutionEffectsApplicationLabelDisplay } from './resolution-effects-application-label-display.lib'
import { SpellResolutionApplicationPatternSelect } from '../../components/method/spell-resolution-application-pattern-select'
import { SpellResolutionMethodSelect } from '../../components/method/spell-resolution-method-select'
import { SpellResolutionProjectilesPreview } from '../../components/method/spell-resolution-how-it-resolves-projectiles'
import { SpellResolutionChangeNotice } from '../../components/notices/spell-resolution-change-notice'
import { ResolutionChangeConfirmDialog } from '../../components/notices/resolution-change-confirm-dialog'
import { SpellResolutionOutcomes } from '../../components/outcomes/spell-resolution-outcomes'
import { SpellResolutionProgression } from '../../components/progression/spell-resolution-progression'
import { SpellResolutionPreview } from '../../components/preview/spell-resolution-preview'
import { SpellResolutionProximitySelect } from '../../components/target/spell-resolution-proximity-select'
import { ResolutionSelectionModeSelect } from '../../components/target/spell-resolution-selection-mode-select'
import { resolutionSelectionHintsDisplay } from './resolution-selection-hints-display.lib'
import { deriveDefaultEffectRecipient, type ResolutionTargetKind } from '@rpg/contracts'
import { buildActiveCreatureTypeFieldOptions } from '@/features/vocabulary'

import {
  resolutionOccupantRequirementsFields,
  resolutionTargetAuthoringFields,
} from '../../../../lib/forms/fields/resolution/resolution-target-authoring-fields'
import { formatEffectRowPrimary, formatEffectRowSummary } from '../../../lib/effects/effect-display'
import { buildResolutionEffectArrayAddMenu } from '../effects/resolution-effect-add-menu.lib'
import { resolutionEffectItemFields } from '../effects/resolution-effect-form-fields'
import { buildResolutionEffectAddMenuItems } from '../selection/resolution-selection-options.lib'
import {
  resolutionFormToSelectionContext,
  resolutionSelectionContextFromWatched,
} from '../selection/resolution-selection-context.lib'
import {
  RESOLUTION_FIELD_LABELS,
  RESOLUTION_SECTION_LABELS,
  resolutionSaveAbilityOptions,
} from './resolution-form-labels'
import {
  combineFieldVisibility,
  visibleWhenAreaSelectionMode,
  visibleWhenResolutionConfigured,
  visibleWhenMethodKind,
  visibleWhenSelectionMode,
  visibleWhenSelectionModeIsOneOf,
} from './resolution-form-visibility'
import type { ResolutionFormValues } from './resolution-form-schema'
import { RESOLUTION_FIELD_NAME } from './resolution-form-values'
import { visibleWhenApplicationPatternKind } from './resolution-target-form-fields'
import { areaGeometryFormFields } from '../../../../lib/forms/fields/resolution/area-geometry-form-fields'

const RESOLUTION_PREFIX = RESOLUTION_FIELD_NAME

const RESOLUTION_SUMMARY_DEPENDS_ON = [
  `${RESOLUTION_PREFIX}.selectionMode`,
  `${RESOLUTION_PREFIX}.target.countKind`,
  `${RESOLUTION_PREFIX}.areaOfEffect.shape`,
  `${RESOLUTION_PREFIX}.originDistanceFt`,
  `${RESOLUTION_PREFIX}.target.proximity.kind`,
  `${RESOLUTION_PREFIX}.target.kind`,
  `${RESOLUTION_PREFIX}.target.count`,
  `${RESOLUTION_PREFIX}.methodKind`,
  `${RESOLUTION_PREFIX}.attackType`,
] as const
// Effect row summaries (e.g. "1d10 force") react to target/method changes above.

function resolutionEffectsArrayField(ctx: ContentFormCtx): FormItem {
  const menu = buildResolutionEffectArrayAddMenu()
  return {
    kind: 'array',
    name: `${RESOLUTION_PREFIX}.effects`,
    addAction: {
      label: RESOLUTION_SECTION_LABELS.addAuthoredEffect,
      menu: {
        ...menu,
        contextDependsOn: [RESOLUTION_PREFIX],
        presentationWhen: (watched) => {
          const resolution = watched[RESOLUTION_PREFIX] as ResolutionFormValues | undefined
          const items = buildResolutionEffectAddMenuItems(
            resolutionFormToSelectionContext(resolution),
          )
          return Object.fromEntries(
            items.map((item) => [
              item.id,
              { disabled: item.disabled, ...(item.note ? { note: item.note } : {}) },
            ]),
          )
        },
      },
    },
    item: {
      variant: 'detailed',
      removable: false,
      removeSlot: {
        name: '_resolutionEffectHeaderRemove',
        render: () => createElement(SpellResolutionEffectRemoveControl),
      },
      collapsible: true,
      header: {
        fallback: (index) => `Effect ${index + 1}`,
        primary: (values, index) => formatEffectRowPrimary(values, index),
        summaryDependsOn: [...RESOLUTION_SUMMARY_DEPENDS_ON],
        summary: (values, _index, watched) => {
          const context = resolutionSelectionContextFromWatched(watched ?? {})
          return formatEffectRowSummary(values, {
            recipient: deriveDefaultEffectRecipient(context),
            targetKind: context.targetKind as ResolutionTargetKind | undefined,
          })
        },
      },
    },
    fields: resolutionEffectItemFields(ctx),
  }
}

function resolutionProjectilesFields(): FormItem[] {
  const projectilesVisibility = combineFieldVisibility(
    visibleWhenResolutionConfigured(),
    visibleWhenApplicationPatternKind('projectiles'),
  )

  return [
    {
      kind: 'group',
      heading: { label: RESOLUTION_SECTION_LABELS.projectiles },
      visibility: projectilesVisibility,
      fields: [
        {
          kind: 'slot',
          composition: 'content',
          name: '_resolutionProjectilesPreview',
          // Live preview of authored projectile labels/count before save.
          render: () => createElement(SpellResolutionProjectilesPreview),
        },
        {
          kind: 'row',
          fields: [
            {
              type: 'number',
              name: `${RESOLUTION_PREFIX}.projectileCount`,
              label: RESOLUTION_FIELD_LABELS.projectileCount,
              min: 1,
              digits: 2,
              width: 'auto',
              required: true,
            },
            {
              type: 'text',
              name: `${RESOLUTION_PREFIX}.projectileUnitLabelSingular`,
              label: RESOLUTION_FIELD_LABELS.projectileUnitLabelSingular,
              width: 'xl',
            },
            {
              type: 'text',
              name: `${RESOLUTION_PREFIX}.projectileUnitLabelPlural`,
              label: RESOLUTION_FIELD_LABELS.projectileUnitLabelPlural,
              width: 'xl',
            },
          ],
        },
      ],
    },
  ]
}

function resolutionOutcomeBranchesGroup(): FormItem {
  return {
    kind: 'group',
    heading: {
      label: RESOLUTION_SECTION_LABELS.outcomeBranches,
      hint: RESOLUTION_SECTION_LABELS.outcomesHint,
    },
    fields: [
      {
        kind: 'slot',
        composition: 'content',
        hostsNestedForm: true,
        name: '_resolutionOutcomes',
        // Branches are method-derived (hit/miss/save); inner fields live in SpellResolutionOutcomes.
        render: () => createElement(SpellResolutionOutcomes),
      },
    ],
  }
}

function resolutionEffectsAndOutcomesGroup(ctx: ContentFormCtx): FormItem {
  return {
    kind: 'group',
    heading: {
      label: RESOLUTION_SECTION_LABELS.effectsAndOutcomes,
      hint: RESOLUTION_SECTION_LABELS.effectsAndOutcomesHint,
    },
    visibility: visibleWhenResolutionConfigured(),
    fields: [
      {
        kind: 'group',
        heading: {
          label: RESOLUTION_SECTION_LABELS.authoredEffects,
          hint: RESOLUTION_SECTION_LABELS.authoredEffectsDescription,
        },
        fields: [
          {
            kind: 'group',
            fields: [resolutionEffectsApplicationLabelDisplay(), resolutionEffectsArrayField(ctx)],
          },
        ],
      },
      resolutionOutcomeBranchesGroup(),
    ],
  }
}

/** Outcome branches subgroup for isolated stories/tests. */
export function resolutionOutcomeBranchesFields(): FormItem[] {
  return [resolutionOutcomeBranchesGroup()]
}

/** Method row and saving-throw follow-up inside the “How it resolves” section group. */
export function resolutionHowItResolvesSlot(): FormItem {
  return {
    kind: 'slot',
    composition: 'group',
    name: '_resolutionHowItResolves',
    items: [
      {
        kind: 'row',
        fields: [
          {
            kind: 'slot',
            composition: 'control',
            name: '_resolutionMethodSelect',
            heading: { label: RESOLUTION_FIELD_LABELS.method },
            width: 'lg',
            render: () => createElement(SpellResolutionMethodSelect),
          },
          {
            kind: 'slot',
            composition: 'control',
            name: '_resolutionApplicationPatternSelect',
            heading: {
              label: RESOLUTION_FIELD_LABELS.applicationPattern,
              hint: RESOLUTION_FIELD_LABELS.applicationPatternHint,
            },
            width: 'lg',
            render: () => createElement(SpellResolutionApplicationPatternSelect),
          },
        ],
      },
      {
        type: 'select',
        name: `${RESOLUTION_PREFIX}.saveAbility`,
        label: RESOLUTION_FIELD_LABELS.saveAbility,
        options: resolutionSaveAbilityOptions,
        width: 'md',
        required: true,
        visibility: visibleWhenMethodKind('saving-throw'),
      },
    ],
  }
}

/** Slot-backed and grouped fields shown when resolution is configured. */
export function configuredResolutionFields(ctx: ContentFormCtx): FormItem[] {
  const configured = visibleWhenResolutionConfigured()
  const creatureTypeOptions = buildActiveCreatureTypeFieldOptions(ctx.creatureTypeVocabulary)
  const targetsMode = visibleWhenSelectionMode('targets')

  return [
    // Dialogs/notices mount here so they share form context but stay out of the layout flow.
    {
      kind: 'slot',
      composition: 'content',
      name: '_resolutionChangeConfirm',
      visibility: configured,
      render: () => createElement(ResolutionChangeConfirmDialog),
    },
    {
      kind: 'slot',
      composition: 'content',
      name: '_resolutionChangeNotice',
      visibility: configured,
      render: () => createElement(SpellResolutionChangeNotice),
    },
    {
      kind: 'group',
      heading: { label: RESOLUTION_SECTION_LABELS.selection },
      visibility: configured,
      fields: [
        {
          kind: 'slot',
          composition: 'control',
          name: '_resolutionSelectionModeSelect',
          heading: { label: RESOLUTION_FIELD_LABELS.selectionMode },
          required: true,
          width: 'md',
          render: () => createElement(ResolutionSelectionModeSelect),
        },
        resolutionSelectionHintsDisplay(),
        {
          kind: 'group',
          heading: { label: 'Targeting' },
          visibility: targetsMode,
          fields: [
            {
              kind: 'slot',
              composition: 'control',
              name: '_resolutionProximitySelect',
              heading: { label: RESOLUTION_FIELD_LABELS.proximityKind },
              required: true,
              width: 'md',
              render: () => createElement(SpellResolutionProximitySelect),
            },
            ...resolutionTargetAuthoringFields({
              prefix: `${RESOLUTION_PREFIX}.target`,
              creatureTypeOptions,
              externalProximitySelect: true,
              sentenceStyle: 'spell',
            }),
          ],
        },
        ...areaGeometryFormFields({
          fieldPrefix: `${RESOLUTION_PREFIX}.areaOfEffect`,
          headingLabel: RESOLUTION_FIELD_LABELS.areaOfEffect,
          shapeHint: 'Mechanical area geometry for resolution preview and execution.',
          visibility: visibleWhenSelectionModeIsOneOf('self', 'point'),
        }),
        ...resolutionOccupantRequirementsFields({
          requirementsPath: `${RESOLUTION_PREFIX}.occupantRequirements`,
          creatureTypeOptions,
          visibility: visibleWhenAreaSelectionMode(),
        }),
      ],
    },
    {
      kind: 'group',
      heading: { label: RESOLUTION_SECTION_LABELS.check },
      visibility: configured,
      fields: [resolutionHowItResolvesSlot()],
    },
    ...resolutionProjectilesFields(), // Only visible when application pattern is projectiles.
    resolutionEffectsAndOutcomesGroup(ctx),
    {
      kind: 'group',
      heading: {
        label: RESOLUTION_SECTION_LABELS.progression,
        hint: RESOLUTION_SECTION_LABELS.progressionHint,
      },
      visibility: configured,
      fields: [
        {
          kind: 'slot',
          composition: 'content',
          hostsNestedForm: true,
          name: '_resolutionProgression',
          render: () => createElement(SpellResolutionProgression),
        },
      ],
    },
    {
      kind: 'slot',
      composition: 'content',
      name: '_resolutionPreview',
      visibility: configured,
      render: () => createElement(SpellResolutionPreview),
    },
  ]
}
