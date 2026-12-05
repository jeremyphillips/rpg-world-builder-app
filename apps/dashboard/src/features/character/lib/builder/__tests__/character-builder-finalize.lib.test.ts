import { beforeEach, describe, expect, it, vi } from 'vitest'

import * as Contracts from '@rpg/contracts'
import { createEmptyCharacterBuilderDraft } from '@rpg/contracts'

import {
  createCampaignNpcBuilderContextFixture,
  createCampaignPcBuilderContextFixture,
  createStandaloneBuilderContextFixture,
} from '../../fixtures/character-builder-fixtures'
import { finalizeBuilderCharacter } from '../character-builder-finalize.lib'

describe('finalizeBuilderCharacter', () => {
  beforeEach(() => {
    vi.spyOn(Contracts, 'finalizePcCharacterBuild').mockReturnValue(
      {} as ReturnType<typeof Contracts.finalizePcCharacterBuild>,
    )
    vi.spyOn(Contracts, 'finalizeNpcCharacterBuild').mockReturnValue(
      {} as ReturnType<typeof Contracts.finalizeNpcCharacterBuild>,
    )
  })

  it('finalizes standalone pc through the host submit adapter', async () => {
    const context = createStandaloneBuilderContextFixture()
    const submit = vi.fn().mockResolvedValue({ id: 'char-1' })

    const result = await finalizeBuilderCharacter({
      context,
      draft: createEmptyCharacterBuilderDraft(),
      submit,
    })

    expect(result).toEqual({ kind: 'standalone_pc', id: 'char-1' })
    expect(submit).toHaveBeenCalledOnce()
    expect(Contracts.finalizePcCharacterBuild).toHaveBeenCalledOnce()
  })

  it('finalizes campaign npc through the host submit adapter', async () => {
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

  it('finalizes campaign onboarding pc through the host submit adapter', async () => {
    const context = createCampaignPcBuilderContextFixture()
    const submit = vi.fn().mockResolvedValue({ id: 'char-2' })

    const result = await finalizeBuilderCharacter({
      context,
      draft: createEmptyCharacterBuilderDraft(),
      submit,
    })

    expect(result).toEqual({ kind: 'campaign_pc_onboarding', id: 'char-2' })
    expect(submit).toHaveBeenCalledOnce()
    expect(Contracts.finalizePcCharacterBuild).toHaveBeenCalledOnce()
  })
})
