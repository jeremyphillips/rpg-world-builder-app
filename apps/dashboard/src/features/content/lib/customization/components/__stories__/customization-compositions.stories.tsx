import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { useState } from 'react'

import { CampaignChangeComparison } from '../campaign-change-comparison'
import { CampaignChangeEntry } from '../campaign-change-entry'
import { CampaignChangesCard } from '../campaign-changes-card'
import { CampaignChangesDrawer } from '../campaign-changes-drawer'
import { ContentCatalogLayerBadge } from '../content-catalog-layer-badge'
import { ResetToSystemDefaultsDialog } from '../reset-to-system-defaults-dialog'
import { ViewChangesAction } from '../view-changes-action'
import {
  emptyValueEntry,
  longListEntry,
  nestedChangedItemEntry,
  nestedRowPresentation,
  rangerChangeCounts,
  rangerDrawerSections,
  referenceListEntry,
  richTextEntry,
  sampleResetBlockers,
  tablessSection,
  unionReplacementEntry,
} from '../__tests__/customization-composition-fixtures.lib'

const meta = {
  title: 'Content/Customization/Compositions',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

export const CatalogLayerBadgeSystem: Story = {
  render: () => <ContentCatalogLayerBadge catalogLayer="system" />,
}

export const CatalogLayerBadgeSystemModified: Story = {
  render: () => <ContentCatalogLayerBadge catalogLayer="system" modified />,
}

export const CatalogLayerBadgeSystemModifiedSm: Story = {
  name: 'Catalog layer badge — system modified (sm / list)',
  render: () => <ContentCatalogLayerBadge size="sm" catalogLayer="system" modified />,
}

export const CatalogLayerBadgeHomebrew: Story = {
  render: () => <ContentCatalogLayerBadge catalogLayer="homebrew" />,
}

export const CampaignChangesCardMultiCategory: Story = {
  render: () => (
    <CampaignChangesCard counts={rangerChangeCounts} onReviewChanges={() => undefined} />
  ),
}

export const DrawerCompleteM6: Story = {
  render: function DrawerCompleteM6Story() {
    const [open, setOpen] = useState(true)
    return (
      <CampaignChangesDrawer
        open={open}
        onOpenChange={setOpen}
        entityName="Ranger"
        counts={rangerChangeCounts}
        sections={rangerDrawerSections}
      />
    )
  },
}

export const DrawerSectionCollapsedM7: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Collapsible drawer sections (M7): all sections expand when the drawer opens; each section header toggles independently. Play collapses Basics while Features stays expanded.',
      },
    },
  },
  render: function DrawerSectionCollapsedM7Story() {
    const [open, setOpen] = useState(true)
    return (
      <CampaignChangesDrawer
        open={open}
        onOpenChange={setOpen}
        entityName="Ranger"
        counts={rangerChangeCounts}
        sections={rangerDrawerSections}
      />
    )
  },
  play: async ({ canvas, userEvent }) => {
    const basicsTrigger = canvas.getByRole('button', { name: /Basics/i })
    const featuresTrigger = canvas.getByRole('button', { name: /Features/i })
    await userEvent.click(basicsTrigger)
    await expect(basicsTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(featuresTrigger).toHaveAttribute('aria-expanded', 'true')
  },
}

export const DrawerSingleTabSection: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'When only one tabbed section is present, the drawer uses a static section header instead of collapsible chrome.',
      },
    },
  },
  render: function DrawerSingleTabSectionStory() {
    const [open, setOpen] = useState(true)
    return (
      <CampaignChangesDrawer
        open={open}
        onOpenChange={setOpen}
        entityName="Ranger"
        counts={rangerChangeCounts}
        sections={[rangerDrawerSections[0]!]}
      />
    )
  },
}

