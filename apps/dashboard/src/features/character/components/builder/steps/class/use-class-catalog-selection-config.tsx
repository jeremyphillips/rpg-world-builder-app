import { useCallback, useMemo } from 'react'

import {
  characterBuilderStepSelectionMessages,
  characterBuilderValidationMessages,
  formatFieldMessage,
  getClassSubclassSentenceForm,
  resolveBuilderSubclassAvailability,
  resolvePlayableBuilderContent,
} from '@rpg/contracts'
import {
  buildClassContentDisplayImageInput,
  buildClassCardViewModel,
  getContentDisplayImage,
} from '@/features/content'

import {
  buildClassDetailsSheetContent,
  resolveClassCardSummaryBadge,
} from '../../../../lib/builder/builder-option-display.lib'
import {
  buildSubclassDetailsSheetContent,
  formatSubclassCardDescription,
} from '../../../../lib/builder/builder-subclass-option-display.lib'
import { formatCatalogInvalidChildRepairCopy } from '../../../../lib/builder/format-catalog-invalid-child-repair.lib'
import type { BuilderStepResolvedProps } from '../../../../lib/builder/builder-step-props.types'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import type {
  BuilderCatalogSelectionConfig,
  BuilderCatalogSelectionOptionModel,
} from '../shared/catalog-selection/builder-catalog-selection.types'
import { BuilderOptionSheetHeroImage } from '../shared/builder-option-sheet-hero-image'
import { OptionCardImage } from '../../../option-card-image/option-card-image'
import { ClassSubclassExploreSurfaces } from './class-subclass-explore-surfaces'

const subclassSentence = getClassSubclassSentenceForm(1)

