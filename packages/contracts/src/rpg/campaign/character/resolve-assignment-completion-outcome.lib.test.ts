import { describe, expect, it } from 'vitest'

import {
  assignmentConflictOutcome,
  assignmentTransactionsUnavailableOutcome,
  resolveAssignmentWriteControlPreImage,
  resolveCampaignCharacterAssignmentRelationshipTransition,
  resolveReadyAssignmentCompletionOutcome,
} from './resolve-assignment-completion-outcome.lib'

describe('resolveReadyAssignmentCompletionOutcome', () => {
  const campaignId = 'camp_1'

  it('returns idempotent for source:existing when id matches ready control', () => {
    expect(
      resolveReadyAssignmentCompletionOutcome({
        campaignId,
        health: 'ready',
        controlledCharacterId: 'char_a',
        characterSource: { kind: 'existing', characterId: 'char_a' },
      }),
    ).toEqual({
      outcome: 'idempotent',
      campaignId,
      characterId: 'char_a',
    })
  })

  it('returns already_complete for source:new while ready', () => {
    expect(
      resolveReadyAssignmentCompletionOutcome({
        campaignId,
        health: 'ready',
        controlledCharacterId: 'char_a',
        characterSource: { kind: 'new' },
      }),
    ).toEqual({
      outcome: 'already_complete',
      campaignId,
      currentCharacterId: 'char_a',
    })
  })

  it('returns already_complete for source:existing with a different id', () => {
    expect(
      resolveReadyAssignmentCompletionOutcome({
        campaignId,
        health: 'ready',
        controlledCharacterId: 'char_a',
        characterSource: { kind: 'existing', characterId: 'char_b' },
      }),
    ).toEqual({
      outcome: 'already_complete',
      campaignId,
      currentCharacterId: 'char_a',
    })
  })
})

describe('resolveCampaignCharacterAssignmentRelationshipTransition', () => {
  it('maps awaiting assignment to initial and repair arms to reconnect', () => {
    expect(resolveCampaignCharacterAssignmentRelationshipTransition('awaiting_assignment')).toBe(
      'initial',
    )
    expect(
      resolveCampaignCharacterAssignmentRelationshipTransition(
        'repair.participation_without_control',
      ),
    ).toBe('reconnect')
    expect(
      resolveCampaignCharacterAssignmentRelationshipTransition(
        'repair.control_without_participation',
      ),
    ).toBe('reconnect')
    expect(resolveCampaignCharacterAssignmentRelationshipTransition('ready')).toBe(null)
  })
})

describe('resolveAssignmentWriteControlPreImage', () => {
  it('expects null control for initial assign', () => {
    expect(
      resolveAssignmentWriteControlPreImage({
        health: 'awaiting_assignment',
        controlledCharacterId: null,
        characterId: 'char_1',
      }),
    ).toBe(null)
  })

  it('expects repair control id to match on reconnect', () => {
    expect(
      resolveAssignmentWriteControlPreImage({
        health: 'repair.control_without_participation',
        controlledCharacterId: 'char_1',
        characterId: 'char_1',
      }),
    ).toBe('char_1')
  })

  it('conflicts when reconnect id does not match control', () => {
    expect(
      resolveAssignmentWriteControlPreImage({
        health: 'repair.control_without_participation',
        controlledCharacterId: 'char_1',
        characterId: 'char_2',
      }),
    ).toBe('conflict')
  })
})

describe('assignmentConflictOutcome', () => {
  it('builds a conflict payload', () => {
    expect(assignmentConflictOutcome('camp_1')).toEqual({
      outcome: 'conflict',
      campaignId: 'camp_1',
    })
  })
})

describe('assignmentTransactionsUnavailableOutcome', () => {
  it('builds a transactions_unavailable payload', () => {
    expect(assignmentTransactionsUnavailableOutcome('camp_1')).toEqual({
      outcome: 'transactions_unavailable',
      campaignId: 'camp_1',
    })
  })
})
