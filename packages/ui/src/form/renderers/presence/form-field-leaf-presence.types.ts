import type { ReactElement } from 'react'

import type { OptionalDisclosureConfig } from '../../field-config'
import type { optionalDisclosureShellProps } from '../../config/optional-disclosure-actions.lib'
import type { resolveOptionalDisclosureOpenControlFeedback } from '../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import type { LeafFieldPresenceChromeState } from './use-leaf-field-presence-chrome.client'

export type FormFieldLeafPresenceParticipation = {
  presence: LeafFieldPresenceChromeState
  disclosure: OptionalDisclosureConfig
  disclosureActions: ReturnType<typeof optionalDisclosureShellProps>
  feedback: ReturnType<typeof resolveOptionalDisclosureOpenControlFeedback>
  control: ReactElement
}
