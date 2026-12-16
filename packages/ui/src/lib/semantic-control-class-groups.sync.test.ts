import { describe, expect, it } from 'vitest'

import {
  UI_ALERT_APPEARANCE_CLASSES,
  UI_ALERT_DENSITY_CLASSES,
} from '../components/alert/alert.variants'
import { UI_BADGE_APPEARANCE_CLASSES } from '../components/status/badge-appearance.lib'
import { UI_BORDER_STRENGTH_CLASSES } from '../components/border-strength/border-strength'
import {
  UI_DIALOG_PANEL_FILL_CLASSES,
  UI_DIALOG_PANEL_GEOMETRY_CLASSES,
} from '../components/dialog/panel/dialog-panel.variants'
import {
  UI_BUTTON_APPEARANCE_CLASSES,
  UI_BUTTON_SIZE_CLASSES,
  UI_BUTTON_TEXT_GEOMETRY_CLASSES,
  BUTTON_APPEARANCE_SPECS,
  BUTTON_SIZE_SPECS,
  TEXT_BUTTON_SIZE_CLASS,
  UI_BUTTON_ATTACHED_SIZE_CLASS,
} from '../components/button/button.styles'
import {
  UI_CHOICE_CONTROL_INDICATOR_SIZE_CLASSES,
  UI_CHOICE_CONTROL_KIND_CLASSES,
  CHOICE_CONTROL_INDICATOR_SIZE_SPECS,
  CHOICE_CONTROL_KIND_SPECS,
} from '../components/choice/choice-control.styles'
import {
  UI_COMPACT_CONTROL_SIZE_CLASSES,
  COMPACT_CONTROL_RECIPE_SPECS,
} from '../components/compact-control/compact-control.styles'
import { UI_BADGE_SIZE_CLASSES } from '../components/status/badge.variants'
import {
  CHIP_SIZES,
  UI_CHIP_REMOVE_SIZE_CLASSES,
  UI_CHIP_SIZE_CLASSES,
} from '../components/status/chip.lib'
import {
  UI_FIELD_CONTROL_DIGITS_SIZE_CLASSES,
  UI_FIELD_CONTROL_MULTILINE_SIZE_CLASSES,
  UI_FIELD_CONTROL_SIZE_CLASSES,
  FIELD_CONTROL_DIGITS_SIZE_SPECS,
  FIELD_CONTROL_MULTILINE_SIZE_SPECS,
  FIELD_CONTROL_SIZE_SPECS,
} from '../components/field/anatomy/field-control.styles'
import {
  UI_FIELD_GROUP_SIZE_CLASSES,
  FIELD_GROUP_SIZE_SPECS,
} from '../components/field/groups/field-group.styles'
import {
  UI_FLOATING_LABEL_SIZE_CLASSES,
  FLOATING_LABEL_SIZE_SPECS,
} from '../components/field/anatomy/floating-label-field.styles'
import {
  UI_INTERACTIVE_ROW_HOVER_CLASSES,
  UI_INTERACTIVE_ROW_SELECTED_CLASSES,
  UI_INTERACTIVE_ROW_HOVER_CLASS,
  UI_INTERACTIVE_ROW_SELECTED_CLASS,
  UI_INTERACTIVE_ROW_FILL_SURFACE_CLASS,
  UI_INTERACTIVE_ROW_EMPHASIS_FILL_CLASS,
} from '../components/list/interactive-row.styles'
import * as classGroups from './semantic-control-class-groups'

function expectSameSet(actual: readonly string[], expected: readonly string[], label: string) {
  expect(new Set(actual), label).toEqual(new Set(expected))
}

