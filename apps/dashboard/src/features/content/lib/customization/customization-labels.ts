export const CUSTOMIZATION_COMPARISON_SEED_LABEL = 'System default'
export const CUSTOMIZATION_COMPARISON_CAMPAIGN_LABEL = 'Campaign version'

export const CUSTOMIZATION_ENTRY_BADGE_LABEL = {
  changed: 'Changed',
  added: 'Added',
  removed: 'Removed',
} as const

export function formatCustomizationResetSuccessToast(name: string): string {
  return `${name} has been reset to system defaults.`
}

export function formatCustomizationResetFailureToast(name: string): string {
  return `Unable to reset ${name} to system defaults. Please try again.`
}
