import { describe, expect, it, vi } from 'vitest'

import {
  MASTER_DETAIL_CONFIGURE_AVAILABILITY_LABEL,
  MASTER_DETAIL_MAKE_AVAILABLE_LABEL,
} from '../master-detail-availability-copy'
import {
  resolveBooleanAvailabilityRecovery,
  resolveCampaignAccessAvailabilityRecovery,
} from '../resolve-master-detail-availability-recovery.lib'

const parentAllPlayers = {
  available: true,
  visibilityMode: 'all_players' as const,
  participantIds: [] as string[],
  unavailableParticipantIds: [] as string[],
  effectiveAudience: 'all_players' as const,
}

describe('resolveBooleanAvailabilityRecovery', () => {
  it('offers Make available only for excluded rows', () => {
    const onEnable = vi.fn()
    const recovery = resolveBooleanAvailabilityRecovery({
      isAvailable: false,
      onEnable,
    })
    expect(recovery).toMatchObject({
      kind: 'make-available',
      label: MASTER_DETAIL_MAKE_AVAILABLE_LABEL,
    })
    recovery?.onActivate()
    expect(onEnable).toHaveBeenCalledOnce()
    expect(
      resolveBooleanAvailabilityRecovery({ isAvailable: true, onEnable: () => undefined }),
    ).toBeUndefined()
  })
})

describe('resolveCampaignAccessAvailabilityRecovery', () => {
  it('routes valid preserved settings through Make available', () => {
    const onMakeAvailable = vi.fn()
    const recovery = resolveCampaignAccessAvailabilityRecovery({
      isAvailable: false,
      parentAccess: parentAllPlayers,
      rowValues: {
        available: false,
        visibilityMode: 'all_players',
        participantIds: [],
      },
      onMakeAvailable,
      onConfigure: vi.fn(),
    })
    expect(recovery).toMatchObject({
      kind: 'make-available',
      label: MASTER_DETAIL_MAKE_AVAILABLE_LABEL,
    })
    recovery?.onActivate()
    expect(onMakeAvailable).toHaveBeenCalledOnce()
  })

  it('routes missing required input through Configure availability', () => {
    const onConfigure = vi.fn()
    const recovery = resolveCampaignAccessAvailabilityRecovery({
      isAvailable: false,
      parentAccess: parentAllPlayers,
      rowValues: {
        available: false,
        visibilityMode: 'specific_players',
        participantIds: [],
      },
      onMakeAvailable: vi.fn(),
      onConfigure,
    })
    expect(recovery).toMatchObject({
      kind: 'configure-availability',
      label: MASTER_DETAIL_CONFIGURE_AVAILABILITY_LABEL,
    })
    recovery?.onActivate()
    expect(onConfigure).toHaveBeenCalledOnce()
  })
})
