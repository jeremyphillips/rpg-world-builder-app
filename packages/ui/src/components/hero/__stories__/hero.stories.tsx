import { Icon } from '../../icon/icon'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge } from '../../status/badge'
import { Button } from '../../button/button.client'
import { Heading } from '../../typography/heading'
import { Hero, heroMarkFrameClasses, heroMarkImageClasses, heroMediaImageClasses } from '../hero'
import { InlineMetadata } from '../../typography/inline-metadata'
import { StatusDot } from '../../status/status-dot'
import { Text } from '../../typography/text'

const meta = {
  title: 'Layout/Hero',
  component: Hero,
  args: {
    title: 'Campaign',
  },
} satisfies Meta<typeof Hero>

export default meta
type Story = StoryObj<typeof meta>

const banner = (
  <img
    alt=""
    className={heroMediaImageClasses}
    src="https://picsum.photos/seed/campaign-banner/1200/400"
  />
)

const emblem = (
  <div className={heroMarkFrameClasses}>
    <img
      alt=""
      className={heroMarkImageClasses}
      src="https://picsum.photos/seed/campaign-emblem/240/240"
    />
  </div>
)

type HeroMetaSegment =
  | { kind: 'text'; text: string }
  | { kind: 'status'; text: string; tone: 'success' | 'sunken' }

/**
 * Story-only stand-in for dashboard `CampaignMetaLine` (`apps/dashboard/.../campaign-meta-line.tsx`).
 * Keep segment rules in sync with that component — `@rpg/ui` cannot import the dashboard feature.
 */
function HeroCampaignMetaLine({ segments }: { segments: readonly HeroMetaSegment[] }) {
  return (
    <Text variant="muted" as="span">
      <InlineMetadata role="supporting" density="comfortable" wrap>
        {segments.map((segment, index) => (
          <InlineMetadata.Item key={`${segment.kind}-${index}`}>
            {segment.kind === 'status' ? (
              <StatusDot tone={segment.tone} label={segment.text} />
            ) : (
              segment.text
            )}
          </InlineMetadata.Item>
        ))}
      </InlineMetadata>
    </Text>
  )
}

export const WithMediaAndOverlapMark: Story = {
  render: () => (
    <Hero
      media={banner}
      mark={emblem}
      markPlacement="overlap"
      title={
        <Heading variant="heroTitle" as="h1" className="truncate">
          Ruins of the Shattered Crown
        </Heading>
      }
      actions={
        <Button type="button" variant="outline" size="icon-md" aria-label="Open actions">
          <Icon name="ellipsis" size="2xl" />
        </Button>
      }
      meta={
        <HeroCampaignMetaLine
          segments={[
            { kind: 'text', text: 'GM' },
            { kind: 'status', text: 'Active', tone: 'success' },
            { kind: 'text', text: '4 players' },
            { kind: 'text', text: '6 PCs' },
          ]}
        />
      }
      secondary={
        <div className="flex flex-wrap gap-1.5">
          <Badge appearance="soft" tone="neutral" size="sm">
            Heroic
          </Badge>
          <Badge appearance="soft" tone="neutral" size="sm">
            Standard Fantasy
          </Badge>
        </div>
      }
    />
  ),
}

export const WithoutMedia: Story = {
  render: () => (
    <Hero
      title={
        <Heading variant="heroTitle" as="h1" className="truncate">
          New Campaign
        </Heading>
      }
      meta={<HeroCampaignMetaLine segments={[{ kind: 'status', text: 'Draft', tone: 'sunken' }]} />}
    />
  ),
}

export const InlineMark: Story = {
  render: () => (
    <Hero
      mark={emblem}
      markPlacement="inline"
      title={
        <Heading variant="heroTitle" as="h1" className="truncate">
          Inline Mark
        </Heading>
      }
    />
  ),
}
