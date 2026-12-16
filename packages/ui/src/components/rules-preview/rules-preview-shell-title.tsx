import type { ReactNode } from 'react'

import { Text } from '../typography/text'

/** 14px qualified heading shared by RulesPreview and FacingHostPanel — not overridable by callers. */
export function RulesPreviewShellTitle({ children }: { children: ReactNode }) {
  return (
    <Text as="p" variant="body-compact" className="rules-preview-shell__title mb-0.5">
      {children}
    </Text>
  )
}
