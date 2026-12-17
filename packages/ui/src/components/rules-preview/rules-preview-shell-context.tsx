import type { ReactNode } from 'react'

import { Text } from '../typography/text'

/** 12px mode caption (Melee / Ranged) — shared by RulesPreview and FacingHostPanel. */
export function RulesPreviewShellContext({ children }: { children: ReactNode }) {
  return (
    <Text as="span" variant="caption">
      {children}
    </Text>
  )
}
