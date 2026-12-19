import { InlineInactiveStatus } from '@rpg/ui'
import type { VocabularyOptionStatus } from '@rpg/contracts'

type VocabularyAvailabilityMetadataProps = {
  status: VocabularyOptionStatus
}

/** Line-2 availability metadata for vocabulary overview name cells. */
export function VocabularyAvailabilityMetadata({ status }: VocabularyAvailabilityMetadataProps) {
  if (status === 'active') {
    return null
  }

  return (
    <div className="ml-auto text-style-caption">
      <InlineInactiveStatus label="Unavailable" size="xs" />
    </div>
  )
}
