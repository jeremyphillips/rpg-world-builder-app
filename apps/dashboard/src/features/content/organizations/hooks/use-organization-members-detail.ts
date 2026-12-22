import * as React from 'react'

import type { Organization } from '@rpg/contracts'
import { getErrorMessage, resolveOrganizationMembershipMetadata } from '@rpg/contracts'
import { useQueryClient } from '@tanstack/react-query'

import { useCampaignCharacters, useCanManageCampaign } from '@/features/campaign'
import type { CreatedContentResult } from '@/lib/create-flow'
import {
  createCharacterRelationship,
  createCharacterRelationshipIdempotencyKey,
  deleteCharacterRelationship,
  invalidateCharacterRelationshipQueries,
  listCharacterRelationships,
  updateCharacterRelationship,
  createCharacterClassFilterLabelResolver,
  useCampaignNpcBuildContext,
  useNpcs,
  type CharacterRelationshipSubjectKind,
} from '@/features/character'

import { buildLocationConnectedPartyCharactersById } from '../../locations/lib/connected-parties/location-connected-party-character-options.lib'
import type {
  OrganizationMemberPickerCandidate,
  OrganizationMemberPickerCommit,
} from '../lib/members/organization-member-picker-drawer.lib'
import {
  buildOrganizationMemberRows,
  type OrganizationMemberRowVm,
} from '../lib/members/build-organization-member-rows'
import { ORGANIZATION_EMPTY_SECTION_TEXT } from '../lib/organization-display'
import { buildOrganizationMemberSelectionPolicy } from '../lib/members/organization-member-selection-policy.lib'
import {
  ORGANIZATION_MEMBER_ADD_FAILED,
  ORGANIZATION_MEMBERS_MUTATION_ERROR,
} from '../lib/members/organization-members.constants'
import { useOrganizationMembers } from './use-organization-members'

const UPDATE_MEMBERSHIP_FAILED = 'Could not update this membership.'
const REMOVE_MEMBER_FAILED = 'Could not remove this member.'

export type OrganizationMembersDrawerState =
  | { mode: 'add' }
  | { mode: 'createNpc' }
  | { mode: 'edit'; row: OrganizationMemberRowVm }
  | { mode: 'remove'; row: OrganizationMemberRowVm }

function subjectKindFor(
  row: Pick<OrganizationMemberRowVm, 'characterType'>,
): CharacterRelationshipSubjectKind {
  return row.characterType === 'npc' ? 'npc' : 'pc'
}

async function findOrganizationMembershipEdge(
  campaignId: string,
  characterId: string,
  organizationId: string,
) {
  const response = await listCharacterRelationships(campaignId, characterId, {
    kinds: ['organizationMembership'],
    limit: 50,
  })

  return response.items.find(
    (row) =>
      row.kind === 'organizationMembership' &&
      row.target?.type === 'organization' &&
      row.target.id === organizationId,
  )
}

