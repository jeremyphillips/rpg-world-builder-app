import { Icon } from '../../icon/icon'
import { ModificationIndicator } from '../../status/modification-indicator.client'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { PreviewRail } from '../preview-rail.client'

const meta = {
  title: 'Components/PreviewRail',
  component: PreviewRail,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof PreviewRail>

export default meta
type Story = StoryObj<typeof meta>

const identityFacts = [
  { label: 'Hit die', value: 'd8' },
  { label: 'Primary abilities', value: 'Strength' },
]

export const MockComposition: Story = {
  name: 'Mock composition (valid class)',
  render: () => (
    <PreviewRail layout="fill" className="w-[280px]">
      <PreviewRail.Header title="Class Preview" badge={<PreviewRail.DraftBadge />} />
      <PreviewRail.Identity
        media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
        name="Fighter"
        status={
          <PreviewRail.AvailabilityLine available statusLabel="Available" detail="All players" />
        }
      />
      <PreviewRail.ScrollRegion>
        <PreviewRail.Sections
          description="Overview of this class and its current configuration."
          defaultValue="basics"
        >
          <PreviewRail.Section
            id="basics"
            label="Basics"
            marker="ready"
            status="Ready"
            statusTone="success"
          >
            <PreviewRail.SectionBody
              description="A brief description will appear here once provided."
              facts={identityFacts}
            />
          </PreviewRail.Section>
          <PreviewRail.Section
            id="proficiencies"
            label="Proficiencies"
            marker="ready"
            status="Ready"
            statusTone="success"
          />
          <PreviewRail.Section
            id="spellcasting"
            label="Spellcasting"
            marker="off"
            status="Off"
            expandable={false}
          />
          <PreviewRail.Section
            id="features"
            label="Features"
            marker="ready"
            status="5 default features"
          />
          <PreviewRail.Section
            id="subclasses"
            label="Subclasses"
            marker="none"
            status="None"
            expandable={false}
          />
          <PreviewRail.Section
            id="characterCreation"
            label="Character creation"
            marker="notConfigured"
            status="Not configured"
            expandable={false}
          />
        </PreviewRail.Sections>
      </PreviewRail.ScrollRegion>
      <PreviewRail.Footer>
        <PreviewRail.StatusPanel
          variant="success"
          title="Ready to publish"
          description="Required configuration is complete."
        />
        <PreviewRail.Action
          label="Preview as player"
          helperText="See how this class will appear to players in your campaign."
          icon={<Icon name="eye" size="2xl" />}
        />
      </PreviewRail.Footer>
    </PreviewRail>
  ),
}

export const FreshCreate: Story = {
  render: () => (
    <PreviewRail layout="fill" className="w-[280px]">
      <PreviewRail.Header title="Class Preview" badge={<PreviewRail.DraftBadge />} />
      <PreviewRail.Identity
        media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
        name="Unnamed Class"
        status={
          <PreviewRail.AvailabilityLine available statusLabel="Available" detail="All players" />
        }
      />
      <PreviewRail.ScrollRegion>
        <PreviewRail.Sections
          description="Overview of this class and its current configuration."
          defaultValue="basics"
        >
          <PreviewRail.Section id="basics" label="Basics" marker="incomplete" status="Incomplete">
            <PreviewRail.SectionBody
              description="A brief description will appear here once provided."
              facts={identityFacts}
            />
          </PreviewRail.Section>
          <PreviewRail.Section
            id="spellcasting"
            label="Spellcasting"
            marker="off"
            status="Off"
            expandable={false}
          />
          <PreviewRail.Section
            id="features"
            label="Features"
            marker="ready"
            status="5 default features"
          />
        </PreviewRail.Sections>
      </PreviewRail.ScrollRegion>
      <PreviewRail.Footer>
        <PreviewRail.StatusPanel
          variant="default"
          title="Not ready to publish"
          description="Required configuration is incomplete."
        />
        <PreviewRail.Action
          label="Preview as player"
          helperText="See how this class will appear to players in your campaign."
          icon={<Icon name="eye" size="2xl" />}
        />
      </PreviewRail.Footer>
    </PreviewRail>
  ),
}

export const PostSubmitAttention: Story = {
  render: () => (
    <PreviewRail layout="fill" className="w-[280px]">
      <PreviewRail.Header title="Class Preview" badge={<PreviewRail.DraftBadge />} />
      <PreviewRail.Identity
        media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
        name="Unnamed Class"
        status={
          <PreviewRail.AvailabilityLine available statusLabel="Available" detail="All players" />
        }
      />
      <PreviewRail.ScrollRegion>
        <PreviewRail.Sections defaultValue="basics">
          <PreviewRail.Section
            id="basics"
            label="Basics"
            marker="needsAttention"
            status="Needs attention"
            statusTone="warning"
          />
          <PreviewRail.Section
            id="proficiencies"
            label="Proficiencies"
            marker="needsAttention"
            status="Needs attention"
            statusTone="warning"
          />
        </PreviewRail.Sections>
      </PreviewRail.ScrollRegion>
      <PreviewRail.Footer>
        <PreviewRail.StatusPanel variant="warning" title="2 sections need attention." />
        <PreviewRail.Action label="Preview as player" icon={<Icon name="eye" size="2xl" />} />
      </PreviewRail.Footer>
    </PreviewRail>
  ),
}

export const ViewportAsideFill: Story = {
  name: 'Viewport aside fill',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="flex h-[32rem] flex-col overflow-hidden bg-background p-8">
      <div className="mx-auto flex min-h-0 w-full max-w-[calc(56rem+1.5rem+280px)] flex-1 xl:grid xl:grid-cols-[minmax(0,1fr)_280px] xl:grid-rows-[minmax(0,1fr)] xl:gap-6">
        <div className="min-h-0 rounded-md border border-dashed border-border-subtle bg-muted" />
        <div className="hidden min-h-0 xl:flex xl:flex-col">
          <PreviewRail layout="fill" className="w-[280px]">
            <PreviewRail.Header title="Class Preview" badge={<PreviewRail.DraftBadge />} />
            <PreviewRail.Identity
              media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
              name="Fighter"
              status={
                <PreviewRail.AvailabilityLine
                  available
                  statusLabel="Available"
                  detail="All players"
                />
              }
            />
            <PreviewRail.ScrollRegion>
              <PreviewRail.Sections defaultValue="basics">
                <PreviewRail.Section
                  id="basics"
                  label="Basics"
                  marker="ready"
                  status="Ready"
                  statusTone="success"
                >
                  <PreviewRail.SectionBody
                    description="A brief description will appear here once provided."
                    facts={identityFacts}
                  />
                </PreviewRail.Section>
                <PreviewRail.Section
                  id="features"
                  label="Features"
                  marker="ready"
                  status="5 default features"
                />
                <PreviewRail.Section
                  id="spellcasting"
                  label="Spellcasting"
                  marker="off"
                  status="Off"
                  expandable={false}
                />
                <PreviewRail.Section
                  id="equipment"
                  label="Equipment"
                  marker="ready"
                  status="Ready"
                  statusTone="success"
                />
                <PreviewRail.Section
                  id="subclasses"
                  label="Subclasses"
                  marker="incomplete"
                  status="Incomplete"
                />
              </PreviewRail.Sections>
            </PreviewRail.ScrollRegion>
            <PreviewRail.Footer>
              <PreviewRail.StatusPanel
                variant="success"
                title="Ready to publish"
                description="Required configuration is complete."
              />
              <PreviewRail.Action label="Preview as player" icon={<Icon name="eye" size="2xl" />} />
            </PreviewRail.Footer>
          </PreviewRail>
        </div>
      </div>
    </div>
  ),
}

