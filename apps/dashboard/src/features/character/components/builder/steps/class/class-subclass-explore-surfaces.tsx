import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { characterBuilderStepSelectionMessages, formatFieldMessage } from '@rpg/contracts'
import { BuilderOptionDetailsSheet, Button, Text } from '@rpg/ui'

import type { BuilderCatalogSelectionOptionModel } from '../shared/catalog-selection/builder-catalog-selection.types'
import { useBuilderCatalogSelectionSurfaceCoordination } from '../shared/catalog-selection/builder-catalog-selection-surface-coordination.context'
import {
  DETAILS_LABEL,
  findCatalogOption,
  formatDetailsForName,
} from '../shared/catalog-selection/catalog-selection-copy.lib'
import { ClassSubclassExploreSupplement } from './class-subclass-explore-supplement'

const EXPLORE_SUBCLASSES_SECTION = formatFieldMessage(
  characterBuilderStepSelectionMessages.exploreSubclassesSectionTitle(),
)
const EXPLORE_SUBCLASSES_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.exploreSubclasses(),
)
const BACK_TO_SUBCLASSES_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.backToSubclasses(),
)

type ClassSubclassExploreTarget =
  | { surface: 'explore-subclasses' }
  | { surface: 'explore-subclass-detail'; optionId: string }

export type ClassSubclassExploreSurfacesProps = {
  unlockLevel: number
  discoveryOptions: readonly BuilderCatalogSelectionOptionModel[]
}

export function ClassSubclassExploreSurfaces({
  unlockLevel,
  discoveryOptions,
}: ClassSubclassExploreSurfacesProps) {
  const { sheetsEnabled, surfaceClearNonce } = useBuilderCatalogSelectionSurfaceCoordination()
  const suspendedRef = useRef<ClassSubclassExploreTarget | null>(null)
  const [openTarget, setOpenTarget] = useState<ClassSubclassExploreTarget | null>(null)

  useEffect(() => {
    suspendedRef.current = null
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clear explore when shared shell resets surfaces
    setOpenTarget(null)
  }, [surfaceClearNonce])

  useEffect(() => {
    if (!sheetsEnabled) {
      setOpenTarget((current) => {
        if (current) {
          suspendedRef.current = current
        }
        return null
      })
      return
    }
    if (suspendedRef.current) {
      setOpenTarget(suspendedRef.current)
      suspendedRef.current = null
    }
  }, [sheetsEnabled])

  const openExplore = useCallback(() => {
    if (discoveryOptions.length === 0) return
    if (discoveryOptions.length === 1) {
      setOpenTarget({
        surface: 'explore-subclass-detail',
        optionId: discoveryOptions[0]!.id,
      })
      return
    }
    setOpenTarget({ surface: 'explore-subclasses' })
  }, [discoveryOptions])

  const exploreDetailOption = useMemo(() => {
    if (!openTarget || openTarget.surface !== 'explore-subclass-detail') return undefined
    return findCatalogOption(discoveryOptions, openTarget.optionId)
  }, [discoveryOptions, openTarget])

  return (
    <>
      <ClassSubclassExploreSupplement unlockLevel={unlockLevel} onExplore={openExplore} />
      {openTarget ? (
        <BuilderOptionDetailsSheet
          open={sheetsEnabled}
          onOpenChange={(open) => {
            if (!open) setOpenTarget(null)
          }}
          title={
            openTarget.surface === 'explore-subclass-detail' && exploreDetailOption
              ? exploreDetailOption.sheet.title
              : EXPLORE_SUBCLASSES_LABEL
          }
          eyebrow={
            openTarget.surface === 'explore-subclass-detail'
              ? exploreDetailOption?.sheet.eyebrow
              : formatFieldMessage(characterBuilderStepSelectionMessages.subclassOptionalHeading())
          }
          descriptionHtml={exploreDetailOption?.sheet.descriptionHtml}
          metadata={exploreDetailOption?.sheet.metadata}
          sections={
            openTarget.surface === 'explore-subclasses'
              ? [
                  {
                    title: EXPLORE_SUBCLASSES_SECTION,
                    items: discoveryOptions.map((row) => ({
                      title: String(row.entity.heading),
                      body: (
                        <div className="flex flex-col gap-2">
                          {row.entity.description ? (
                            <Text variant="supporting">{row.entity.description}</Text>
                          ) : null}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={formatDetailsForName(String(row.entity.heading))}
                            onClick={() =>
                              setOpenTarget({
                                surface: 'explore-subclass-detail',
                                optionId: row.id,
                              })
                            }
                          >
                            {DETAILS_LABEL}
                          </Button>
                        </div>
                      ),
                    })),
                  },
                ]
              : exploreDetailOption?.sheet.sections
          }
          primaryActionPlacement="footer"
          primaryAction={
            openTarget.surface === 'explore-subclass-detail' && discoveryOptions.length > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenTarget({ surface: 'explore-subclasses' })}
              >
                {BACK_TO_SUBCLASSES_LABEL}
              </Button>
            ) : undefined
          }
        />
      ) : null}
    </>
  )
}
