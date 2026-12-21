import { useParams } from 'react-router-dom'
import { useRulesetPatch } from '@/features/homebrew'
import { Button, RichTextContent, Text } from '@rpg/ui'
import type { Equipment } from '@rpg/contracts'

import {
  formatContentNotFoundMessage,
  formatContentListLoadErrorMessage,
} from '@/features/content/lib/content-type-labels'
import { useSetBreadcrumbLabel } from '@/components/layout/breadcrumb/use-breadcrumb-label'
import { useEquipment } from '../hooks/use-equipment'
import { ContentDetailLayout } from '../../lib/detail/page/content-detail-layout'
import { ContentStatusNameBadge } from '../../lib/overview/content-status-name-badge'
import { ContentDetailResolver } from '../../lib/detail/page/content-detail-resolver'
import { contentEditHref } from '../../lib/detail/page/content-edit-href'
import { contentDetailProseProps } from '../../lib/detail/page/content-detail-prose'
import {
  getContentDisplayImage,
  resolveDashboardDetailDisplayFallback,
} from '../../lib/detail/page/content-display-image'
import { buildEquipmentContentDisplayImageInput } from '../../lib/detail/page/content-display-image-input'
import { ContentUsageReferencesSection } from '../../lib/usage/content-usage-references-section'
import { buildEquipmentDetailViewModel } from '../lib/equipment-display'
import { EquipmentFamilyMismatchAlert } from '../lib/shared/equipment-family-mismatch-alert'
import { shouldShowEquipmentFamilyMismatch } from '../lib/shared/equipment-family-route-guard'
import {
  familyPathToEquipmentKind,
  type EquipmentFamilyPath,
} from '../lib/shared/equipment-family-paths'

type EquipmentDetailContentProps = {
  item: Equipment
  campaignId: string
  family: EquipmentFamilyPath
}

export function EquipmentDetailContent({ item, campaignId, family }: EquipmentDetailContentProps) {
  useSetBreadcrumbLabel(item.name)
  const rulesQuery = useRulesetPatch(campaignId)
  const armorClassRules = rulesQuery.data?.mechanics.armorClass
  const viewModel = armorClassRules ? buildEquipmentDetailViewModel(item, armorClassRules) : null
  if (rulesQuery.isError) {
    return (
      <Text variant="warning" role="alert">
        Could not load Armor Class rules.{' '}
        <Button type="button" variant="outline" onClick={() => void rulesQuery.refetch()}>
          Retry
        </Button>
      </Text>
    )
  }
  if (!viewModel) {
    return <Text variant="supporting">Loading Armor Class rules…</Text>
  }

  return (
    <ContentDetailLayout
      contentTypeKey="equipment"
      classificationLabel={viewModel.classificationLabel}
      name={item.name}
      nameBadge={<ContentStatusNameBadge status={item.status} />}
      displayImage={getContentDisplayImage(buildEquipmentContentDisplayImageInput(item, 'detail'))}
      displayFallback={resolveDashboardDetailDisplayFallback('equipment')}
      imageName={item.name}
      campaignId={campaignId}
      editHref={contentEditHref('equipment', campaignId, item.id, family)}
      statRows={viewModel.heroStatRows}
      heroDescription={false}
      descriptionContent={
        viewModel.description ? (
          <RichTextContent html={viewModel.description} {...contentDetailProseProps} />
        ) : undefined
      }
    >
      <ContentUsageReferencesSection
        campaignId={campaignId}
        routeKey="equipment"
        entityId={item.id}
      />
    </ContentDetailLayout>
  )
}

type EquipmentDetailProps = {
  family: EquipmentFamilyPath
}

export function EquipmentDetail({ family }: EquipmentDetailProps) {
  const { campaignId = '', equipmentId = '' } = useParams<{
    campaignId: string
    equipmentId: string
  }>()
  const { data: equipment = [], isPending, isError } = useEquipment(campaignId)
  const expectedKind = familyPathToEquipmentKind(family)

  return (
    <ContentDetailResolver
      isPending={isPending}
      isError={isError}
      items={equipment}
      itemId={equipmentId}
      contentTypeKey="equipment"
      campaignId={campaignId}
      loadErrorLabel={formatContentListLoadErrorMessage('equipment')}
      notFoundLabel={formatContentNotFoundMessage('equipment')}
    >
      {(item) =>
        shouldShowEquipmentFamilyMismatch(item, expectedKind, false, false) ? (
          <EquipmentFamilyMismatchAlert />
        ) : (
          <EquipmentDetailContent item={item} campaignId={campaignId} family={family} />
        )
      }
    </ContentDetailResolver>
  )
}