export function useOrganizationMembersDetail(
  campaignId: string,
  organization: Pick<
    Organization,
    | 'id'
    | 'name'
    | 'organizationDomain'
    | 'organizationForm'
    | 'functions'
    | 'practices'
    | 'members'
  >,
) {
  const organizationId = organization.id
  const canManage = useCanManageCampaign(campaignId)
  const queryClient = useQueryClient()
  const membersQuery = useOrganizationMembers(campaignId, organizationId)
  const campaignCharactersQuery = useCampaignCharacters(canManage ? campaignId : undefined)
  const npcsQuery = useNpcs(canManage ? campaignId : undefined)
  const candidatesPending = campaignCharactersQuery.isPending || npcsQuery.isPending
  const {
    catalogIndex,
    context: npcBuildContext,
    isError: npcBuildContextIsError,
    unavailable: npcBuildContextUnavailable,
  } = useCampaignNpcBuildContext(canManage ? campaignId : undefined)

  const [drawerState, setDrawerState] = React.useState<OrganizationMembersDrawerState | null>(null)
  const [mutationError, setMutationError] = React.useState<string | null>(null)
  const [pendingCharacterId, setPendingCharacterId] = React.useState<string>()

  const members = React.useMemo(
    () =>
      membersQuery.data
        ? buildOrganizationMemberRows(membersQuery.data, { campaignId })
        : { rows: [], total: 0 },
    [campaignId, membersQuery.data],
  )

  const membersByCharacterId = React.useMemo(
    () => new Map(members.rows.map((row) => [row.characterId, row])),
    [members.rows],
  )

  const candidates = React.useMemo<OrganizationMemberPickerCandidate[]>(() => {
    if (!canManage) return []
    const characters = buildLocationConnectedPartyCharactersById(
      campaignCharactersQuery.data ?? [],
      npcsQuery.data ?? [],
      catalogIndex,
      { context: npcBuildContext ?? undefined },
    )
    return [...characters.values()].map((character) => {
      const member = membersByCharacterId.get(character.id)

      return {
        ...character,
        isMember: member !== undefined,
        ...(member?.title !== undefined ? { membershipTitle: member.title } : {}),
      }
    })
  }, [
    campaignCharactersQuery.data,
    canManage,
    catalogIndex,
    membersByCharacterId,
    npcBuildContext,
    npcsQuery.data,
  ])

  const invalidate = React.useCallback(
    async (input: { characterId: string; subjectKind: CharacterRelationshipSubjectKind }) =>
      invalidateCharacterRelationshipQueries(queryClient, {
        campaignId,
        characters: [{ characterId: input.characterId, subjectKind: input.subjectKind }],
        organizationIds: [organizationId],
      }),
    [campaignId, organizationId, queryClient],
  )

  const handleAddMember = React.useCallback(
    async (commit: OrganizationMemberPickerCommit) => {
      setMutationError(null)
      try {
        await createCharacterRelationship(campaignId, {
          idempotencyKey: createCharacterRelationshipIdempotencyKey(),
          relationship: {
            kind: 'organizationMembership',
            characterId: commit.characterId,
            organizationId,
            details: {
              lifecycle: 'current',
              membershipTitleId: commit.membershipTitleId,
            },
          },
        })
        await invalidate({
          characterId: commit.characterId,
          subjectKind: subjectKindFor(commit),
        })
      } catch (error) {
        throw new Error(getErrorMessage(error, ORGANIZATION_MEMBER_ADD_FAILED), { cause: error })
      }
    },
    [campaignId, invalidate, organizationId],
  )

  /** Quick NPC nested create succeeded — refresh roster reads and close all overlays. */
  const handleQuickNpcContentCreated = React.useCallback(
    async (result: CreatedContentResult) => {
      if (result.contentType !== 'npcs') return
      await invalidate({ characterId: result.id, subjectKind: 'npc' })
      setDrawerState(null)
    },
    [invalidate],
  )

  const editingRow = drawerState?.mode === 'edit' ? drawerState.row : null

  const handleSaveMembership = React.useCallback(
    async (membershipTitleRadioValue?: string) => {
      if (!editingRow) return
      if (membershipTitleRadioValue === undefined || membershipTitleRadioValue.trim() === '') {
        setMutationError('Choose a membership title before saving.')
        return
      }
      const metadata = resolveOrganizationMembershipMetadata({
        titles: organization.members.titles ?? [],
        selectedMembershipTitleId: membershipTitleRadioValue,
      })

      setMutationError(null)
      try {
        const edge = await findOrganizationMembershipEdge(
          campaignId,
          editingRow.characterId,
          organizationId,
        )
        if (!edge) {
          throw new Error(UPDATE_MEMBERSHIP_FAILED)
        }

        await updateCharacterRelationship(campaignId, edge.relationshipId, {
          expectedRevision: edge.revision,
          details: { membershipTitleId: metadata.membershipTitleId ?? null },
        })
        await invalidate({
          characterId: editingRow.characterId,
          subjectKind: subjectKindFor(editingRow),
        })
      } catch (error) {
        throw new Error(getErrorMessage(error, UPDATE_MEMBERSHIP_FAILED), { cause: error })
      }
    },
    [
      campaignId,
      editingRow,
      invalidate,
      organization.functions,
      organization.members.titles,
      organization.practices,
      organization.organizationDomain,
      organization.organizationForm,
      organizationId,
    ],
  )

  const removeMember = React.useCallback(
    async (row: OrganizationMemberRowVm) => {
      setPendingCharacterId(row.characterId)
      try {
        const edge = await findOrganizationMembershipEdge(
          campaignId,
          row.characterId,
          organizationId,
        )
        if (!edge) {
          throw new Error(REMOVE_MEMBER_FAILED)
        }

        await deleteCharacterRelationship(campaignId, edge.relationshipId, {
          expectedRevision: edge.revision,
        })
        await invalidate({ characterId: row.characterId, subjectKind: subjectKindFor(row) })
      } finally {
        setPendingCharacterId(undefined)
      }
    },
    [campaignId, invalidate, organizationId],
  )

  /** Edit-drawer remove — rethrows so the drawer can render the failure inline. */
  const handleRemoveFromEditDrawer = React.useCallback(async () => {
    if (!editingRow) return
    setMutationError(null)
    try {
      await removeMember(editingRow)
    } catch (error) {
      throw new Error(getErrorMessage(error, REMOVE_MEMBER_FAILED), { cause: error })
    }
  }, [editingRow, removeMember])

  /** Row-overflow remove — the ConfirmDialog has no inline error slot, so surface it on the panel. */
  const handleConfirmRemoveMember = React.useCallback(async () => {
    if (drawerState?.mode !== 'remove') return
    const row = drawerState.row
    setMutationError(null)
    try {
      await removeMember(row)
      setDrawerState(null)
    } catch (error) {
      setMutationError(getErrorMessage(error, ORGANIZATION_MEMBERS_MUTATION_ERROR))
    }
  }, [drawerState, removeMember])

  const buildContextFailed =
    npcBuildContextIsError ||
    (npcBuildContextUnavailable !== null && npcBuildContextUnavailable.kind !== 'loading')

  const memberSelectionPolicy = React.useMemo(
    () =>
      buildOrganizationMemberSelectionPolicy({
        classAffinityIds: organization.members.classAffinityIds,
        speciesAffinityIds: organization.members.speciesAffinityIds,
        npcBuildContext,
        buildContextFailed,
      }),
    [
      buildContextFailed,
      npcBuildContext,
      organization.members.classAffinityIds,
      organization.members.speciesAffinityIds,
    ],
  )

  const openAddDrawer = React.useCallback(() => setDrawerState({ mode: 'add' }), [])
  const openCreateNpcModal = React.useCallback(() => setDrawerState({ mode: 'createNpc' }), [])
  const cancelCreateNpcModal = React.useCallback(() => setDrawerState({ mode: 'add' }), [])
  const openEditDrawer = React.useCallback(
    (row: OrganizationMemberRowVm) => setDrawerState({ mode: 'edit', row }),
    [],
  )
  const openRemoveConfirm = React.useCallback(
    (row: OrganizationMemberRowVm) => setDrawerState({ mode: 'remove', row }),
    [],
  )
  const closeDrawer = React.useCallback(() => setDrawerState(null), [])

  /** Quick NPC availability for the Add member drawer — buildContext is null until it resolves. */
  const quickNpc = React.useMemo(
    () => ({
      campaignId,
      buildContext: npcBuildContext,
      buildContextFailed:
        npcBuildContextIsError ||
        (npcBuildContextUnavailable !== null && npcBuildContextUnavailable.kind !== 'loading'),
    }),
    [campaignId, npcBuildContext, npcBuildContextIsError, npcBuildContextUnavailable],
  )
  const resolveClassLabel = React.useMemo(
    () => createCharacterClassFilterLabelResolver(catalogIndex),
    [catalogIndex],
  )

  return {
    canManage,
    members,
    emptyText: ORGANIZATION_EMPTY_SECTION_TEXT.members,
    membersQuery,
    candidates,
    candidatesPending,
    resolveClassLabel,
    drawerState,
    editingRow,
    removingRow: drawerState?.mode === 'remove' ? drawerState.row : null,
    mutationError,
    pendingCharacterId,
    quickNpc,
    memberSelectionPolicy,
    openAddDrawer,
    openCreateNpcModal,
    cancelCreateNpcModal,
    handleQuickNpcContentCreated,
    openEditDrawer,
    openRemoveConfirm,
    closeDrawer,
    handleAddMember,
    handleSaveMembership,
    handleRemoveFromEditDrawer,
    handleConfirmRemoveMember,
  }
}
