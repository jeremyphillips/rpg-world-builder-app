import {
  finalizeNpcCharacterBuild,
  finalizePcCharacterBuild,
  isCampaignBuildContext,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CreateCharacterInput,
  type CreateNpcRequestInput,
} from '@rpg/contracts'

export type CharacterBuilderSubmitInput = CreateCharacterInput | CreateNpcRequestInput

export type FinalizeBuilderCharacterKind =
  | 'standalone_pc'
  | 'campaign_pc_onboarding'
  | 'campaign_npc'

export type FinalizeBuilderCharacterResult = {
  kind: FinalizeBuilderCharacterKind
  id: string
}

export type FinalizeBuilderCharacterArgs = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  submit: (input: CharacterBuilderSubmitInput) => Promise<{ id: string }>
}

/** Resolves the draft, calls the host submit adapter, and returns navigation metadata. */
export async function finalizeBuilderCharacter({
  context,
  draft,
  submit,
}: FinalizeBuilderCharacterArgs): Promise<FinalizeBuilderCharacterResult> {
  if (isCampaignBuildContext(context) && context.acquisition.kind === 'campaign_npc') {
    const input = finalizeNpcCharacterBuild(draft, context)
    const { id } = await submit(input)
    return { kind: 'campaign_npc', id }
  }

  const input = finalizePcCharacterBuild(draft, context)
  const { id } = await submit(input)

  if (isCampaignBuildContext(context) && context.acquisition.kind === 'campaign_pc_onboarding') {
    return { kind: 'campaign_pc_onboarding', id }
  }

  return { kind: 'standalone_pc', id }
}
