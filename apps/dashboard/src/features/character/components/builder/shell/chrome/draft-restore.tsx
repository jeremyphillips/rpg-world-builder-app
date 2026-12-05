import { ConfirmDialog } from '@rpg/ui'

import type { CharacterBuildContext } from '@rpg/contracts'

import { useCharacterBuilderStore } from '../../../../hooks/use-character-builder-store'
import { getBuilderChromeCopyForContext } from '../../../../lib/builder/builder-chrome-copy'

type CharacterBuilderDraftRestoreProps = {
  context: CharacterBuildContext
  onContinue: () => void
  onDiscard: () => void
}

export function CharacterBuilderDraftRestore({
  context,
  onContinue,
  onDiscard,
}: CharacterBuilderDraftRestoreProps) {
  const chrome = getBuilderChromeCopyForContext(context)
  const hasPendingRestore = useCharacterBuilderStore(context, (state) => state.hasPendingRestore)

  return (
    <ConfirmDialog
      open={hasPendingRestore}
      onOpenChange={() => {}}
      headline={chrome.draftRestoreHeadline}
      description={chrome.draftRestoreDescription}
      confirmLabel={chrome.draftRestoreConfirmLabel}
      cancelLabel={chrome.draftRestoreCancelLabel}
      onConfirm={onContinue}
      onCancel={onDiscard}
      focusConfirmOnOpen
    />
  )
}