export const LongNameTruncation: Story = {
  render: () => (
    <PreviewRail layout="fill" className="w-[280px]">
      <PreviewRail.Header title="Class Preview" badge={<PreviewRail.DraftBadge />} />
      <PreviewRail.Identity
        media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
        name="The Order of the Radiant Banner and Eternal Vigil"
        status={
          <PreviewRail.AvailabilityLine available statusLabel="Available" detail="All players" />
        }
      />
    </PreviewRail>
  ),
}

export const SheetHost: Story = {
  name: 'Sheet host (plain chrome)',
  render: () => (
    <div className="ui-border--default w-[21rem] rounded-md border bg-card p-4">
      <PreviewRail chrome="plain">
        <PreviewRail.Identity
          media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
          name="Fighter"
          status={
            <PreviewRail.AvailabilityLine available statusLabel="Available" detail="All players" />
          }
        />
        <PreviewRail.StatusPanel
          variant="success"
          title="Ready to publish"
          description="Required configuration is complete."
        />
      </PreviewRail>
    </div>
  ),
}

export const UnavailableIdentity: Story = {
  render: () => (
    <PreviewRail className="w-[280px]">
      <PreviewRail.Header title="Class Preview" />
      <PreviewRail.Identity
        media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
        name="Fighter"
        status={
          <PreviewRail.AvailabilityLine
            available={false}
            statusLabel="Unavailable"
            detail="All players"
          />
        }
      />
    </PreviewRail>
  ),
}

export const PlainChrome: Story = {
  render: () => (
    <PreviewRail chrome="plain">
      <PreviewRail.Identity
        media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
        name="Fighter"
        status={
          <PreviewRail.AvailabilityLine available statusLabel="Available" detail="All players" />
        }
      />
    </PreviewRail>
  ),
}

export const SectionSupportingRow: Story = {
  name: 'Section supporting row (M5)',
  render: () => (
    <PreviewRail layout="fill" className="w-[280px]">
      <PreviewRail.Header title="Class Preview" />
      <PreviewRail.Identity
        media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
        name="Ranger"
        status={
          <PreviewRail.AvailabilityLine available statusLabel="Available" detail="All players" />
        }
      />
      <PreviewRail.ScrollRegion>
        <PreviewRail.Sections defaultValue="basics">
          <PreviewRail.Section
            id="basics"
            label="Basics"
            marker="ready"
            status="Ready"
            statusTone="success"
            supporting={<ModificationIndicator count={2} size="sm" />}
          >
            <PreviewRail.SectionBody
              facts={[
                { label: 'Hit die', value: 'd12' },
                { label: 'Primary abilities', value: 'DEX, CON' },
              ]}
            />
          </PreviewRail.Section>
          <PreviewRail.Section
            id="features"
            label="Features"
            marker="ready"
            status="20 features"
            supporting={<ModificationIndicator count={4} size="sm" />}
          />
        </PreviewRail.Sections>
      </PreviewRail.ScrollRegion>
    </PreviewRail>
  ),
}

export const WithIdentityMetadata: Story = {
  name: 'With identity metadata',
  render: () => (
    <PreviewRail className="w-[280px]">
      <PreviewRail.Header title="Class Preview" />
      <PreviewRail.Identity
        media={<PreviewRail.Media fallbackIcon={<Icon name="book-open" size="2xl" />} />}
        name="Fighter"
        status={
          <PreviewRail.AvailabilityLine available statusLabel="Available" detail="All players" />
        }
        facts={identityFacts}
      />
    </PreviewRail>
  ),
}
