import * as React from 'react'

import type { CharacterBuildCatalogIndex } from '@rpg/contracts'
import { Button, CATALOG_PICKER_ADD_LABEL, resolvePickerActionFailureStatus, Text } from '@rpg/ui'

import {
  DrawerContext,
  RelationshipDrawerSubjectField,
  toDrawerEntityBlockModel,
} from '@/features/content'

import { createCharacterClassFilterLabelResolver } from '../../../lib/display/format-content-reference-label'
import { buildCharacterEntityContextPresentation } from '../../../lib/display/character-entity-summary.lib'
import {
  buildCharacterPickerOptionEntitySummary,
  type CharacterPickerOption,
} from '../../../lib/picker/character-picker-option.lib'
import {
  PERSON_CONNECTION_ROLE_OPTIONS,
  type PersonConnectionRoleOption,
} from '../../../lib/relationship/connection-role-catalog'
import { CharacterPickerDrawer } from './character-picker-drawer'
import { PersonRelationshipRoleStep } from './person-relationship-role-step'

export type PersonRelationshipAddDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  characters: readonly CharacterPickerOption[]
  catalogIndex?: CharacterBuildCatalogIndex | null
  presetRole?: PersonConnectionRoleOption
  onAdd: (input: { characterId: string; role: PersonConnectionRoleOption }) => void | Promise<void>
}

function resolveSubmitError(error: unknown): string {
  return error instanceof Error && error.message.trim().length > 0
    ? error.message
    : resolvePickerActionFailureStatus(CATALOG_PICKER_ADD_LABEL)
}

// Orchestrator: picker → role selection → confirm for person draft edges.
// fallow-ignore-next-line complexity
export function PersonRelationshipAddDrawer({
  open,
  onOpenChange,
  characters,
  catalogIndex,
  presetRole,
  onAdd,
}: PersonRelationshipAddDrawerProps) {
  const resolveClassLabel = React.useMemo(
    () => createCharacterClassFilterLabelResolver(catalogIndex),
    [catalogIndex],
  )
  const [selectedCharacterId, setSelectedCharacterId] = React.useState<string | null>(null)
  const [selectedRoleId, setSelectedRoleId] = React.useState<string | null>(presetRole?.id ?? null)
  const [pending, setPending] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)

  const resetSession = React.useCallback(() => {
    setSelectedCharacterId(null)
    setSelectedRoleId(presetRole?.id ?? null)
    setPending(false)
    setSubmitError(null)
  }, [presetRole?.id])

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (pending) return
      if (!nextOpen) resetSession()
      onOpenChange(nextOpen)
    },
    [onOpenChange, pending, resetSession],
  )

  const selectedCharacter = characters.find((character) => character.id === selectedCharacterId)
  const selectedRole = PERSON_CONNECTION_ROLE_OPTIONS.find((role) => role.id === selectedRoleId)
  const showRoleStep = Boolean(selectedCharacterId) && !presetRole
  const showConfirmStep = Boolean(selectedCharacterId) && Boolean(presetRole ?? selectedRole)
  const showFollowUp = showRoleStep || showConfirmStep
  const drawerTitle = presetRole?.shortcutLabel ?? 'Add person'

  const returnToBrowse = React.useCallback(() => {
    setSelectedCharacterId(null)
    setSelectedRoleId(presetRole?.id ?? null)
    setSubmitError(null)
  }, [presetRole?.id])

  const commitAdd = React.useCallback(async () => {
    const role = presetRole ?? selectedRole
    if (!selectedCharacterId || !role || pending) return

    setPending(true)
    setSubmitError(null)
    try {
      await onAdd({ characterId: selectedCharacterId, role })
      onOpenChange(false)
    } catch (error) {
      setSubmitError(resolveSubmitError(error))
    } finally {
      setPending(false)
    }
  }, [onAdd, onOpenChange, pending, presetRole, selectedCharacterId, selectedRole])

  const pickerItems = characters.map((character) => ({
    character,
    selected: false,
    disabled: false,
  }))

  return (
    <CharacterPickerDrawer
      open={open}
      closeOnSelect={false}
      onOpenChange={handleOpenChange}
      title={drawerTitle}
      items={pickerItems}
      resolveClassLabel={resolveClassLabel}
      rowActionLabel="Choose"
      onSelect={(characterId) => {
        setSelectedCharacterId(characterId)
      }}
      bodyReplacement={
        showFollowUp ? (
          <div className="flex flex-col gap-6">
            {selectedCharacter ? (
              <DrawerContext
                entities={[
                  toDrawerEntityBlockModel(
                    buildCharacterEntityContextPresentation(
                      buildCharacterPickerOptionEntitySummary(selectedCharacter),
                    ),
                  ),
                ]}
              />
            ) : null}
            {presetRole ? (
              <RelationshipDrawerSubjectField label="Relationship" value={presetRole.label} />
            ) : null}
            {showRoleStep && selectedCharacter ? (
              <PersonRelationshipRoleStep
                characterName={selectedCharacter.name}
                selectedRoleId={selectedRoleId}
                onSelectedRoleIdChange={setSelectedRoleId}
              />
            ) : null}
            {submitError ? (
              <Text variant="destructive" role="alert">
                {submitError}
              </Text>
            ) : null}
          </div>
        ) : undefined
      }
      footer={
        showFollowUp ? (
          <>
            <Button type="button" variant="outline" disabled={pending} onClick={returnToBrowse}>
              Back
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="button"
              disabled={pending || !showConfirmStep || (!presetRole && !selectedRole)}
              onClick={() => {
                void commitAdd()
              }}
            >
              Add
            </Button>
          </>
        ) : undefined
      }
    />
  )
}
