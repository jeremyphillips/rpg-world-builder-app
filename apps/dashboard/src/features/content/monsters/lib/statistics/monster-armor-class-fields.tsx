import {
  armorClassFromProtection,
  fixedAcDisplayBounds,
  formatArmorClassContributionHint,
  getNaturalArmorBonusFieldLabel,
} from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { MonsterArmorClassPreview } from '../../components/form/slots/statistics/armor-class-preview.slot'
import { MonsterArmorSlotAction } from '../../components/form/statistics/armor-slot'
import {
  BodyArmorSlot,
  ShieldSlot,
} from '../../components/form/slots/statistics/armor-class-equipment.slot'
import {
  MONSTER_ARMOR_CLASS_HEADING,
  MONSTER_BODY_ARMOR_SLOT_HEADING,
  MONSTER_SHIELD_SLOT_HEADING,
} from './monster-statistics-form-labels'
const ARMOR_AND_SHIELD_LEGEND = 'Armor & shield'
const MANUAL_AC_OVERRIDE_LABEL = 'Manual AC override'
const FIXED_ARMOR_CLASS_LABEL = 'Fixed Armor Class'
const USE_FIXED_ARMOR_CLASS_LABEL = 'Use fixed Armor Class'
const USE_FIXED_ARMOR_CLASS_HINT =
  "Use when the normal calculation doesn't apply. Replaces the calculated result."

export function monsterArmorClassFields(ctx: ContentFormCtx): FormItem[] {
  const fixedBounds = ctx.armorClassRules ? fixedAcDisplayBounds(ctx.armorClassRules) : undefined
  const fixedDefault = ctx.armorClassRules
    ? armorClassFromProtection(ctx.armorClassRules, 0)
    : undefined
  return [
    {
      kind: 'group',
      heading: {
        label: MONSTER_ARMOR_CLASS_HEADING,
        hint: "Configure the creature's defenses and Armor Class.",
      },
      fields: [
        {
          kind: 'slot',
          composition: 'content',
          name: 'armorClass.preview',
          boundNames: [],
          render: () => <MonsterArmorClassPreview ctx={ctx} />,
        },
        {
          type: 'number',
          name: 'armorClass.naturalArmorBonus',
          label: getNaturalArmorBonusFieldLabel(),
          ...(ctx.armorClassRules
            ? {
                hint: formatArmorClassContributionHint(ctx.armorClassRules, 'unarmored'),
              }
            : {}),
          labelPosition: 'settings',
          control: 'stepper',
          min: 0,
          defaultValue: 0,
          digits: 2,
          separator: 'subtle',
        },
        {
          kind: 'group',
          heading: { label: ARMOR_AND_SHIELD_LEGEND, labelVisibility: 'srOnly' },
          fields: [
            {
              kind: 'columns',
              columns: [
                {
                  fields: [
                    {
                      kind: 'group',
                      heading: {
                        label: MONSTER_BODY_ARMOR_SLOT_HEADING,
                        action: <MonsterArmorSlotAction slot="body-armor" ctx={ctx} />,
                      },
                      headingScale: 'field',
                      fields: [
                        {
                          kind: 'slot',
                          composition: 'content',
                          name: 'armorClass.bodyArmor',
                          sharedBindingNames: ['armorClass.bodyArmor'],
                          render: () => <BodyArmorSlot ctx={ctx} />,
                        },
                      ],
                    },
                  ],
                },
                {
                  fields: [
                    {
                      kind: 'group',
                      heading: {
                        label: MONSTER_SHIELD_SLOT_HEADING,
                        action: <MonsterArmorSlotAction slot="shield" ctx={ctx} />,
                      },
                      headingScale: 'field',
                      fields: [
                        {
                          kind: 'slot',
                          composition: 'content',
                          name: 'armorClass.shield',
                          sharedBindingNames: ['armorClass.shield'],
                          render: () => <ShieldSlot ctx={ctx} />,
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          kind: 'group',
          heading: { label: MANUAL_AC_OVERRIDE_LABEL },
          headingScale: 'field',
          disclosure: {
            variant: 'legend',
            defaultOpen: false,
            persistOpen: false,
          },
          fields: [
            {
              kind: 'dependent',
              controller: {
                type: 'checkbox',
                name: 'armorClass.useFixedAc',
                label: USE_FIXED_ARMOR_CLASS_LABEL,
                hint: USE_FIXED_ARMOR_CLASS_HINT,
                defaultValue: false,
              },
              dependents: {
                visibility: {
                  dependsOn: ['armorClass.useFixedAc'],
                  visibleWhen: (watched) => watched['armorClass.useFixedAc'] === true,
                },
                fields: [
                  {
                    type: 'number',
                    name: 'armorClass.fixedValue',
                    label: FIXED_ARMOR_CLASS_LABEL,
                    labelPosition: 'settings',
                    control: 'stepper',
                    min: fixedBounds ? (fixedBounds.min ?? Number.MIN_SAFE_INTEGER) : 0,
                    ...(fixedBounds ? { max: fixedBounds.max ?? Number.MAX_SAFE_INTEGER } : {}),
                    ...(fixedDefault !== undefined
                      ? { defaultValue: fixedDefault }
                      : { defaultValue: 10 }),
                    digits: 2,
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  ]
}