export function useClassCatalogSelectionConfig({
  resolution,
  applyGraphChange,
  onCatalogRefetch,
}: BuilderStepResolvedProps &
  Pick<BuilderStepSessionMutations, 'applyGraphChange'> & {
    onCatalogRefetch?: () => void
  }): BuilderCatalogSelectionConfig {
  const { draft, context } = resolution
  const committedParentId = draft.class.classId
  const classes = useMemo(() => resolvePlayableBuilderContent(context).classes, [context])

  const committedClass = useMemo(
    () => classes.find((entry) => entry.id === committedParentId) ?? null,
    [classes, committedParentId],
  )

  const availability = useMemo(
    () => (committedClass ? resolveBuilderSubclassAvailability(draft, context) : null),
    [committedClass, context, draft],
  )

  const parentCopy = useMemo(
    () => ({
      emptyPoolMessage: formatFieldMessage(characterBuilderStepSelectionMessages.emptyClasses()),
      parentSelectLabel: formatFieldMessage(characterBuilderStepSelectionMessages.selectClass()),
      parentChangeLabel: formatFieldMessage(characterBuilderStepSelectionMessages.changeClass()),
      parentComparisonHeading: formatFieldMessage(
        characterBuilderStepSelectionMessages.changeClass(),
      ),
      comparisonListHeading: formatFieldMessage(
        characterBuilderStepSelectionMessages.availableClasses(),
      ),
    }),
    [],
  )

  const parentOptions = useMemo((): BuilderCatalogSelectionOptionModel[] => {
    return classes.map((entry) => {
      const vm = buildClassCardViewModel(entry)
      const display = getContentDisplayImage(buildClassContentDisplayImageInput(entry))
      const badge = resolveClassCardSummaryBadge(entry, context.spellcastingProgression)
      const sheet = buildClassDetailsSheetContent(
        entry,
        context.catalog,
        context.spellcastingProgression,
        context.rulesScope.type === 'campaign' ? context.rulesScope.campaignId : undefined,
      )
      return {
        id: entry.id,
        entity: {
          heading: vm.label,
          description: vm.description,
          status: badge
            ? [{ kind: 'badge', label: badge.label, appearance: 'soft', tone: 'neutral' }]
            : undefined,
        },
        leadMedia: display ? <OptionCardImage display={display} /> : undefined,
        sheet: {
          title: sheet.title,
          eyebrow: sheet.eyebrow,
          descriptionHtml: sheet.descriptionHtml,
          metadata: sheet.metadata,
          sections: sheet.sections,
          heroImage: display ? <BuilderOptionSheetHeroImage display={display} /> : undefined,
          selectLabel: parentCopy.parentSelectLabel,
        },
      }
    })
  }, [classes, context, parentCopy.parentSelectLabel])

  const parentComparisonSubtitle = useMemo(() => {
    const subclassId = draft.class.subclassId
    if (!subclassId) return undefined
    const playableName = availability?.selectableOptions.find((row) => row.id === subclassId)?.name
    if (playableName) return playableName
    return formatFieldMessage(characterBuilderValidationMessages.subclassUnavailable())
  }, [availability?.selectableOptions, draft.class.subclassId])

  const childOptions = useMemo((): BuilderCatalogSelectionOptionModel[] => {
    if (!availability || !committedClass) return []
    return availability.selectableOptions.map((subclass) => {
      const tagline = formatSubclassCardDescription(subclass)
      const sheet = buildSubclassDetailsSheetContent(subclass, committedClass, draft.class.level)
      return {
        id: subclass.id,
        entity: {
          heading: subclass.name,
          description: tagline,
        },
        sheet: {
          ...sheet,
          selectLabel: formatFieldMessage(
            characterBuilderStepSelectionMessages.selectChildWithAction({
              action: subclassSentence,
            }),
          ),
        },
      }
    })
  }, [availability, committedClass, draft.class.level])

  const childCopy = useMemo(
    () => ({
      heading: formatFieldMessage(characterBuilderStepSelectionMessages.subclassOptionalHeading()),
      changeLabel: formatFieldMessage(
        characterBuilderStepSelectionMessages.changeChildWithAction({
          action: subclassSentence,
        }),
      ),
      removeLabel: formatFieldMessage(characterBuilderStepSelectionMessages.removeDirect()),
      removeOverflowLabel: formatFieldMessage(
        characterBuilderStepSelectionMessages.removeChildWithAction({
          action: subclassSentence,
        }),
      ),
      selectLabel: formatFieldMessage(
        characterBuilderStepSelectionMessages.selectChildWithAction({
          action: subclassSentence,
        }),
      ),
      comparisonHeading: formatFieldMessage(
        characterBuilderStepSelectionMessages.changeChildWithAction({
          action: subclassSentence,
        }),
      ),
    }),
    [],
  )

  const onSelectParent = useCallback(
    (classId: string) => applyGraphChange({ type: 'setClass', classId }),
    [applyGraphChange],
  )

  const onSelectChild = useCallback(
    (subclassId: string) => applyGraphChange({ type: 'setSubclass', subclassId }),
    [applyGraphChange],
  )

  const onClearChild = useCallback(
    () => applyGraphChange({ type: 'setSubclass', subclassId: undefined }),
    [applyGraphChange],
  )

  const subclassExploreSupplement = useMemo(() => {
    if (!availability || !committedClass || availability.unlockLevel === undefined) {
      return undefined
    }
    if (!availability.rulesEnabled || draft.class.level >= availability.unlockLevel) {
      return undefined
    }
    if (availability.discoveryOptions.length === 0) {
      return undefined
    }
    const unlockLevel = availability.unlockLevel
    const exploreSelectLabel = formatFieldMessage(
      characterBuilderStepSelectionMessages.selectChildWithAction({
        action: subclassSentence,
      }),
    )
    const discoveryOptions = availability.discoveryOptions.map((subclass) => {
      const tagline = formatSubclassCardDescription(subclass)
      const sheet = buildSubclassDetailsSheetContent(subclass, committedClass, unlockLevel - 1)
      return {
        id: subclass.id,
        entity: {
          heading: subclass.name,
          description: tagline,
        },
        sheet: {
          ...sheet,
          readOnly: true,
          selectLabel: exploreSelectLabel,
        },
      }
    })
    return (
      <ClassSubclassExploreSurfaces unlockLevel={unlockLevel} discoveryOptions={discoveryOptions} />
    )
  }, [availability, committedClass, draft.class.level])

  const storedSubclassId = draft.class.subclassId
  const subclassResolvedInOptions =
    storedSubclassId != null && childOptions.some((row) => row.id === storedSubclassId)

  const invalidCommittedChild = useMemo(() => {
    if (!storedSubclassId || subclassResolvedInOptions) return undefined
    const hasAlternatives = childOptions.some((row) => row.id !== storedSubclassId)
    if (availability?.subclassListLookupFailed) {
      return formatCatalogInvalidChildRepairCopy({
        variant: 'verification_failed',
        kind: subclassSentence,
      })
    }
    return formatCatalogInvalidChildRepairCopy({
      variant: 'verified_unavailable',
      kind: subclassSentence,
      hasAlternatives,
    })
  }, [
    availability?.subclassListLookupFailed,
    childOptions,
    storedSubclassId,
    subclassResolvedInOptions,
  ])

  const child = useMemo((): BuilderCatalogSelectionConfig['child'] => {
    const withExploreSupplement = <
      T extends Extract<BuilderCatalogSelectionConfig['child'], { kind: 'region' }>,
    >(
      region: T,
    ): T => {
      if (!subclassExploreSupplement) return region
      return { ...region, supplement: subclassExploreSupplement }
    }

    const repairOnlyRegion =
      invalidCommittedChild != null
        ? withExploreSupplement({
            kind: 'region' as const,
            copy: childCopy,
            options: [] as BuilderCatalogSelectionOptionModel[],
            committedOptionId: storedSubclassId,
            invalidCommittedChild,
          })
        : undefined

    if (!availability || !committedClass || availability.unlockLevel === undefined) {
      return repairOnlyRegion ?? { kind: 'hidden' }
    }
    if (!availability.rulesEnabled) {
      return repairOnlyRegion ?? { kind: 'hidden' }
    }

    const belowUnlock = draft.class.level < availability.unlockLevel

    if (availability.subclassListLookupFailed) {
      return withExploreSupplement({
        kind: 'region',
        copy: childCopy,
        options: childOptions,
        committedOptionId: storedSubclassId,
        invalidCommittedChild,
        loadFailure: {
          message: formatFieldMessage(
            characterBuilderStepSelectionMessages.subclassListLookupFailed({
              className: committedClass.name,
            }),
          ),
          onRetry: onCatalogRefetch,
        },
      })
    }

    if (belowUnlock) {
      return withExploreSupplement({
        kind: 'region',
        copy: childCopy,
        options: [],
        committedOptionId: storedSubclassId,
        invalidCommittedChild,
      })
    }

    if (childOptions.length === 0 && !storedSubclassId) {
      return { kind: 'hidden' }
    }

    return withExploreSupplement({
      kind: 'region',
      copy: childCopy,
      options: childOptions,
      committedOptionId: storedSubclassId,
      invalidCommittedChild,
    })
  }, [
    availability,
    childCopy,
    childOptions,
    committedClass,
    draft.class.level,
    invalidCommittedChild,
    onCatalogRefetch,
    storedSubclassId,
    subclassExploreSupplement,
  ])

  return {
    stepId: 'class',
    parentCopy,
    parentOptions,
    committedParentId,
    parentComparisonSubtitle,
    child,
    onSelectParent,
    onSelectChild,
    onClearChild,
  }
}
