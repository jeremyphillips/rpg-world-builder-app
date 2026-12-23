import { useMemo, useState } from 'react'
import {
  resolutionChoiceSets,
  resolutionChoiceSetStatuses,
  type CharacterBuildCatalogIndex,
  type CharacterBuilderDraft,
  type CharacterBuildPreview,
  type CharacterBuildContext,
  type CharacterBuildResolution,
} from '@rpg/contracts'
import type {
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'
import {
  ActionButton,
  cn,
  PreviewRail,
  Sheet,
  useMediaMinWidth,
  VIEWPORT_MD_MIN_QUERY,
} from '@rpg/ui'

import type { CharacterBuilderPreviewSectionId } from '../../../../lib/builder-preview/character-builder-preview-panel.lib'
import { projectBuilderPreviewRail } from '../../../../lib/builder-preview/builder-preview-projection.lib'
import {
  BUILDER_PREVIEW_COMPACT_LABEL,
  BUILDER_PREVIEW_HEADER_TITLE,
} from '../../../../lib/builder-preview/builder-preview-rail-copy'
import { CharacterDetailPreviewModal } from '../../../detail/character-detail-preview-modal'
import { projectCharacterBuilderDraftDetailPreview } from '../../../../lib/display/character-detail-draft-projection.lib'
import { BUILDER_PREVIEW_CHARACTER_SHEET_LABEL } from '../../../../lib/builder-preview/builder-preview-rail-copy'
import { CharacterBuilderPreviewRailPlaceholder } from './internal/preview-rail-section-bodies'
import { CharacterBuilderPreviewRailView } from './internal/preview-rail-view'
export type CharacterBuilderPreviewRailProps = {
  draft: CharacterBuilderDraft
  context: CharacterBuildContext
  catalogIndex: CharacterBuildCatalogIndex
  preview: CharacterBuildPreview | null
  resolution: CharacterBuildResolution
  currentStepId: CharacterBuilderStepId
  canCreateCharacter: boolean
  validationVisibleStepIds: readonly CharacterBuilderStepId[]
  validationIssues: readonly CharacterBuildValidationIssue[]
}

function CharacterBuilderPreviewRailBody({
  chrome,
  hideHeader = false,
  ...props
}: CharacterBuilderPreviewRailProps & {
  chrome: 'card' | 'plain'
  hideHeader?: boolean
}) {
  const {
    draft,
    context,
    catalogIndex,
    preview,
    resolution,
    currentStepId,
    canCreateCharacter,
    validationVisibleStepIds,
    validationIssues,
  } = props

  const [manualOpenSection, setManualOpenSection] = useState<{
    forStepId: CharacterBuilderStepId
    value: CharacterBuilderPreviewSectionId
  } | null>(null)
  const [characterSheetPreviewOpen, setCharacterSheetPreviewOpen] = useState(false)

  const effectiveChoiceSets = useMemo(() => resolutionChoiceSets(resolution) ?? [], [resolution])
  const effectiveChoiceSetStatuses = useMemo(
    () => resolutionChoiceSetStatuses(resolution),
    [resolution],
  )

  const projection = useMemo(
    () =>
      projectBuilderPreviewRail({
        draft,
        context,
        catalogIndex,
        preview,
        resolvedChoiceSets: effectiveChoiceSets,
        currentStepId,
        manualOpenSection,
        canCreateCharacter,
        validationVisibleStepIds,
        validationIssues,
      }),
    [
      canCreateCharacter,
      catalogIndex,
      context,
      currentStepId,
      draft,
      effectiveChoiceSets,
      manualOpenSection,
      preview,
      validationIssues,
      validationVisibleStepIds,
    ],
  )

  const characterSheetPreview = useMemo(
    () => (preview ? projectCharacterBuilderDraftDetailPreview(resolution, catalogIndex) : null),
    [catalogIndex, preview, resolution],
  )

  if (!preview || !projection) {
    return <CharacterBuilderPreviewRailPlaceholder />
  }

  return (
    <>
      <CharacterBuilderPreviewRailView
        chrome={chrome}
        layout="fill"
        hideHeader={hideHeader}
        projection={projection}
        preview={preview}
        draft={draft}
        context={context}
        catalogIndex={catalogIndex}
        resolvedChoiceSets={effectiveChoiceSets}
        choiceSetStatuses={effectiveChoiceSetStatuses}
        openSectionId={projection.openSectionId}
        onOpenSectionChange={(value) =>
          setManualOpenSection({
            forStepId: currentStepId,
            value: value as CharacterBuilderPreviewSectionId,
          })
        }
        onPreviewCharacterSheet={() => setCharacterSheetPreviewOpen(true)}
      />
      {characterSheetPreview ? (
        <CharacterDetailPreviewModal
          open={characterSheetPreviewOpen}
          onOpenChange={setCharacterSheetPreviewOpen}
          headline={BUILDER_PREVIEW_CHARACTER_SHEET_LABEL}
          viewModel={characterSheetPreview.viewModel}
          completeness={characterSheetPreview.completeness}
        />
      ) : null}
    </>
  )
}

/** Persistent desktop aside preview rail (`xl` and up). */
export function CharacterBuilderPreviewRail(props: CharacterBuilderPreviewRailProps) {
  return <CharacterBuilderPreviewRailBody {...props} chrome="card" />
}

export function CharacterBuilderPreviewCompactTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <ActionButton
      action="view"
      variant="outline"
      size="sm"
      className={cn('shrink-0 xl:hidden')}
      onClick={onOpen}
    >
      {BUILDER_PREVIEW_COMPACT_LABEL}
    </ActionButton>
  )
}

/** Compact sheet host for preview below the persistent rail breakpoint. */
export function CharacterBuilderPreviewSheet(props: CharacterBuilderPreviewRailProps) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const isMdUp = useMediaMinWidth(VIEWPORT_MD_MIN_QUERY)

  return (
    <>
      <CharacterBuilderPreviewCompactTrigger onOpen={() => setSheetOpen(true)} />
      <Sheet.Root open={sheetOpen} onOpenChange={setSheetOpen}>
        <Sheet.Content
          side={isMdUp ? 'right' : 'bottom'}
          size="lg"
          surface="surface-lift"
          closeLabel="Close preview"
        >
          <Sheet.Header
            headline={BUILDER_PREVIEW_HEADER_TITLE}
            endSlot={<PreviewRail.DraftBadge />}
          />
          <Sheet.Body>
            <CharacterBuilderPreviewRailBody {...props} chrome="plain" hideHeader />
          </Sheet.Body>
        </Sheet.Content>
      </Sheet.Root>
    </>
  )
}
