import type { CampaignListItem } from '@rpg/contracts'

/** Campaign shells whose control or party projections may change when a PC is deleted. */
export function resolveCampaignIdsForPcDeleteInvalidation(
  characterId: string,
  campaigns: CampaignListItem[] | undefined,
  openCampaignId: string | undefined,
): string[] {
  const campaignIds = new Set<string>()
  if (openCampaignId) {
    campaignIds.add(openCampaignId)
  }

  for (const campaign of campaigns ?? []) {
    if (
      campaign.controlledCharacterId === characterId ||
      campaign.openControlledCharacterIds.includes(characterId)
    ) {
      campaignIds.add(campaign.id)
    }
  }

  return [...campaignIds]
}
