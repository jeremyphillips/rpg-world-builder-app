/**
 * Restrict direct Mongoose model imports for campaign membership facts.
 *
 * Relationship writers and read repositories stay on the allowlist; other application
 * modules call those surfaces instead of importing models.
 */

const CAMPAIGN_MEMBERSHIP_MODEL_MESSAGE =
  'Import campaign membership through membership/participation services or repositories — not CampaignMembershipModel.'

const CAMPAIGN_PARTICIPATION_MODEL_MESSAGE =
  'Import campaign participation through campaign-character-participation.repository — not CampaignCharacterParticipationModel.'

const CAMPAIGN_INVITE_MODEL_MESSAGE =
  'Import campaign invites through campaign-invite.repository — not CampaignInviteModel.'

const modelImportPatterns = [
  {
    group: ['**/campaign-membership.model', '**/campaign-membership.model.*'],
    message: CAMPAIGN_MEMBERSHIP_MODEL_MESSAGE,
  },
  {
    group: [
      '**/campaign-character-participation.model',
      '**/campaign-character-participation.model.*',
    ],
    message: CAMPAIGN_PARTICIPATION_MODEL_MESSAGE,
  },
  {
    group: ['**/campaign-invite.model', '**/campaign-invite.model.*'],
    message: CAMPAIGN_INVITE_MODEL_MESSAGE,
  },
]

/** Production API application sources. */
export const campaignRelationshipModelApiQuarantine = {
  files: ['src/**/*.{ts,tsx}'],
  ignores: [
    '**/*.{test,integration.test,security.test,model.test,routes.test}.ts',
    '**/test/**',
    'src/features/campaign/campaign-membership.model.ts',
    'src/features/campaign/membership/campaign-membership.repository.ts',
    'src/features/campaign/membership/load-campaign-member-relationship.lib.ts',
    'src/features/campaign/membership/clear-owned-membership-control-for-character.lib.ts',
    'src/features/campaign/create-campaign-persistence.lib.ts',
    'src/features/campaign/remove-incomplete-campaign-member.service.ts',
    'src/features/campaign/participation/create-or-confirm-player-membership.ts',
    'src/features/campaign/participation/assign-controlled-pc.service.ts',
    'src/features/campaign/participation/campaign-character-participation.model.ts',
    'src/features/campaign/participation/campaign-character-participation.repository.ts',
    'src/features/campaign/npc/npc.service.ts',
    'src/features/campaign-invite/campaign-invite.model.ts',
    'src/features/campaign-invite/campaign-invite.repository.ts',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: modelImportPatterns,
      },
    ],
  },
}

export const campaignRelationshipModelQuarantineMessages = {
  membership: CAMPAIGN_MEMBERSHIP_MODEL_MESSAGE,
  participation: CAMPAIGN_PARTICIPATION_MODEL_MESSAGE,
  invite: CAMPAIGN_INVITE_MODEL_MESSAGE,
}
