import { useMemo } from 'react'

import {
  resolveSpellPickerItems,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type ChoiceSet,
} from '@rpg/contracts'

import { enrichSpellPickerItems } from '../../../../lib/spells/spell-picker-search.lib'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import { SpellPickerDrawer } from '../../../spells/picker/spell-picker-drawer'
import {
  SPELL_PICKER_MODE_CANTRIPS,
  SPELL_PICKER_MODE_SPELLS,
  type SpellPickerMode,
} from '../../../spells/picker/spell-picker-drawer.types'

function spellPickerModeForChoiceSet(choiceSet: ChoiceSet): SpellPickerMode {
  return choiceSet.choiceType === 'cantrip' ? SPELL_PICKER_MODE_CANTRIPS : SPELL_PICKER_MODE_SPELLS
}

export type SpellsStepPickerProps = {
  className: string
  draft: CharacterBuilderDraft
  context: CharacterBuildContext
  choiceSet: ChoiceSet
  initialSpellLevel?: number
  applyChoiceSelection: BuilderStepSessionMutations['applyChoiceSelection']
  onClose: () => void
}

export function SpellsStepPicker({
  className,
  draft,
  context,
  choiceSet,
  initialSpellLevel,
  applyChoiceSelection,
  onClose,
}: SpellsStepPickerProps) {
  const mode = spellPickerModeForChoiceSet(choiceSet)
  const items = useMemo(
    () =>
      enrichSpellPickerItems(
        resolveSpellPickerItems({
          draft,
          context,
          choiceSetId: choiceSet.id,
        }),
      ),
    [choiceSet.id, context, draft],
  )
  const selectedIds = draft.choiceSelections[choiceSet.id] ?? []
  const recommendationsEnabled = useMemo(
    () => items.some((item) => item.state.isRecommended),
    [items],
  )
  const cantripChoiceSet = mode === SPELL_PICKER_MODE_CANTRIPS ? choiceSet : undefined
  const spellChoiceSet = mode === SPELL_PICKER_MODE_SPELLS ? choiceSet : undefined

  return (
    <SpellPickerDrawer
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      characterClassName={className}
      cantripChoiceSet={cantripChoiceSet}
      spellChoiceSet={spellChoiceSet}
      cantripSelectedIds={mode === SPELL_PICKER_MODE_CANTRIPS ? selectedIds : []}
      spellSelectedIds={mode === SPELL_PICKER_MODE_SPELLS ? selectedIds : []}
      cantripItems={mode === SPELL_PICKER_MODE_CANTRIPS ? items : []}
      spellItems={mode === SPELL_PICKER_MODE_SPELLS ? items : []}
      initialMode={mode}
      initialSpellLevel={initialSpellLevel}
      recommendationsEnabled={recommendationsEnabled}
      onSelectSpell={(_, spellId) => {
        if (selectedIds.includes(spellId)) return
        applyChoiceSelection(choiceSet.id, [...selectedIds, spellId])
      }}
      onRemoveSpell={(_, spellId) => {
        applyChoiceSelection(
          choiceSet.id,
          selectedIds.filter((id) => id !== spellId),
        )
      }}
    />
  )
}