export const PresentationPatternsM8: Story = {
  render: () => (
    <div className="flex max-w-lg flex-col gap-4">
      <CampaignChangeEntry entry={nestedChangedItemEntry} />
      <CampaignChangeEntry entry={unionReplacementEntry} />
      <CampaignChangeEntry entry={emptyValueEntry} />
      <CampaignChangeEntry entry={referenceListEntry} />
      <CampaignChangeEntry entry={longListEntry} />
      <CampaignChangeEntry entry={richTextEntry} />
      <div className="pl-8">
        {nestedRowPresentation.map((entry) => (
          <CampaignChangeEntry key={entry.kind + entry.title} entry={entry} indentLevel={2} />
        ))}
      </div>
    </div>
  ),
}

export const DrawerTabless: Story = {
  render: function DrawerTablessStory() {
    const [open, setOpen] = useState(true)
    return (
      <CampaignChangesDrawer
        open={open}
        onOpenChange={setOpen}
        entityName="Magic Initiate"
        counts={{ ...rangerChangeCounts, totalCount: 1, changedValueCount: 1 }}
        sections={[tablessSection]}
      />
    )
  },
}

export const DrawerChangeSetLoadingM9: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Change-set loading state (M9) while customization sections are resolving.',
      },
    },
  },
  render: function DrawerChangeSetLoadingM9Story() {
    const [open, setOpen] = useState(true)
    return (
      <CampaignChangesDrawer
        open={open}
        onOpenChange={setOpen}
        entityName="Ranger"
        counts={rangerChangeCounts}
        sections={rangerDrawerSections}
        isChangeSetLoading
      />
    )
  },
}

export const DrawerBlockedResetM9: Story = {
  render: function DrawerBlockedResetM9Story() {
    const [open, setOpen] = useState(true)
    return (
      <CampaignChangesDrawer
        open={open}
        onOpenChange={setOpen}
        entityName="Ranger"
        counts={rangerChangeCounts}
        sections={rangerDrawerSections}
        resetBlocked
        resetBlockers={sampleResetBlockers}
      />
    )
  },
}

export const DrawerUnsavedEditsM9: Story = {
  render: function DrawerUnsavedEditsM9Story() {
    const [open, setOpen] = useState(true)
    return (
      <CampaignChangesDrawer
        open={open}
        onOpenChange={setOpen}
        entityName="Ranger"
        counts={rangerChangeCounts}
        sections={rangerDrawerSections}
        hasUnsavedEdits
      />
    )
  },
}

export const DrawerPostResetWarningM9: Story = {
  render: function DrawerPostResetWarningM9Story() {
    const [open, setOpen] = useState(true)
    return (
      <CampaignChangesDrawer
        open={open}
        onOpenChange={setOpen}
        entityName="Ranger"
        counts={rangerChangeCounts}
        sections={[]}
        postResetBlockers={sampleResetBlockers.slice(0, 1)}
      />
    )
  },
}

export const DrawerLoadError: Story = {
  render: function DrawerLoadErrorStory() {
    const [open, setOpen] = useState(true)
    return (
      <CampaignChangesDrawer
        open={open}
        onOpenChange={setOpen}
        entityName="Ranger"
        counts={rangerChangeCounts}
        sections={[]}
        isChangeSetError
        onRetryChangeSet={() => undefined}
      />
    )
  },
}

export const ResetDialogM10: Story = {
  render: function ResetDialogM10Story() {
    const [open, setOpen] = useState(true)
    return (
      <ResetToSystemDefaultsDialog
        open={open}
        onOpenChange={setOpen}
        name="Ranger"
        onConfirm={() => setOpen(false)}
      />
    )
  },
}

export const ResetDialogConfirmPendingM10: Story = {
  render: function ResetDialogConfirmPendingM10Story() {
    const [open, setOpen] = useState(true)
    return (
      <ResetToSystemDefaultsDialog
        open={open}
        onOpenChange={setOpen}
        name="Ranger"
        confirmPending
        onConfirm={() => undefined}
      />
    )
  },
}

export const ViewChangesActionControl: Story = {
  render: () => <ViewChangesAction onClick={() => undefined} />,
}

export const ComparisonStandalone: Story = {
  render: () => <CampaignChangeComparison comparison={{ seedText: 'd10', campaignText: 'd12' }} />,
}
