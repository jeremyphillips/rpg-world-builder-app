import { describe, expect, it, vi } from 'vitest'

import * as Contracts from '@rpg/contracts'
import { createEmptyCharacterBuilderDraft } from '@rpg/contracts'

import {
  createCampaignNpcBuilderContextFixture,
  createCampaignPcBuilderContextFixture,
  createStandaloneBuilderContextFixture,
} from '../../fixtures/character-builder-fixtures'
import { finalizeBuilderCharacter } from '../character-builder-finalize.lib'

describe('finalizeBuilderCharacter', () => {
  it('submits standalone pc drafts without client finalization', async () => {
    vi.spyOn(Contracts, 'finalizePcCharacterBuild')
    const context = createStandaloneBuilderContextFixture()
    const draft = createEmptyCharacterBuilderDraft()
    const submit = vi.fn().mockResolvedValue({ id: 'char-1' })

    const result = await finalizeBuilderCharacter({
      context,
      draft,
      submit,
    })

    expect(result).toEqual({ kind: 'standalone_pc', id: 'char-1' })
    expect(submit).toHaveBeenCalledWith({ draft })
    expect(Contracts.finalizePcCharacterBuild).not.toHaveBeenCalled()
  })

  it('finalizes campaign npc through the host submit adapter', async () => {
    vi.spyOn(Contracts, 'finalizeNpcCharacterBuild').mockReturnValue(
      {} as ReturnType<typeof Contracts.finalizeNpcCharacterBuild>,
    )
    const context = createCampaignNpcBuilderContextFixture()
    const submit = vi.fn().mockResolvedValue({ id: 'npc-1' })

    const result = await finalizeBuilderCharacter({
      context,
      draft: createEmptyCharacterBuilderDraft(),
      submit,
    })

    expect(result).toEqual({ kind: 'campaign_npc', id: 'npc-1' })
    expect(submit).toHaveBeenCalledOnce()
    expect(Contracts.finalizeNpcCharacterBuild).toHaveBeenCalledOnce()
  })

  it('submits campaign onboarding pc drafts without client finalization', async () => {
    vi.spyOn(Contracts, 'finalizePcCharacterBuild')
    const context = createCampaignPcBuilderContextFixture()
    const draft = createEmptyCharacterBuilderDraft()
    const submit = vi.fn().mockResolvedValue({ id: 'char-2' })

    const result = await finalizeBuilderCharacter({
      context,
      draft,
      submit,
    })

    expect(result).toEqual({ kind: 'campaign_pc_onboarding', id: 'char-2' })
    expect(submit).toHaveBeenCalledWith({ draft })
    expect(Contracts.finalizePcCharacterBuild).not.toHaveBeenCalled()
  })
})
