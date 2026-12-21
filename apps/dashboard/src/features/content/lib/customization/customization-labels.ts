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

export const CUSTOMIZATION_DRAWER_TITLE = 'Campaign changes'

export const CUSTOMIZATION_CARD_TITLE = 'Campaign changes'

export const CUSTOMIZATION_CARD_DESCRIPTION = 'This content has been modified for this campaign.'

export const CUSTOMIZATION_CARD_REVIEW_ACTION = 'Review changes'

export const CUSTOMIZATION_VIEW_CHANGES_ACTION = 'View Changes'

export const CUSTOMIZATION_RESET_FOOTER_ACTION = 'Reset to system defaults'

export const CUSTOMIZATION_DRAWER_CLOSE_ACTION = 'Close'

export const CUSTOMIZATION_RESET_UNSAVED_HELPER = 'Save or discard your changes before resetting.'

export const CUSTOMIZATION_RESET_BLOCKED_ALERT =
  "This content can't be reset while characters use options added for this campaign."

export const CUSTOMIZATION_POST_RESET_WARNING_ALERT =
  'Some characters still reference options that were removed.'

export const CUSTOMIZATION_RESET_DIALOG_HEADLINE = 'Reset to system defaults?'

export function formatCustomizationResetDialogBody(name: string): string {
  return `All saved campaign modifications to ${name} will be removed.`
}

export function formatCustomizationResetDialogSupportingCopy(name: string): string {
  return `This will restore the current system version, including availability settings for items within ${name}. Campaign availability for ${name} will not be changed.`
}

export const CUSTOMIZATION_CHANGE_SET_LOAD_ERROR = 'Could not load campaign changes.'
