import {
  finalizeNpcCharacterBuild,
  isCampaignBuildContext,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CreateNpcRequestInput,
} from '@rpg/contracts'

export type CharacterBuilderDraftSubmitInput = {
  draft: CharacterBuilderDraft
}

export type CharacterBuilderSubmitInput = CharacterBuilderDraftSubmitInput | CreateNpcRequestInput

export function isCharacterBuilderDraftSubmitInput(
  input: CharacterBuilderSubmitInput,
): input is CharacterBuilderDraftSubmitInput {
  return 'draft' in input
}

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

/** Resolves NPC drafts locally; PC drafts are server-finalized by the host submit adapter. */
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

  const { id } = await submit({ draft })

  if (isCampaignBuildContext(context) && context.acquisition.kind === 'campaign_pc_onboarding') {
    return { kind: 'campaign_pc_onboarding', id }
  }

  return { kind: 'standalone_pc', id }
}
