import type { Meta, StoryObj } from '@storybook/react-vite'

import { makeCampaignListItem, VIEWER_STATE } from '@/test/fixtures/campaigns'

import { withDashboardProviders } from '../../../../../.storybook/decorators'

import { CampaignPicker } from '../campaign-picker'

const meta = {
  title: 'Campaign/CampaignPicker',
  component: CampaignPicker,
  parameters: { layout: 'padded' },
  decorators: [withDashboardProviders],
} satisfies Meta<typeof CampaignPicker>

export default meta

type Story = StoryObj<typeof CampaignPicker>

export const ActiveCampaign: Story = {
  args: {
    campaigns: [makeCampaignListItem({ identity: { name: 'The Argent Road' } })],
  },
}

export const IncompleteOnboarding: Story = {
  tags: ['storybook-test-runner-skip'],
  args: {
    campaigns: [
      makeCampaignListItem({
        id: 'camp_incomplete',
        identity: { name: 'Incomplete Campaign' },
        campaignRole: 'pc',
        controlledCharacterId: null,
        viewerState: VIEWER_STATE.onboardingIncomplete,
      }),
    ],
  },
}

export const MultipleCampaigns: Story = {
  tags: ['storybook-test-runner-skip'],
  args: {
    campaigns: [
      makeCampaignListItem({ id: 'camp_1', identity: { name: 'The Argent Road' } }),
      makeCampaignListItem({
        id: 'camp_2',
        identity: { name: 'Stormwatch' },
        campaignRole: 'pc',
        controlledCharacterId: null,
        viewerState: VIEWER_STATE.onboardingIncomplete,
      }),
    ],
  },
}
