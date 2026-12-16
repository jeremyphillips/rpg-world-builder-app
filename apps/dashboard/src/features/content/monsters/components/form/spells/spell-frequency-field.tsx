import { InlineMetadata } from '@rpg/ui'

export function SpellEntryMetadataLines({
  catalog,
  frequency,
}: {
  catalog: readonly string[]
  frequency: readonly string[]
}) {
  if (catalog.length === 0 && frequency.length === 0) return null
  return (
    <div className="flex flex-col">
      <MetadataLine parts={catalog} />
      <MetadataLine parts={frequency} />
    </div>
  )
}

function MetadataLine({ parts }: { parts: readonly string[] }) {
  if (parts.length === 0) return null
  return (
    <InlineMetadata role="supporting" density="compact">
      {parts.map((part) => (
        <InlineMetadata.Item key={part}>{part}</InlineMetadata.Item>
      ))}
    </InlineMetadata>
  )
}