describe('semantic-control-class-groups sync', () => {
  it('re-exports twMerge groups from styling owners', () => {
    expectSameSet(
      classGroups.UI_BORDER_STRENGTH_CLASSES,
      UI_BORDER_STRENGTH_CLASSES,
      'border strength',
    )
    expectSameSet(
      classGroups.UI_DIALOG_PANEL_FILL_CLASSES,
      UI_DIALOG_PANEL_FILL_CLASSES,
      'dialog panel fill',
    )
    expectSameSet(
      classGroups.UI_DIALOG_PANEL_GEOMETRY_CLASSES,
      UI_DIALOG_PANEL_GEOMETRY_CLASSES,
      'dialog panel geometry',
    )
    expectSameSet(
      classGroups.UI_BUTTON_APPEARANCE_CLASSES,
      UI_BUTTON_APPEARANCE_CLASSES,
      'button appearance',
    )
    expectSameSet(classGroups.UI_BUTTON_SIZE_CLASSES, UI_BUTTON_SIZE_CLASSES, 'button size')
    expectSameSet(
      classGroups.UI_BUTTON_TEXT_GEOMETRY_CLASSES,
      UI_BUTTON_TEXT_GEOMETRY_CLASSES,
      'button text geometry',
    )
    expectSameSet(
      classGroups.UI_FIELD_CONTROL_SIZE_CLASSES,
      UI_FIELD_CONTROL_SIZE_CLASSES,
      'field size',
    )
    expectSameSet(
      classGroups.UI_BADGE_APPEARANCE_CLASSES,
      UI_BADGE_APPEARANCE_CLASSES,
      'badge appearance',
    )
  })

  it('derives button twMerge classes from specs', () => {
    expectSameSet(
      UI_BUTTON_APPEARANCE_CLASSES,
      BUTTON_APPEARANCE_SPECS.map((spec) => spec.className),
      'button appearance specs',
    )
    expectSameSet(
      UI_BUTTON_SIZE_CLASSES,
      [...BUTTON_SIZE_SPECS.map((spec) => spec.className), UI_BUTTON_ATTACHED_SIZE_CLASS],
      'button size specs',
    )
    expectSameSet(
      UI_BUTTON_TEXT_GEOMETRY_CLASSES,
      Object.values(TEXT_BUTTON_SIZE_CLASS),
      'button text geometry map',
    )
  })

  it('derives field and choice twMerge classes from specs', () => {
    expectSameSet(
      UI_FIELD_CONTROL_SIZE_CLASSES,
      FIELD_CONTROL_SIZE_SPECS.map((spec) => spec.className),
      'field control sizes',
    )
    expectSameSet(
      UI_FIELD_CONTROL_MULTILINE_SIZE_CLASSES,
      FIELD_CONTROL_MULTILINE_SIZE_SPECS.map((spec) => spec.className),
      'field multiline sizes',
    )
    expectSameSet(
      UI_FIELD_CONTROL_DIGITS_SIZE_CLASSES,
      FIELD_CONTROL_DIGITS_SIZE_SPECS.map((spec) => spec.className),
      'field digit sizes',
    )
    expectSameSet(
      UI_CHOICE_CONTROL_KIND_CLASSES,
      CHOICE_CONTROL_KIND_SPECS.map((spec) => spec.className),
      'choice kinds',
    )
    expectSameSet(
      UI_CHOICE_CONTROL_INDICATOR_SIZE_CLASSES,
      CHOICE_CONTROL_INDICATOR_SIZE_SPECS.map((spec) => spec.className),
      'choice indicator sizes',
    )
  })

  it('derives badge, chip, field group, and floating label classes from specs', () => {
    expectSameSet(
      UI_BADGE_SIZE_CLASSES,
      ['ui-badge--sm', 'ui-badge--md', 'ui-badge--lg'],
      'badge sizes',
    )
    expectSameSet(
      UI_CHIP_SIZE_CLASSES,
      CHIP_SIZES.map((size) => `ui-chip--${size}`),
      'chip sizes',
    )
    expectSameSet(
      UI_CHIP_REMOVE_SIZE_CLASSES,
      CHIP_SIZES.map((size) => `ui-chip__remove--${size}`),
      'chip remove sizes',
    )
    expectSameSet(
      UI_FIELD_GROUP_SIZE_CLASSES,
      FIELD_GROUP_SIZE_SPECS.map((spec) => spec.className),
      'field group sizes',
    )
    expectSameSet(
      UI_FLOATING_LABEL_SIZE_CLASSES,
      FLOATING_LABEL_SIZE_SPECS.map((spec) => spec.className),
      'floating label sizes',
    )
    expectSameSet(
      UI_COMPACT_CONTROL_SIZE_CLASSES.slice(0, COMPACT_CONTROL_RECIPE_SPECS.length),
      COMPACT_CONTROL_RECIPE_SPECS.map((spec) => spec.className),
      'compact control recipes',
    )
  })

  it('derives alert and interactive row classes from vocabulary', () => {
    expect(UI_ALERT_APPEARANCE_CLASSES.every((name) => name.startsWith('ui-alert--'))).toBe(true)
    expect(UI_ALERT_DENSITY_CLASSES.every((name) => name.startsWith('ui-alert--'))).toBe(true)
    expectSameSet(
      UI_INTERACTIVE_ROW_HOVER_CLASSES,
      Object.values(UI_INTERACTIVE_ROW_HOVER_CLASS),
      'interactive row hover',
    )
    expectSameSet(
      UI_INTERACTIVE_ROW_SELECTED_CLASSES,
      [
        ...Object.values(UI_INTERACTIVE_ROW_SELECTED_CLASS),
        UI_INTERACTIVE_ROW_FILL_SURFACE_CLASS,
        UI_INTERACTIVE_ROW_EMPHASIS_FILL_CLASS,
      ],
      'interactive row selected',
    )
  })
})
