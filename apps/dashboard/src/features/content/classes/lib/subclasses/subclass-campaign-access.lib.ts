import {
  resolveDefaultResolvedContentCampaignAccess,
  type ResolvedContentCampaignAccess,
} from '@rpg/contracts'

export const SUBCLASS_CAMPAIGN_ACCESS_FIELD = 'campaignAccess' as const

export function resolveSubclassParentCampaignAccess(): ResolvedContentCampaignAccess {
  return resolveDefaultResolvedContentCampaignAccess('classes')
}

export type SubclassAvailabilityControl = {
  getCampaignAccessRowValues: () => Record<string, unknown>
  makeAvailable: () => void
  openAccessDialog: () => void
  openAccessDialogForEnable: () => void
}
