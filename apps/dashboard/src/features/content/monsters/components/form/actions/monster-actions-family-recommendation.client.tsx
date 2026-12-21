'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { ButtonDropdown, cn, FieldRecommendationInline } from '@rpg/ui'
import { useFormContext, useWatch } from 'react-hook-form'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { adaptMasterDetailAcquisition } from '../../../../components/master-detail/list/adapt-master-detail-acquisition'
import { MONSTER_ACTION_ITEM_NOUN } from '../../../lib/master-detail/monster-master-detail-labels'
import {
  openFamilyChooser,
  monsterActionFamilyRecommendationSuppressed,
  parseMonsterActionAcquisitionId,
  type MonsterActionAcquisitionChoice,
  type MonsterActionFamilyChooserAcquisitionContext,
} from '../../../lib/actions/acquisition/monster-action-acquisition'
import { resolveMonsterCreatureTypeSource } from '../../../lib/creature-details/monster-creature-type-recommendations.lib'
import type { MonsterActionDraftRow } from '../../../lib/actions/draft/monster-action-presets'
import type { MonsterFormValues } from '../../../lib/form/monster-form-values'
import {
  actionAcquisitionSectionRows,
  shapeShiftDisabledReason,
} from '../../../lib/actions/acquisition/monster-action-acquisition-context.lib'

type MonsterActionsFamilyRecommendationProps = {
  ctx: ContentFormCtx
  acquisition: MonsterActionFamilyChooserAcquisitionContext
  onSelectChoice: (choice: MonsterActionAcquisitionChoice) => void
}

export function MonsterActionsFamilyRecommendation({
  ctx,
  acquisition,
  onSelectChoice,
}: MonsterActionsFamilyRecommendationProps) {
  const { getValues } = useFormContext<MonsterFormValues>()
  const watchedCreatureType = useWatch<MonsterFormValues, 'creatureType'>({ name: 'creatureType' })
  const watchedActions = useWatch<MonsterFormValues, 'actions'>({ name: 'actions' })
  const creatureType = watchedCreatureType ?? getValues('creatureType')
  const actions = watchedActions ?? getValues('actions')
  const focusReturnRef = useRef<HTMLDivElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuFamilyNavId, setMenuFamilyNavId] = useState<string | undefined>()

  const presentation = useMemo(() => {
    const source = resolveMonsterCreatureTypeSource(ctx, creatureType)
    const recommended = source?.recommendations?.actionFamilies?.[0]
    if (!source || !recommended) return null

    const actionRows = (actions ?? []) as MonsterActionDraftRow[]
    if (monsterActionFamilyRecommendationSuppressed(actionRows, recommended)) return null

    const opened = openFamilyChooser({
      definitionId: recommended.definitionId,
      familyId: recommended.familyId,
      acquisition,
    })
    if (opened.status !== 'ready') return null

    const dropdown = adaptMasterDetailAcquisition(opened.menu, MONSTER_ACTION_ITEM_NOUN, () => {
      /* selection handled via controlled menu */
    })

    return {
      creatureTypeLabel: source.creatureTypeLabel,
      familyLabel: opened.familyLabel,
      reference: recommended,
      dropdown,
      familyNavId: opened.familyNavId,
    }
  }, [acquisition, actions, creatureType, ctx])

  const resolveLiveChooser = useCallback(() => {
    const values = getValues()
    const liveType = values.creatureType
    const source = resolveMonsterCreatureTypeSource(ctx, liveType)
    const recommended = source?.recommendations?.actionFamilies?.[0]
    if (!source || !recommended) return null
    const actionRows = (values.actions ?? []) as MonsterActionDraftRow[]
    if (monsterActionFamilyRecommendationSuppressed(actionRows, recommended)) return null
    const liveValues = getValues()
    return openFamilyChooser({
      definitionId: recommended.definitionId,
      familyId: recommended.familyId,
      acquisition: {
        ...acquisition,
        shapeShiftDisabledReason: shapeShiftDisabledReason(liveValues),
        sectionRows: actionAcquisitionSectionRows(liveValues),
      },
    })
  }, [acquisition, ctx, getValues])

  const closeMenu = useCallback((focusReturn: boolean, chooseLabelForFocus?: string) => {
    setMenuOpen(false)
    setMenuFamilyNavId(undefined)
    if (focusReturn && chooseLabelForFocus) {
      const chooseButton = focusReturnRef.current?.querySelector<HTMLButtonElement>(
        `button[aria-label="${chooseLabelForFocus}"]`,
      )
      chooseButton?.focus()
    }
  }, [])

  if (!presentation) return null

  const chooseLabel = `Choose ${presentation.familyLabel}`

  const handleChoose = () => {
    const opened = resolveLiveChooser()
    if (!opened || opened.status !== 'ready') return
    setMenuFamilyNavId(opened.familyNavId)
    setMenuOpen(true)
  }

  const handleSelectItem = (id: string) => {
    const opened = resolveLiveChooser()
    const chooseLabelForFocus = `Choose ${presentation.familyLabel}`
    if (!opened || opened.status !== 'ready') {
      closeMenu(true, chooseLabelForFocus)
      return
    }
    const choice = parseMonsterActionAcquisitionId(id)
    if (
      !choice ||
      choice.type === 'add-weapon' ||
      choice.type === 'legendary' ||
      choice.type === 'reaction'
    ) {
      closeMenu(true, chooseLabelForFocus)
      return
    }
    onSelectChoice(choice)
    closeMenu(false)
  }

  return (
    <div
      ref={focusReturnRef}
      tabIndex={-1}
      data-monster-actions-family-recommendation=""
      className={cn(
        'master-detail-list__section-recommendation px-3 py-2 ui-border--subtle border-b',
      )}
    >
      <FieldRecommendationInline
        recommendation={{
          content: `Recommended for ${presentation.creatureTypeLabel}`,
          action: {
            label: chooseLabel,
            ariaLabel: chooseLabel,
            onClick: handleChoose,
          },
        }}
      />
      <div className="sr-only" aria-hidden="true">
        <ButtonDropdown
          {...presentation.dropdown}
          open={menuOpen}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) closeMenu(true, chooseLabel)
            else setMenuOpen(true)
          }}
          defaultFamilyNavId={menuFamilyNavId}
          onSelectItem={handleSelectItem}
          enableSearch
          noun={presentation.dropdown.searchNoun}
        />
      </div>
    </div>
  )
}
